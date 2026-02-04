import { useState, useEffect } from 'react';
import { subscribeToActiveVisitors } from '../services/visitorService';
import VisitorDetailsModal from './VisitorDetailsModal';

interface Visitor {
  id: string;
  cardNumber: string;
  name: string;
  phoneNumber: string;
  reasonForVisit: string;
  numberOfChildren?: number;
  timestamp: any;
  waitTime?: number;
}

interface QueueManagementProps {
  onRecordExit: (visitorId: string) => void;
}

type ViewMode = 'list' | 'pipeline';

const QueueManagement = ({ onRecordExit }: QueueManagementProps) => {
  const [visitors, setVisitors] = useState<Visitor[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<'time' | 'priority' | 'name'>('time');
  const [viewMode, setViewMode] = useState<ViewMode>('pipeline');
  const [selectedVisitor, setSelectedVisitor] = useState<Visitor | null>(null);

  useEffect(() => {
    // Subscribe to real-time updates
    const unsubscribe = subscribeToActiveVisitors((activeVisitors) => {
      // Calculate wait times
      const now = new Date().getTime();
      const visitorsWithWaitTime = activeVisitors.map((v: any) => {
        const entryTime = v.timestamp?.toDate ? v.timestamp.toDate().getTime() : new Date(v.timestamp).getTime();
        const waitTime = Math.floor((now - entryTime) / 60000); // in minutes
        return { ...v, waitTime };
      });
      setVisitors(visitorsWithWaitTime);
      setLoading(false);
    });

    // Cleanup subscription on unmount
    return () => unsubscribe();
  }, []);

  // Update wait times every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setVisitors(prevVisitors => {
        const now = new Date().getTime();
        return prevVisitors.map(v => {
          const entryTime = v.timestamp?.toDate ? v.timestamp.toDate().getTime() : new Date(v.timestamp).getTime();
          const waitTime = Math.floor((now - entryTime) / 60000);
          return { ...v, waitTime };
        });
      });
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const getSortedVisitors = () => {
    const sorted = [...visitors];
    
    switch (sortBy) {
      case 'time':
        // Longest wait time first
        return sorted.sort((a, b) => (b.waitTime || 0) - (a.waitTime || 0));
      case 'priority':
        // Priority by visit reason (Passport, Visa highest)
        const priorityMap: { [key: string]: number } = {
          'Passport Application': 3,
          'Demande de passeport': 3,
          'Visa Application': 3,
          'Demande de visa': 3,
          'Document Certification': 2,
          'Certification de documents': 2,
          'Collections': 1,
          'Collectes': 1,
          'Service Enquiries': 1,
          'Demandes de renseignements': 1,
          'General Consultation': 1,
          'Consultation générale': 1,
          'Other': 0,
          'Autre': 0
        };
        return sorted.sort((a, b) => {
          const priorityA = priorityMap[a.reasonForVisit] || 0;
          const priorityB = priorityMap[b.reasonForVisit] || 0;
          if (priorityB !== priorityA) return priorityB - priorityA;
          // If same priority, sort by wait time
          return (b.waitTime || 0) - (a.waitTime || 0);
        });
      case 'name':
        return sorted.sort((a, b) => a.name.localeCompare(b.name));
      default:
        return sorted;
    }
  };

  const formatWaitTime = (minutes: number): string => {
    if (minutes < 60) {
      return `${minutes}m`;
    }
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  const getWaitTimeClass = (minutes: number): string => {
    if (minutes < 30) return 'wait-normal';
    if (minutes < 60) return 'wait-warning';
    return 'wait-urgent';
  };

  const callVisitor = (cardNumber: string) => {
    const utterance = new SpeechSynthesisUtterance(`Card number ${cardNumber}, please proceed to the counter`);
    utterance.lang = 'en-US';
    utterance.rate = 0.9;
    utterance.pitch = 1;
    utterance.volume = 1;
    window.speechSynthesis.cancel(); // Cancel any ongoing speech
    window.speechSynthesis.speak(utterance);
  };

  const getPriorityBadge = (reason: string): string => {
    if (reason.includes('Passport') || reason.includes('passeport') || 
        reason.includes('Visa') || reason.includes('visa')) {
      return 'high';
    }
    if (reason.includes('Document') || reason.includes('Certification')) {
      return 'medium';
    }
    return 'normal';
  };

  const sortedVisitors = getSortedVisitors();

  if (loading) {
    return (
      <div className="queue-container">
        <div className="loading">Loading queue...</div>
      </div>
    );
  }

  return (
    <div className="queue-container">
      <div className="queue-header">
        <div className="queue-stats">
          <div className="queue-count">
            <span className="count-number">{visitors.length}</span>
            <span className="count-label">Visitors Waiting</span>
          </div>
          {visitors.length > 0 && (
            <div className="queue-longest">
              <span className="longest-label">Longest Wait:</span>
              <span className="longest-time">{formatWaitTime(Math.max(...visitors.map(v => v.waitTime || 0)))}</span>
            </div>
          )}
        </div>
        
        <div className="queue-controls">
          <div className="view-toggle">
            <button 
              className={viewMode === 'pipeline' ? 'active' : ''}
              onClick={() => setViewMode('pipeline')}
            >
              📊 Pipeline
            </button>
            <button 
              className={viewMode === 'list' ? 'active' : ''}
              onClick={() => setViewMode('list')}
            >
              📋 List
            </button>
          </div>
          
          {viewMode === 'list' && (
            <>
              <label htmlFor="sort" className="sort-label">Sort by:</label>
              <select 
                id="sort"
                value={sortBy} 
                onChange={(e) => setSortBy(e.target.value as any)}
                className="sort-select"
              >
                <option value="time">Wait Time (Longest First)</option>
                <option value="priority">Priority + Wait Time</option>
                <option value="name">Name (A-Z)</option>
              </select>
            </>
          )}
        </div>
      </div>

      {visitors.length === 0 ? (
        <div className="no-visitors-queue">
          <p>No visitors currently waiting</p>
        </div>
      ) : viewMode === 'pipeline' ? (
        <div className="queue-pipeline">
          {/* Passport Applications */}
          <div className="pipeline-column passport-column">
            <div className="pipeline-header">
              <h3>� Passport</h3>
              <span className="pipeline-count">
                {visitors.filter(v => v.reasonForVisit === 'Passport Application').length}
              </span>
            </div>
            <div className="pipeline-items">
              {visitors
                .filter(v => v.reasonForVisit === 'Passport Application')
                .sort((a, b) => (b.waitTime || 0) - (a.waitTime || 0))
                .map((visitor) => (
                  <div key={visitor.id} className="pipeline-card" onClick={() => setSelectedVisitor(visitor)}>
                    <div className="pipeline-card-header">
                      <h4>{visitor.name}</h4>
                      <span className={`wait-time-badge ${getWaitTimeClass(visitor.waitTime || 0)}`}>
                        {formatWaitTime(visitor.waitTime || 0)}
                      </span>
                    </div>
                    <div className="pipeline-card-body">
                      <div className="pipeline-detail">
                        <span className="pipeline-label">Card:</span>
                        <span>#{visitor.cardNumber}</span>
                      </div>
                      <div className="pipeline-detail">
                        <span className="pipeline-label">Phone:</span>
                        <span>{visitor.phoneNumber}</span>
                      </div>
                      {visitor.numberOfChildren && visitor.numberOfChildren > 0 && (
                        <div className="pipeline-detail">
                          <span className="pipeline-label">Children:</span>
                          <span>{visitor.numberOfChildren}</span>
                        </div>
                      )}
                      <div className="pipeline-time">
                        {visitor.timestamp?.toDate ? 
                          visitor.timestamp.toDate().toLocaleTimeString() : 
                          new Date(visitor.timestamp).toLocaleTimeString()}
                      </div>
                    </div>
                    <div className="pipeline-card-actions">
                      <button 
                        className="pipeline-call-btn"
                        onClick={(e) => { e.stopPropagation(); callVisitor(visitor.cardNumber); }}
                        title="Call visitor"
                      >
                        📢
                      </button>
                      <button 
                        className="pipeline-checkout-btn"
                        onClick={(e) => { e.stopPropagation(); onRecordExit(visitor.id); }}
                        title="Check out"
                      >
                        ✓
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>

          {/* Visa Applications */}
          <div className="pipeline-column visa-column">
            <div className="pipeline-header">
              <h3>✈️ Visa</h3>
              <span className="pipeline-count">
                {visitors.filter(v => v.reasonForVisit === 'Visa Application').length}
              </span>
            </div>
            <div className="pipeline-items">
              {visitors
                .filter(v => v.reasonForVisit === 'Visa Application')
                .sort((a, b) => (b.waitTime || 0) - (a.waitTime || 0))
                .map((visitor) => (
                  <div key={visitor.id} className="pipeline-card" onClick={() => setSelectedVisitor(visitor)}>
                    <div className="pipeline-card-header">
                      <h4>{visitor.name}</h4>
                      <span className={`wait-time-badge ${getWaitTimeClass(visitor.waitTime || 0)}`}>
                        {formatWaitTime(visitor.waitTime || 0)}
                      </span>
                    </div>
                    <div className="pipeline-card-body">
                      <div className="pipeline-detail">
                        <span className="pipeline-label">Card:</span>
                        <span>#{visitor.cardNumber}</span>
                      </div>
                      <div className="pipeline-detail">
                        <span className="pipeline-label">Phone:</span>
                        <span>{visitor.phoneNumber}</span>
                      </div>
                      {visitor.numberOfChildren && visitor.numberOfChildren > 0 && (
                        <div className="pipeline-detail">
                          <span className="pipeline-label">Children:</span>
                          <span>{visitor.numberOfChildren}</span>
                        </div>
                      )}
                      <div className="pipeline-time">
                        {visitor.timestamp?.toDate ? 
                          visitor.timestamp.toDate().toLocaleTimeString() : 
                          new Date(visitor.timestamp).toLocaleTimeString()}
                      </div>
                    </div>
                    <div className="pipeline-card-actions">
                      <button 
                        className="pipeline-call-btn"
                        onClick={(e) => { e.stopPropagation(); callVisitor(visitor.cardNumber); }}
                        title="Call visitor"
                      >
                        📢
                      </button>
                      <button 
                        className="pipeline-checkout-btn"
                        onClick={(e) => { e.stopPropagation(); onRecordExit(visitor.id); }}
                        title="Check out"
                      >
                        ✓
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>

          {/* Document Certification */}
          <div className="pipeline-column documents-column">
            <div className="pipeline-header">
              <h3>📄 Docs</h3>
              <span className="pipeline-count">
                {visitors.filter(v => v.reasonForVisit === 'Document Certification').length}
              </span>
            </div>
            <div className="pipeline-items">
              {visitors
                .filter(v => v.reasonForVisit === 'Document Certification')
                .sort((a, b) => (b.waitTime || 0) - (a.waitTime || 0))
                .map((visitor) => (
                  <div key={visitor.id} className="pipeline-card" onClick={() => setSelectedVisitor(visitor)}>
                    <div className="pipeline-card-header">
                      <h4>{visitor.name}</h4>
                      <span className={`wait-time-badge ${getWaitTimeClass(visitor.waitTime || 0)}`}>
                        {formatWaitTime(visitor.waitTime || 0)}
                      </span>
                    </div>
                    <div className="pipeline-card-body">
                      <div className="pipeline-detail">
                        <span className="pipeline-label">Card:</span>
                        <span>#{visitor.cardNumber}</span>
                      </div>
                      <div className="pipeline-detail">
                        <span className="pipeline-label">Phone:</span>
                        <span>{visitor.phoneNumber}</span>
                      </div>
                      {visitor.numberOfChildren && visitor.numberOfChildren > 0 && (
                        <div className="pipeline-detail">
                          <span className="pipeline-label">Children:</span>
                          <span>{visitor.numberOfChildren}</span>
                        </div>
                      )}
                      <div className="pipeline-time">
                        {visitor.timestamp?.toDate ? 
                          visitor.timestamp.toDate().toLocaleTimeString() : 
                          new Date(visitor.timestamp).toLocaleTimeString()}
                      </div>
                    </div>
                    <div className="pipeline-card-actions">
                      <button 
                        className="pipeline-call-btn"
                        onClick={(e) => { e.stopPropagation(); callVisitor(visitor.cardNumber); }}
                        title="Call visitor"
                      >
                        📢
                      </button>
                      <button 
                        className="pipeline-checkout-btn"
                        onClick={(e) => { e.stopPropagation(); onRecordExit(visitor.id); }}
                        title="Check out"
                      >
                        ✓
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>

          {/* Collections */}
          <div className="pipeline-column collections-column">
            <div className="pipeline-header">
              <h3>� Collections</h3>
              <span className="pipeline-count">
                {visitors.filter(v => v.reasonForVisit === 'Collections').length}
              </span>
            </div>
            <div className="pipeline-items">
              {visitors
                .filter(v => v.reasonForVisit === 'Collections')
                .sort((a, b) => (b.waitTime || 0) - (a.waitTime || 0))
                .map((visitor) => (
                  <div key={visitor.id} className="pipeline-card" onClick={() => setSelectedVisitor(visitor)}>
                    <div className="pipeline-card-header">
                      <h4>{visitor.name}</h4>
                      <span className={`wait-time-badge ${getWaitTimeClass(visitor.waitTime || 0)}`}>
                        {formatWaitTime(visitor.waitTime || 0)}
                      </span>
                    </div>
                    <div className="pipeline-card-body">
                      <div className="pipeline-detail">
                        <span className="pipeline-label">Card:</span>
                        <span>#{visitor.cardNumber}</span>
                      </div>
                      <div className="pipeline-detail">
                        <span className="pipeline-label">Phone:</span>
                        <span>{visitor.phoneNumber}</span>
                      </div>
                      {visitor.numberOfChildren && visitor.numberOfChildren > 0 && (
                        <div className="pipeline-detail">
                          <span className="pipeline-label">Children:</span>
                          <span>{visitor.numberOfChildren}</span>
                        </div>
                      )}
                      <div className="pipeline-time">
                        {visitor.timestamp?.toDate ? 
                          visitor.timestamp.toDate().toLocaleTimeString() : 
                          new Date(visitor.timestamp).toLocaleTimeString()}
                      </div>
                    </div>
                    <div className="pipeline-card-actions">
                      <button 
                        className="pipeline-call-btn"
                        onClick={(e) => { e.stopPropagation(); callVisitor(visitor.cardNumber); }}
                        title="Call visitor"
                      >
                        📢
                      </button>
                      <button 
                        className="pipeline-checkout-btn"
                        onClick={(e) => { e.stopPropagation(); onRecordExit(visitor.id); }}
                        title="Check out"
                      >
                        ✓
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>

          {/* Service Enquiries */}
          <div className="pipeline-column enquiries-column">
            <div className="pipeline-header">
              <h3>❓ Enquiries</h3>
              <span className="pipeline-count">
                {visitors.filter(v => v.reasonForVisit === 'Service Enquiries').length}
              </span>
            </div>
            <div className="pipeline-items">
              {visitors
                .filter(v => v.reasonForVisit === 'Service Enquiries')
                .sort((a, b) => (b.waitTime || 0) - (a.waitTime || 0))
                .map((visitor) => (
                  <div key={visitor.id} className="pipeline-card" onClick={() => setSelectedVisitor(visitor)}>
                    <div className="pipeline-card-header">
                      <h4>{visitor.name}</h4>
                      <span className={`wait-time-badge ${getWaitTimeClass(visitor.waitTime || 0)}`}>
                        {formatWaitTime(visitor.waitTime || 0)}
                      </span>
                    </div>
                    <div className="pipeline-card-body">
                      <div className="pipeline-detail">
                        <span className="pipeline-label">Card:</span>
                        <span>#{visitor.cardNumber}</span>
                      </div>
                      <div className="pipeline-detail">
                        <span className="pipeline-label">Phone:</span>
                        <span>{visitor.phoneNumber}</span>
                      </div>
                      {visitor.numberOfChildren && visitor.numberOfChildren > 0 && (
                        <div className="pipeline-detail">
                          <span className="pipeline-label">Children:</span>
                          <span>{visitor.numberOfChildren}</span>
                        </div>
                      )}
                      <div className="pipeline-time">
                        {visitor.timestamp?.toDate ? 
                          visitor.timestamp.toDate().toLocaleTimeString() : 
                          new Date(visitor.timestamp).toLocaleTimeString()}
                      </div>
                    </div>
                    <div className="pipeline-card-actions">
                      <button 
                        className="pipeline-call-btn"
                        onClick={(e) => { e.stopPropagation(); callVisitor(visitor.cardNumber); }}
                        title="Call visitor"
                      >
                        📢
                      </button>
                      <button 
                        className="pipeline-checkout-btn"
                        onClick={(e) => { e.stopPropagation(); onRecordExit(visitor.id); }}
                        title="Check out"
                      >
                        ✓
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>

          {/* General Consultation */}
          <div className="pipeline-column consultation-column">
            <div className="pipeline-header">
              <h3>� Consultation</h3>
              <span className="pipeline-count">
                {visitors.filter(v => v.reasonForVisit === 'General Consultation').length}
              </span>
            </div>
            <div className="pipeline-items">
              {visitors
                .filter(v => v.reasonForVisit === 'General Consultation')
                .sort((a, b) => (b.waitTime || 0) - (a.waitTime || 0))
                .map((visitor) => (
                  <div key={visitor.id} className="pipeline-card" onClick={() => setSelectedVisitor(visitor)}>
                    <div className="pipeline-card-header">
                      <h4>{visitor.name}</h4>
                      <span className={`wait-time-badge ${getWaitTimeClass(visitor.waitTime || 0)}`}>
                        {formatWaitTime(visitor.waitTime || 0)}
                      </span>
                    </div>
                    <div className="pipeline-card-body">
                      <div className="pipeline-detail">
                        <span className="pipeline-label">Card:</span>
                        <span>#{visitor.cardNumber}</span>
                      </div>
                      <div className="pipeline-detail">
                        <span className="pipeline-label">Phone:</span>
                        <span>{visitor.phoneNumber}</span>
                      </div>
                      {visitor.numberOfChildren && visitor.numberOfChildren > 0 && (
                        <div className="pipeline-detail">
                          <span className="pipeline-label">Children:</span>
                          <span>{visitor.numberOfChildren}</span>
                        </div>
                      )}
                      <div className="pipeline-time">
                        {visitor.timestamp?.toDate ? 
                          visitor.timestamp.toDate().toLocaleTimeString() : 
                          new Date(visitor.timestamp).toLocaleTimeString()}
                      </div>
                    </div>
                    <div className="pipeline-card-actions">
                      <button 
                        className="pipeline-call-btn"
                        onClick={(e) => { e.stopPropagation(); callVisitor(visitor.cardNumber); }}
                        title="Call visitor"
                      >
                        📢
                      </button>
                      <button 
                        className="pipeline-checkout-btn"
                        onClick={(e) => { e.stopPropagation(); onRecordExit(visitor.id); }}
                        title="Check out"
                      >
                        ✓
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>

          {/* Other Services */}
          <div className="pipeline-column other-column">
            <div className="pipeline-header">
              <h3>📋 Other</h3>
              <span className="pipeline-count">
                {visitors.filter(v => v.reasonForVisit === 'Other').length}
              </span>
            </div>
            <div className="pipeline-items">
              {visitors
                .filter(v => v.reasonForVisit === 'Other')
                .sort((a, b) => (b.waitTime || 0) - (a.waitTime || 0))
                .map((visitor) => (
                  <div key={visitor.id} className="pipeline-card" onClick={() => setSelectedVisitor(visitor)}>
                    <div className="pipeline-card-header">
                      <h4>{visitor.name}</h4>
                      <span className={`wait-time-badge ${getWaitTimeClass(visitor.waitTime || 0)}`}>
                        {formatWaitTime(visitor.waitTime || 0)}
                      </span>
                    </div>
                    <div className="pipeline-card-body">
                      <div className="pipeline-detail">
                        <span className="pipeline-label">Card:</span>
                        <span>#{visitor.cardNumber}</span>
                      </div>
                      <div className="pipeline-detail">
                        <span className="pipeline-label">Phone:</span>
                        <span>{visitor.phoneNumber}</span>
                      </div>
                      {visitor.numberOfChildren && visitor.numberOfChildren > 0 && (
                        <div className="pipeline-detail">
                          <span className="pipeline-label">Children:</span>
                          <span>{visitor.numberOfChildren}</span>
                        </div>
                      )}
                      <div className="pipeline-time">
                        {visitor.timestamp?.toDate ? 
                          visitor.timestamp.toDate().toLocaleTimeString() : 
                          new Date(visitor.timestamp).toLocaleTimeString()}
                      </div>
                    </div>
                    <div className="pipeline-card-actions">
                      <button 
                        className="pipeline-call-btn"
                        onClick={(e) => { e.stopPropagation(); callVisitor(visitor.cardNumber); }}
                        title="Call visitor"
                      >
                        📢
                      </button>
                      <button 
                        className="pipeline-checkout-btn"
                        onClick={(e) => { e.stopPropagation(); onRecordExit(visitor.id); }}
                        title="Check out"
                      >
                        ✓
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="queue-list">
          {sortedVisitors.map((visitor, index) => (
            <div key={visitor.id} className="queue-item" onClick={() => setSelectedVisitor(visitor)}>  
              <div className="queue-position">#{index + 1}</div>
              
              <div className="queue-visitor-info">
                <div className="queue-visitor-header">
                  <h3 className="queue-visitor-name">{visitor.name}</h3>
                  <span className={`priority-badge priority-${getPriorityBadge(visitor.reasonForVisit)}`}>
                    {getPriorityBadge(visitor.reasonForVisit).toUpperCase()}
                  </span>
                </div>
                
                <div className="queue-visitor-details">
                  <div className="detail-item">
                    <span className="detail-label">Card #:</span>
                    <span className="detail-value">{visitor.cardNumber}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Phone:</span>
                    <span className="detail-value">{visitor.phoneNumber}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Purpose:</span>
                    <span className="detail-value">{visitor.reasonForVisit}</span>
                  </div>
                  {visitor.numberOfChildren && visitor.numberOfChildren > 0 && (
                    <div className="detail-item">
                      <span className="detail-label">Children:</span>
                      <span className="detail-value">{visitor.numberOfChildren}</span>
                    </div>
                  )}
                </div>
              </div>
              
              <div className="queue-actions">
                <div className={`wait-time-badge ${getWaitTimeClass(visitor.waitTime || 0)}`}>
                  <span className="wait-time-value">{formatWaitTime(visitor.waitTime || 0)}</span>
                  <span className="wait-time-label">Waiting</span>
                </div>
                <button 
                  className="call-button"
                  onClick={(e) => { e.stopPropagation(); callVisitor(visitor.cardNumber); }}
                  title="Call visitor"
                >
                  📢 Call
                </button>
                <button 
                  className="checkout-button"
                  onClick={(e) => { e.stopPropagation(); onRecordExit(visitor.id); }}
                  title="Check out"
                >
                  Check Out
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      
      <VisitorDetailsModal 
        visitor={selectedVisitor} 
        onClose={() => setSelectedVisitor(null)} 
      />
    </div>
  );
};

export default QueueManagement;
