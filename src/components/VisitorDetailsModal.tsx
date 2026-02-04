import React from 'react';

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

interface VisitorDetailsModalProps {
  visitor: Visitor | null;
  onClose: () => void;
}

const VisitorDetailsModal: React.FC<VisitorDetailsModalProps> = ({ visitor, onClose }) => {
  if (!visitor) return null;

  const formatDate = (timestamp: any) => {
    const date = timestamp?.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('en-GB', { 
      day: '2-digit', 
      month: 'short', 
      year: 'numeric' 
    });
  };

  const formatTime = (timestamp: any) => {
    const date = timestamp?.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleTimeString('en-GB', { 
      hour: '2-digit', 
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const formatWaitTime = (minutes: number): string => {
    if (minutes < 60) {
      return `${minutes} minutes`;
    }
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours} hour${hours > 1 ? 's' : ''} ${mins} minute${mins !== 1 ? 's' : ''}`;
  };

  const getWaitTimeClass = (minutes: number): string => {
    if (minutes < 30) return 'wait-normal';
    if (minutes < 60) return 'wait-warning';
    return 'wait-urgent';
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Visitor Details</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        
        <div className="modal-body">
          <div className="modal-section">
            <div className="modal-card-badge">Card #{visitor.cardNumber}</div>
          </div>

          <div className="modal-section">
            <label className="modal-label">Full Name</label>
            <div className="modal-value modal-name">{visitor.name}</div>
          </div>

          <div className="modal-section">
            <label className="modal-label">Phone Number</label>
            <div className="modal-value">{visitor.phoneNumber}</div>
          </div>

          <div className="modal-section">
            <label className="modal-label">Purpose of Visit</label>
            <div className="modal-value modal-purpose">{visitor.reasonForVisit}</div>
          </div>

          {visitor.numberOfChildren && visitor.numberOfChildren > 0 && (
            <div className="modal-section">
              <label className="modal-label">Number of Children</label>
              <div className="modal-value">{visitor.numberOfChildren}</div>
            </div>
          )}

          <div className="modal-divider"></div>

          <div className="modal-section">
            <label className="modal-label">Entry Date</label>
            <div className="modal-value">{formatDate(visitor.timestamp)}</div>
          </div>

          <div className="modal-section">
            <label className="modal-label">Entry Time</label>
            <div className="modal-value modal-time">{formatTime(visitor.timestamp)}</div>
          </div>

          <div className="modal-section">
            <label className="modal-label">Current Wait Time</label>
            <div className={`modal-value modal-wait ${getWaitTimeClass(visitor.waitTime || 0)}`}>
              {formatWaitTime(visitor.waitTime || 0)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VisitorDetailsModal;
