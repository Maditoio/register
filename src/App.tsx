import React, { useState, useEffect } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from './firebase';
import { saveVisitor, getActiveVisitors, recordExit } from './services/visitorService';
import { getUserEmbassy } from './services/embassyService';
import { VISIT_REASONS } from './types';
import QRScanner from './components/QRScanner';
import Login from './components/Login';
import Statistics from './components/Statistics';
import QueueManagement from './components/QueueManagement';
import HistoricalVisitors from './components/HistoricalVisitors';
import EmbassyManagement from './components/EmbassyManagement';
import Settings from './components/Settings';
import './App.css';

function App() {
  const [view, setView] = useState<'entry' | 'exit' | 'queue' | 'stats' | 'history' | 'manage' | 'settings'>('entry');
  const [showQRScanner, setShowQRScanner] = useState(false);
  const [qrScanMode, setQRScanMode] = useState<'entry' | 'exit'>('entry');
  const [user, setUser] = useState<User | null>(null);
  const [userEmbassy, setUserEmbassy] = useState<string>('');
  const [userRole, setUserRole] = useState<string>('user');
  const [loadingEmbassy, setLoadingEmbassy] = useState(true);
  const [formData, setFormData] = useState({
    cardNumber: '1',
    name: '',
    phoneNumber: '',
    reasonForVisit: '',
    numberOfChildren: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [error, setError] = useState('');
  const [activeVisitors, setActiveVisitors] = useState<any[]>([]);

  const sanitizeInput = (input: string): string => {
    return input.replace(/[<>{}]/g, '').trim();
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;

    let sanitizedValue = value;
    if (name === 'name') {
      sanitizedValue = value.replace(/[^a-zA-Z\s'-]/g, '').substring(0, 100);
    } else if (name === 'phoneNumber') {
      sanitizedValue = value.replace(/[^0-9]/g, '').substring(0, 10);
    } else if (name === 'numberOfChildren') {
      sanitizedValue = value.replace(/[^0-9]/g, '').substring(0, 3);
    } else {
      sanitizedValue = sanitizeInput(value);
    }

    setFormData((prev) => ({
      ...prev,
      [name]: sanitizedValue
    }));
  };

  const loadActiveVisitors = async () => {
    const result = await getActiveVisitors();
    if (result.success && result.visitors) {
      setActiveVisitors(result.visitors);
    }
  };

  const handleRecordExit = async (visitorId: string) => {
    const result = await recordExit(visitorId);
    if (result.success) {
      setSuccessMessage('✓ Checked out successfully!');
      setShowSuccess(true);
      loadActiveVisitors();
      setTimeout(() => {
        setShowSuccess(false);
        setSuccessMessage('');
      }, 3000);
    } else {
      setError('Failed to record exit');
    }
  };

  const handleQRScan = (decodedText: string) => {
    const visitorNumber = parseInt(decodedText, 10);

    if (!isNaN(visitorNumber) && visitorNumber >= 1 && visitorNumber <= 200) {
      if (qrScanMode === 'entry') {
        setFormData((prev) => ({
          ...prev,
          cardNumber: visitorNumber.toString()
        }));
      } else {
        const visitor = activeVisitors.find((v) => v.cardNumber === visitorNumber.toString());
        if (visitor) {
          handleRecordExit(visitor.id);
        } else {
          setError(`Card #${visitorNumber} is not currently checked in`);
        }
      }
      setShowQRScanner(false);
    } else {
      setError('Invalid card number. QR code must be between 1-200');
    }
  };

  const handleQRError = (errorMessage: string) => {
    console.error('QR scan error:', errorMessage);
    setError('Unable to scan QR code. Please try again.');
  };

  const openQRScanner = (mode: 'entry' | 'exit') => {
    setQRScanMode(mode);
    setShowQRScanner(true);
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);

      if (currentUser) {
        const result = await getUserEmbassy(currentUser.uid);
        if (result.success && result.embassyCode) {
          setUserEmbassy(result.embassyCode);
          setUserRole(result.role || 'admin');
        }
      }

      setLoadingEmbassy(false);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (view === 'exit') {
      loadActiveVisitors();
    }
  }, [view]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError('');

    const cardNum = parseInt(formData.cardNumber);
    if (isNaN(cardNum) || cardNum < 1 || cardNum > 200) {
      setError('Invalid card number. Please select a valid card number (1-200)');
      return;
    }

    if (formData.name.length < 2 || !/^[a-zA-Z\s'-]+$/.test(formData.name)) {
      setError('Please enter a valid name (at least 2 characters, letters only)');
      return;
    }

    const phoneDigits = formData.phoneNumber.replace(/\D/g, '');
    const startsWithPlus = formData.phoneNumber.trim().startsWith('+');

    if (startsWithPlus) {
      if (phoneDigits.length !== 12) {
        setError('Phone number with + must be 12 digits (e.g., +27 12 345 6789)');
        return;
      }
    } else {
      if (phoneDigits.length !== 10) {
        setError('Phone number must be 10 digits (e.g., 012 345 6789)');
        return;
      }
    }

    if (!VISIT_REASONS.some((reason) => reason.value === formData.reasonForVisit)) {
      setError('Please select a valid reason for visit');
      return;
    }

    setIsSubmitting(true);

    const visitorData = {
      cardNumber: formData.cardNumber,
      name: formData.name,
      phoneNumber: formData.phoneNumber,
      reasonForVisit: formData.reasonForVisit,
      ...(formData.numberOfChildren && { numberOfChildren: parseInt(formData.numberOfChildren) || undefined })
    };

    const result = await saveVisitor(visitorData);

    if (result.success) {
      setSuccessMessage('✓ Visitor registered successfully!');
      setShowSuccess(true);
      setFormData({
        cardNumber: '1',
        name: '',
        phoneNumber: '',
        reasonForVisit: '',
        numberOfChildren: ''
      });

      setTimeout(() => {
        setShowSuccess(false);
        setSuccessMessage('');
      }, 3000);
    } else {
      setError(typeof result.error === 'string' ? result.error : 'Failed to register visitor. Please try again.');
    }

    setIsSubmitting(false);
  };

  // Require authentication for all views
  if (!user) {
    return <Login onLoginSuccess={() => {}} />;
  }

  // Loading embassy assignment
  if (loadingEmbassy) {
    return (
      <div className="app">
        <div className="container">
          <div className="loading">Loading your embassy assignment...</div>
        </div>
      </div>
    );
  }

  // No embassy assignment - show error
  if (!userEmbassy) {
    return (
      <div className="app">
        <div className="container">
          <div className="error-message">
            <h2>No Embassy Assignment</h2>
            <p>Your account has not been assigned to an embassy yet.</p>
            <p>Please contact your administrator to assign you to an embassy.</p>
            <button onClick={() => auth.signOut()} className="btn btn-secondary">Logout</button>
          </div>
        </div>
      </div>
    );
  }

  // Show embassy management (super admin only)
  if (view === 'manage') {
    return <EmbassyManagement user={user} userRole={userRole} onBack={() => setView('entry')} />;
  }

  // Show settings
  if (view === 'settings') {
    return (
      <Settings 
        onBack={() => setView('stats')}
        userRole={userRole}
        userEmbassy={userEmbassy}
        onManageEmbassies={() => setView('manage')}
        onNavigateToHistory={() => setView('history')}
      />
    );
  }

  // Show historical visitors
  if (view === 'history') {
    return (
      <div className="app">
        <div className="history-wrapper">
          <div className="history-nav">
            <div className="history-nav-actions">
              <button onClick={() => setView('entry')} className="history-back">
                ← Back
              </button>
              <button 
                onClick={() => setView('stats')}
                className="history-stats-btn"
              >
                📊 Dashboard
              </button>
            </div>
            <div className="history-title-block">
              <h1>Historical Visitors</h1>
            </div>
          </div>
          <HistoricalVisitors />
        </div>
      </div>
    );
  }

  // Show statistics dashboard
  if (view === 'stats') {
    return <Statistics 
      onNavigateToQueue={() => setView('queue')}
      onNavigateToSettings={() => setView('settings')}
      onNavigateToHistory={() => setView('history')}
    />;
  }

  // Show queue management
  if (view === 'queue') {
    return (
      <div className="app">
        <div className="queue-wrapper">
          <div className="queue-nav">
            <div className="queue-nav-actions">
              <button onClick={() => setView('entry')} className="back-button">
                ← Back
              </button>
              <button
                className="back-button"
                onClick={() => setView('stats')}
                title="View Statistics"
              >
                📊 Dashboard
              </button>
            </div>
            <h1>Visitor Queue</h1>
          </div>
          <QueueManagement onRecordExit={handleRecordExit} />
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <div className="container">
        <div className="tabs">
          <button 
            className={`tab ${view === 'entry' ? 'active' : ''}`}
            onClick={() => setView('entry')}
          >
            Check-In
          </button>
          <button 
            className={`tab ${view === 'exit' ? 'active' : ''}`}
            onClick={() => setView('exit')}
          >
            Check-Out
          </button>
        </div>

        {showSuccess && (
          <div className="success-message">
            {successMessage || '✓ Success!'}
          </div>
        )}

        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        {view === 'entry' && (
          <div className="tab-content active">
            <form onSubmit={handleSubmit} className="registration-form">
                <div className="form-group form-group-top">
                  <div className="input-with-qr">
                    <select
                      id="cardNumber"
                      name="cardNumber"
                      value={formData.cardNumber}
                      onChange={handleInputChange}
                      required
                      title="Select the number on the visitor's card"
                    >
                      {Array.from({ length: 200 }, (_, i) => i + 1).map((num) => (
                        <option key={num} value={num}>
                          {num}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="qr-icon-btn"
                      onClick={() => openQRScanner('entry')}
                      title="Scan QR Code"
                    >
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M3 11h8V3H3v8zm2-6h4v4H5V5zm-2 8h8v8H3v-8zm2 6h4v-4H5v4zm8-14v8h8V3h-8zm6 6h-4V5h4v4zm-6 4h2v2h-2v-2zm2 2h2v2h-2v-2zm-2 2h2v2h-2v-2zm4-4h2v2h-2v-2zm2 2h2v2h-2v-2zm-2 2h2v2h-2v-2z"/>
                      </svg>
                    </button>
                  </div>
                </div>

                <div className="form-group">
                  <select
                    id="reasonForVisit"
                    name="reasonForVisit"
                    value={formData.reasonForVisit}
                    onChange={handleInputChange}
                    required
                    className="purpose-select"
                  >
                    <option value="">Select purpose / Sélectionner l'objet</option>
                    {VISIT_REASONS.map((reason) => (
                      <option key={reason.value} value={reason.value}>
                        {reason.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <input
                    id="name"
                    name="name"
                    type="text"
                    value={formData.name}
                    onChange={handleInputChange}
                    placeholder="Full Name"
                    required
                    maxLength={100}
                  />
                </div>

                <div className="form-group">
                  <input
                    id="phoneNumber"
                    name="phoneNumber"
                    type="text"
                    value={formData.phoneNumber}
                    onChange={handleInputChange}
                    placeholder="Phone Number"
                    required
                    maxLength={10}
                  />
                </div>

                <div className="form-group form-group-bottom">
                  <select
                    id="numberOfChildren"
                    name="numberOfChildren"
                    value={formData.numberOfChildren}
                    onChange={handleInputChange}
                    className="inline-select"
                  >
                    <option value="">Number of Children</option>
                    {Array.from({ length: 101 }, (_, i) => i).map((num) => (
                      <option key={num} value={num}>
                        {num}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  className="submit-button"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <span className="spinner"></span>
                      Processing
                    </>
                  ) : (
                    'Submit'
                  )}
                </button>
              </form>
              {(userRole === 'admin' || userRole === 'super-admin') && (
                <button
                  type="button"
                  className="dashboard-btn-bottom"
                  onClick={() => setView('stats')}
                >
                  📊 Dashboard
                </button>
              )}
          </div>
        )}

        {view === 'exit' && (
          <div className="tab-content active">
            <div className="form-group form-group-top">
              <div className="input-with-qr">
                <select 
                  id="exitCardNumber"
                  defaultValue=""
                  onChange={(e) => {
                    const cardNumber = e.target.value;
                    if (cardNumber) {
                      const visitor = activeVisitors.find(v => v.cardNumber === cardNumber);
                      if (visitor) {
                        handleRecordExit(visitor.id);
                        (e.target as HTMLSelectElement).value = '';
                      } else {
                        setError(`Card #${cardNumber} is not currently checked in`);
                        setTimeout(() => setError(''), 3000);
                      }
                    }
                  }}
                >
                  <option value="">Select Ticket Number</option>
                  {Array.from({ length: 200 }, (_, i) => i + 1).map((num) => (
                    <option key={num} value={num}>
                      {num}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="qr-icon-btn"
                  onClick={() => openQRScanner('exit')}
                  title="Scan QR Code"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M3 11h8V3H3v8zm2-6h4v4H5V5zm-2 8h8v8H3v-8zm2 6h4v-4H5v4zm8-14v8h8V3h-8zm6 6h-4V5h4v4zm-6 4h2v2h-2v-2zm2 2h2v2h-2v-2zm-2 2h2v2h-2v-2zm4-4h2v2h-2v-2zm2 2h2v2h-2v-2zm-2 2h2v2h-2v-2z"/>
                  </svg>
                </button>
              </div>
            </div>
            
            <button
              type="button"
              className="submit-button"
              onClick={() => {
                const select = document.getElementById('exitCardNumber') as HTMLSelectElement;
                const cardNumber = select.value;
                if (cardNumber) {
                  const visitor = activeVisitors.find(v => v.cardNumber === cardNumber);
                  if (visitor) {
                    handleRecordExit(visitor.id);
                    select.value = '';
                  } else {
                    setError(`Card #${cardNumber} is not currently checked in`);
                    setTimeout(() => setError(''), 3000);
                  }
                } else {
                  setError('Please select a ticket number or scan QR code');
                  setTimeout(() => setError(''), 3000);
                }
              }}
            >
              Check-Out
            </button>
          </div>
        )}

        <footer className="app-footer">
          <span className="footer-text">Designed by <a href="https://axenlabs.co.za" target="_blank" rel="noopener noreferrer">axenlabs.co.za</a></span>
          <span className="footer-version">v1.0</span>
        </footer>
      </div>

      {showQRScanner && (
        <div className="qr-modal-overlay">
          <div className="qr-modal">
            <div className="qr-modal-header">
              <h2>{qrScanMode === 'entry' ? 'Scan Visitor Card' : 'Scan to Check Out'}</h2>
              <button 
                className="qr-close-btn"
                onClick={() => setShowQRScanner(false)}
              >
                ✕
              </button>
            </div>
            <div className="qr-modal-body">
              <QRScanner onScan={handleQRScan} onError={handleQRError} />
            </div>
            <div className="qr-modal-footer">
              <p className="qr-instruction">Point camera at visitor card QR code</p>
              <button 
                className="qr-cancel-button"
                onClick={() => setShowQRScanner(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
