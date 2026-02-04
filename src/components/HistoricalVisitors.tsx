import { useState, useEffect, useMemo } from 'react';
import Calendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import { getCurrentEmbassy } from '../config/embassies';

interface HistoricalVisitor {
  id: string;
  cardNumber: string;
  name: string;
  phoneNumber: string;
  reasonForVisit: string;
  numberOfChildren?: number;
  timestamp: any;
  exitTime?: any;
}

type DateRange = 'day' | 'week' | 'month' | 'year';

const HistoricalVisitors = () => {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [dateRange] = useState<DateRange>('day');
  const [searchQuery, setSearchQuery] = useState('');
  const [visitors, setVisitors] = useState<HistoricalVisitor[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showCalendar, setShowCalendar] = useState(false);
  const [selectedVisitor, setSelectedVisitor] = useState<HistoricalVisitor | null>(null);
  const [reasonFilter, setReasonFilter] = useState<string>('all');

  const getRangeForDate = (date: Date, range: DateRange) => {
    const baseDate = new Date(date);

    if (range === 'day') {
      const startDate = new Date(baseDate);
      startDate.setHours(0, 0, 0, 0);
      const endDate = new Date(baseDate);
      endDate.setHours(23, 59, 59, 999);
      return { startDate, endDate };
    }

    if (range === 'week') {
      const startDate = new Date(baseDate);
      const day = (startDate.getDay() + 6) % 7; // Monday as first day
      startDate.setDate(startDate.getDate() - day);
      startDate.setHours(0, 0, 0, 0);

      const endDate = new Date(startDate);
      endDate.setDate(endDate.getDate() + 6);
      endDate.setHours(23, 59, 59, 999);
      return { startDate, endDate };
    }

    if (range === 'month') {
      const startDate = new Date(baseDate.getFullYear(), baseDate.getMonth(), 1);
      startDate.setHours(0, 0, 0, 0);
      const endDate = new Date(baseDate.getFullYear(), baseDate.getMonth() + 1, 0);
      endDate.setHours(23, 59, 59, 999);
      return { startDate, endDate };
    }

    const startDate = new Date(baseDate.getFullYear(), 0, 1);
    startDate.setHours(0, 0, 0, 0);
    const endDate = new Date(baseDate.getFullYear(), 11, 31);
    endDate.setHours(23, 59, 59, 999);
    return { startDate, endDate };
  };

  const loadVisitors = async (date: Date, range: DateRange) => {
    setLoading(true);
    setError('');
    
    try {
      const { startDate, endDate } = getRangeForDate(date, range);

      const embassyCode = getCurrentEmbassy();
      const visitorsRef = collection(db, 'visitors');
      const q = query(
        visitorsRef,
        where('embassyCode', '==', embassyCode),
        where('timestamp', '>=', startDate),
        where('timestamp', '<=', endDate),
        orderBy('timestamp', 'desc')
      );

      const querySnapshot = await getDocs(q);
      const visitorsData: HistoricalVisitor[] = [];

      querySnapshot.forEach((doc) => {
        visitorsData.push({
          id: doc.id,
          ...doc.data()
        } as HistoricalVisitor);
      });

      setVisitors(visitorsData);
    } catch (err: any) {
      console.error('Error loading visitors:', err);
      setError('Failed to load visitors. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVisitors(selectedDate, dateRange);
  }, [selectedDate, dateRange]);

  const formatTime = (timestamp: any) => {
    if (!timestamp) return 'N/A';
    const date = timestamp?.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleTimeString('en-GB', { 
      hour: '2-digit', 
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('en-GB', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatRangeLabel = () => {
    const { startDate, endDate } = getRangeForDate(selectedDate, dateRange);
    const startLabel = startDate.toLocaleDateString('en-GB', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
    const endLabel = endDate.toLocaleDateString('en-GB', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });

    if (dateRange === 'day') {
      return formatDate(selectedDate);
    }

    if (dateRange === 'month') {
      return new Date(selectedDate).toLocaleDateString('en-GB', {
        year: 'numeric',
        month: 'long'
      });
    }

    if (dateRange === 'year') {
      return new Date(selectedDate).getFullYear().toString();
    }

    return `${startLabel} - ${endLabel}`;
  };

  const filteredVisitors = useMemo(() => {
    let filtered = visitors;

    // Filter by reason
    if (reasonFilter !== 'all') {
      filtered = filtered.filter((visitor) => visitor.reasonForVisit === reasonFilter);
    }

    // Filter by search query
    const queryText = searchQuery.trim().toLowerCase();
    if (queryText) {
      filtered = filtered.filter((visitor) => {
        const name = visitor.name?.toLowerCase() || '';
        const phone = visitor.phoneNumber?.toLowerCase() || '';
        const card = visitor.cardNumber?.toLowerCase() || '';
        return name.includes(queryText) || phone.includes(queryText) || card.includes(queryText);
      });
    }

    return filtered;
  }, [searchQuery, visitors, reasonFilter]);

  // Get unique reasons for filter dropdown
  const uniqueReasons = useMemo(() => {
    const reasons = new Set(visitors.map(v => v.reasonForVisit));
    return Array.from(reasons).sort();
  }, [visitors]);


  return (
    <div className="historical-container">
      <div className="historical-toolbar">
        <div className="toolbar-section toolbar-left">
          <button
            type="button"
            className="toolbar-btn toolbar-calendar-btn"
            onClick={() => setShowCalendar(!showCalendar)}
          >
            📅 {formatRangeLabel()}
          </button>
        </div>
        <div className="toolbar-section toolbar-center">
          <div className="historical-search">
            <input
              id="search-input"
              type="text"
              placeholder="Search name, phone, or card #"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
        <div className="toolbar-section toolbar-right">
          <select
            className="toolbar-reason-filter"
            value={reasonFilter}
            onChange={(e) => setReasonFilter(e.target.value)}
          >
            <option value="all">All Purposes ({visitors.length})</option>
            {uniqueReasons.map((reason) => {
              const count = visitors.filter(v => v.reasonForVisit === reason).length;
              return (
                <option key={reason} value={reason}>
                  {reason} ({count})
                </option>
              );
            })}
          </select>
          <div className="visitor-count">
            <strong>{filteredVisitors.length}</strong>
          </div>
        </div>
      </div>

      {showCalendar && (
        <div className="calendar-modal-overlay" onClick={() => setShowCalendar(false)}>
          <div className="calendar-modal" onClick={(e) => e.stopPropagation()}>
            <div className="calendar-modal-header">
              <h3>Select Date Range</h3>
              <button
                type="button"
                className="calendar-modal-close"
                onClick={() => setShowCalendar(false)}
              >
                ✕
              </button>
            </div>
            
            <div className="calendar-panel">
              <Calendar
                onChange={(value) => {
                  setSelectedDate(value as Date);
                  if (dateRange === 'day') {
                    setShowCalendar(false);
                  }
                }}
                value={selectedDate}
                maxDate={new Date()}
                showNeighboringMonth={false}
              />
            </div>

            <div className="calendar-modal-footer">
              <button
                type="button"
                className="calendar-modal-apply"
                onClick={() => setShowCalendar(false)}
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="historical-error">
          {error}
        </div>
      )}

      {loading ? (
        <div className="historical-loading">
          Loading visitors...
        </div>
      ) : filteredVisitors.length === 0 ? (
        <div className="historical-empty">
          <p>No visitors found for {formatRangeLabel()}</p>
        </div>
      ) : (
        <div className="historical-table-container">
          <table className="historical-table">
            <thead>
              <tr>
                <th>Card #</th>
                <th>Name</th>
                <th>Phone</th>
                <th>Time In</th>
                <th>Time Out</th>
              </tr>
            </thead>
            <tbody>
              {filteredVisitors.map((visitor) => (
                <tr 
                  key={visitor.id} 
                  className={!visitor.exitTime ? 'visitor-active' : ''}
                  onClick={() => setSelectedVisitor(visitor)}
                  style={{ cursor: 'pointer' }}
                >
                  <td className="card-number">#{visitor.cardNumber}</td>
                  <td className="visitor-name">{visitor.name}</td>
                  <td className="visitor-phone">{visitor.phoneNumber || '-'}</td>
                  <td className="time-in">{formatTime(visitor.timestamp)}</td>
                  <td className="time-out">
                    {visitor.exitTime ? formatTime(visitor.exitTime) : (
                      <span className="badge-active">Active</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Visitor Details Modal */}
      {selectedVisitor && (
        <div className="visitor-details-overlay" onClick={() => setSelectedVisitor(null)}>
          <div className="visitor-details-modal" onClick={(e) => e.stopPropagation()}>
            <div className="visitor-details-header">
              <h3>Visitor Details</h3>
              <button
                type="button"
                className="visitor-details-close"
                onClick={() => setSelectedVisitor(null)}
              >
                ✕
              </button>
            </div>
            
            <div className="visitor-details-body">
              <div className="visitor-detail-row">
                <span className="detail-label">Card Number</span>
                <span className="detail-value">#{selectedVisitor.cardNumber}</span>
              </div>
              
              <div className="visitor-detail-row">
                <span className="detail-label">Name</span>
                <span className="detail-value">{selectedVisitor.name}</span>
              </div>
              
              <div className="visitor-detail-row">
                <span className="detail-label">Phone Number</span>
                <span className="detail-value">{selectedVisitor.phoneNumber || 'Not provided'}</span>
              </div>
              
              <div className="visitor-detail-row">
                <span className="detail-label">Reason for Visit</span>
                <span className="detail-value">{selectedVisitor.reasonForVisit}</span>
              </div>
              
              {selectedVisitor.numberOfChildren !== undefined && selectedVisitor.numberOfChildren > 0 && (
                <div className="visitor-detail-row">
                  <span className="detail-label">Number of Children</span>
                  <span className="detail-value">{selectedVisitor.numberOfChildren}</span>
                </div>
              )}
              
              <div className="visitor-detail-row">
                <span className="detail-label">Time In</span>
                <span className="detail-value">{formatTime(selectedVisitor.timestamp)}</span>
              </div>
              
              <div className="visitor-detail-row">
                <span className="detail-label">Time Out</span>
                <span className="detail-value">
                  {selectedVisitor.exitTime ? formatTime(selectedVisitor.exitTime) : (
                    <span className="badge-active">Still Inside</span>
                  )}
                </span>
              </div>
              
              {selectedVisitor.exitTime && (
                <div className="visitor-detail-row">
                  <span className="detail-label">Total Stay Duration</span>
                  <span className="detail-value">
                    {(() => {
                      const timeIn = selectedVisitor.timestamp?.toDate ? selectedVisitor.timestamp.toDate() : new Date(selectedVisitor.timestamp);
                      const timeOut = selectedVisitor.exitTime?.toDate ? selectedVisitor.exitTime.toDate() : new Date(selectedVisitor.exitTime);
                      const diffMs = timeOut.getTime() - timeIn.getTime();
                      const diffMins = Math.floor(diffMs / 60000);
                      const hours = Math.floor(diffMins / 60);
                      const mins = diffMins % 60;
                      return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
                    })()}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HistoricalVisitors;
