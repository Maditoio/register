import React, { useState } from 'react';
import { signOut } from 'firebase/auth';
import { auth } from '../firebase';

interface SettingsProps {
  onBack: () => void;
  userRole: string;
  userEmbassy: string;
  onManageEmbassies: () => void;
  onNavigateToHistory: () => void;
}

const Settings: React.FC<SettingsProps> = ({ onBack, userRole, userEmbassy, onManageEmbassies, onNavigateToHistory }) => {
  const [newUserEmail, setNewUserEmail] = useState('');
  const [showAddUserForm, setShowAddUserForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formMessage, setFormMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormMessage(null);

    if (!newUserEmail.trim()) {
      setFormMessage({ type: 'error', text: 'Please enter an email address' });
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newUserEmail)) {
      setFormMessage({ type: 'error', text: 'Please enter a valid email address' });
      return;
    }

    setIsSubmitting(true);

    try {
      // Generate a temporary password (user should change on first login)
      const tempPassword = 'Temp' + Math.random().toString(36).slice(-8);
      
      // Call Firebase Cloud Function to create user account
      const response = await fetch('https://us-central1-drcembassy-d228f.cloudfunctions.net/createUser', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: newUserEmail,
          password: tempPassword,
          embassyCode: userEmbassy,
          role: 'user'
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to create user');
      }

      await response.json();
      
      setFormMessage({ 
        type: 'success', 
        text: `User created! Email: ${newUserEmail}, Temp Password: ${tempPassword}` 
      });
      setNewUserEmail('');
      setTimeout(() => {
        setShowAddUserForm(false);
        setFormMessage(null);
      }, 3000);
    } catch (error: any) {
      console.error('Error creating user:', error);
      setFormMessage({ 
        type: 'error', 
        text: error.message || 'Failed to create user. Please try again.' 
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="app">
      <div className="queue-wrapper">
        <div className="queue-nav">
          <button onClick={onBack} className="back-button">
            ← Back
          </button>
          <h1>Settings</h1>
          <div className="queue-nav-right"></div>
        </div>

        <div className="settings-container">
          <div className="settings-section">
            <h2>Account Settings</h2>
            <div className="settings-content">
              <button
                onClick={onNavigateToHistory}
                className="settings-button"
              >
                📋 Historical Visitors
              </button>
              <div className="settings-item">
                <span className="settings-label">User Role:</span>
                <span className="settings-value">{userRole === 'super-admin' ? 'Super Admin' : 'Admin'}</span>
              </div>
            </div>
          </div>

          {userRole === 'admin' || userRole === 'super-admin' ? (
            <div className="settings-section">
              <h2>User Management</h2>
              <div className="settings-content">
                {!showAddUserForm ? (
                  <button
                    onClick={() => setShowAddUserForm(true)}
                    className="settings-button"
                  >
                    ➕ Add New User
                  </button>
                ) : (
                  <form onSubmit={handleAddUser} className="user-form">
                    {formMessage && (
                      <div className={`form-message ${formMessage.type}`}>
                        {formMessage.text}
                      </div>
                    )}
                    <div className="form-group form-group-top">
                      <input
                        type="email"
                        placeholder="User Email"
                        value={newUserEmail}
                        onChange={(e) => setNewUserEmail(e.target.value)}
                        required
                      />
                    </div>
                    <div className="form-group form-group-bottom">
                      <select disabled className="inline-select">
                        <option value="user">Role: User</option>
                      </select>
                    </div>
                    <div className="form-actions">
                      <button
                        type="submit"
                        className="submit-button"
                        disabled={isSubmitting}
                      >
                        {isSubmitting ? 'Creating...' : 'Create User'}
                      </button>
                      <button
                        type="button"
                        className="cancel-button"
                        onClick={() => {
                          setShowAddUserForm(false);
                          setNewUserEmail('');
                          setFormMessage(null);
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          ) : null}

          {userRole === 'super-admin' && (
            <div className="settings-section">
              <h2>Administration</h2>
              <div className="settings-content">
                <button 
                  onClick={() => {
                    onManageEmbassies();
                  }}
                  className="settings-button"
                >
                  ⚙️ Manage Embassies
                </button>
              </div>
            </div>
          )}

          <div className="settings-section danger-zone">
            <h2>Security</h2>
            <div className="settings-content">
              <button 
                onClick={handleLogout}
                className="settings-button logout-button"
              >
                🚪 Logout
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
