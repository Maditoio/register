import { useState, useEffect } from 'react';
import { getVisitorStatistics, VisitorStats } from '../services/statisticsService';

interface StatisticsProps {
  onNavigateToQueue: () => void;
  onNavigateToSettings?: () => void;
  onNavigateToHistory?: () => void;
}

const Statistics = ({ onNavigateToQueue, onNavigateToSettings, onNavigateToHistory }: StatisticsProps) => {
  const [stats, setStats] = useState<VisitorStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStatistics = async () => {
    setLoading(true);
    setError('');
    const result = await getVisitorStatistics();
    
    if (result.success && result.stats) {
      setStats(result.stats);
    } else {
      setError(result.error || 'Failed to load statistics');
    }
    setLoading(false);
  };

  useEffect(() => {
    loadStatistics();
  }, []);

  const formatTime = (minutes: number): string => {
    if (minutes < 60) {
      return `${minutes} min`;
    }
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  if (loading) {
    return (
      <div className="stats-container">
        <div className="loading">Loading statistics...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="stats-container">
        <div className="error-message">{error}</div>
        <button onClick={loadStatistics} className="refresh-button">
          Retry
        </button>
      </div>
    );
  }

  if (!stats) {
    return <div className="stats-container">No data available</div>;
  }

  return (
    <div className="stats-container">
      <div className="stats-header">
        <div className="stats-header-content">
          <h1>Dashboard</h1>
          <p className="stats-subtitle">Real-time visitor analytics</p>
        </div>
        <div className="stats-header-actions">
          <button onClick={onNavigateToQueue} className="stats-nav-button queue-nav-btn">
            👥 Queue
          </button>
          {onNavigateToHistory && (
            <button onClick={onNavigateToHistory} className="stats-nav-button history-nav-btn">
              📋 History
            </button>
          )}
          {onNavigateToSettings && (
            <button onClick={onNavigateToSettings} className="stats-nav-button settings-nav-btn">
              ⚙️ Settings
            </button>
          )}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Visitors</div>
          <div className="stat-value">{stats.totalVisitors}</div>
          <div className="stat-subtext">All time</div>
        </div>

        <div className="stat-card highlight">
          <div className="stat-label">Currently Inside</div>
          <div className="stat-value">{stats.activeVisitors}</div>
          <div className="stat-subtext">Active now</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Completed Visits</div>
          <div className="stat-value">{stats.completedVisits}</div>
          <div className="stat-subtext">Checked out</div>
        </div>

        <div className="stat-card accent">
          <div className="stat-label">Avg. Stay Time</div>
          <div className="stat-value">{formatTime(stats.averageStayTime)}</div>
          <div className="stat-subtext">Per visit</div>
        </div>
      </div>

      {/* Time-based Stats */}
      <div className="stats-timeline">
        <div className="timeline-card">
          <div className="timeline-label">Today</div>
          <div className="timeline-value">{stats.todayVisitors}</div>
        </div>
        <div className="timeline-card">
          <div className="timeline-label">This Week</div>
          <div className="timeline-value">{stats.thisWeekVisitors}</div>
        </div>
        <div className="timeline-card">
          <div className="timeline-label">This Month</div>
          <div className="timeline-value">{stats.thisMonthVisitors}</div>
        </div>
      </div>

      {/* Visits by Reason with Average Time */}
      <div className="stats-section">
        <h2>Visit Breakdown by Purpose</h2>
        <div className="table-container">
          <table className="stats-table">
            <thead>
              <tr>
                <th>Purpose of Visit</th>
                <th>Count</th>
                <th>Percentage</th>
                <th>Avg. Stay Time</th>
              </tr>
            </thead>
            <tbody>
              {stats.visitsByReasonWithAvgTime.map((item, index) => {
                const percentage = ((item.count / stats.totalVisitors) * 100).toFixed(1);
                return (
                  <tr key={index}>
                    <td className="purpose-cell">{item.reason}</td>
                    <td className="count-cell">{item.count}</td>
                    <td className="percent-cell">
                      <div className="percent-bar-container">
                        <div 
                          className="percent-bar" 
                          style={{ width: `${percentage}%` }}
                        />
                        <span className="percent-text">{percentage}%</span>
                      </div>
                    </td>
                    <td className="time-cell">{formatTime(item.avgStayTime)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* All Purposes (including those without completed visits) */}
      {Object.keys(stats.visitsByReason).length > stats.visitsByReasonWithAvgTime.length && (
        <div className="stats-section">
          <h3>All Visit Purposes (Including Active)</h3>
          <div className="table-container">
            <table className="stats-table simple-stats-table">
              <thead>
                <tr>
                  <th>Purpose</th>
                  <th>Count</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(stats.visitsByReason)
                  .sort((a, b) => b[1] - a[1])
                  .map(([reason, count], index) => (
                    <tr key={index}>
                      <td>{reason}</td>
                      <td className="count-cell">{count}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default Statistics;
