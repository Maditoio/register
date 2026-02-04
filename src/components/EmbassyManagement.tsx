import { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { httpsCallable } from 'firebase/functions';
import { functions } from '../firebase';
import { getAllEmbassies, createEmbassy, getAllUserAssignments, assignUserToEmbassy, removeUserAssignment, Embassy, UserProfile } from '../services/embassyService';
import { COUNTRIES } from '../config/countries';

interface EmbassyManagementProps {
  user: User;
  userRole: string;
  onBack: () => void;
}

const EmbassyManagement = ({ user, userRole, onBack }: EmbassyManagementProps) => {
  const [embassies, setEmbassies] = useState<Embassy[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'embassies' | 'users'>('embassies');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // New embassy form
  const [newEmbassy, setNewEmbassy] = useState({
    code: '',
    name: '',
    country: ''
  });

  // Auto-generate embassy name when country changes
  useEffect(() => {
    if (newEmbassy.country && !newEmbassy.name) {
      setNewEmbassy(prev => ({ ...prev, name: `${newEmbassy.country} Embassy` }));
    }
  }, [newEmbassy.country]);

  // New user assignment form
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserEmbassy, setNewUserEmbassy] = useState('');
  const [newUserRole, setNewUserRole] = useState<'user' | 'admin' | 'super-admin'>('admin');
  const [createNew, setCreateNew] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const embassiesResult = await getAllEmbassies();
    const usersResult = await getAllUserAssignments();
    
    if (embassiesResult.success && embassiesResult.embassies) {
      setEmbassies(embassiesResult.embassies);
    }
    
    if (usersResult.success && usersResult.users) {
      setUsers(usersResult.users);
    }
    
    setLoading(false);
  };

  const handleCreateEmbassy = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!newEmbassy.code || !newEmbassy.name || !newEmbassy.country) {
      setError('All fields are required');
      return;
    }

    setLoading(true);
    const result = await createEmbassy({
      code: newEmbassy.code.toLowerCase(),
      name: newEmbassy.name,
      country: newEmbassy.country,
      active: true
    });

    if (result.success) {
      setSuccess(`✓ Embassy "${newEmbassy.country}" created successfully!`);
      setNewEmbassy({ code: '', name: '', country: '' });
      await loadData();
      setTimeout(() => setSuccess(''), 5000);
    } else {
      setError(result.error || 'Failed to create embassy');
    }
    setLoading(false);
  };

  const handleAssignUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!newUserEmail || !newUserEmbassy) {
      setError('Email and embassy are required');
      return;
    }

    setLoading(true);

    try {
      let userId = '';

      if (createNew) {
        // Create new user using Cloud Function
        if (!newUserPassword || newUserPassword.length < 6) {
          setError('Password must be at least 6 characters');
          setLoading(false);
          return;
        }

        try {
          // Call the cloud function to create user
          const createUserAccount = httpsCallable(functions, 'createUserAccount');
          const result = await createUserAccount({
            email: newUserEmail,
            password: newUserPassword,
            embassyCode: newUserEmbassy,
            role: newUserRole,
            assignedBy: user.uid
          });

          const data = result.data as { success: boolean; userId: string; message: string };

          if (data.success) {
            setSuccess(`✓ ${data.message}`);
            setNewUserEmail('');
            setNewUserPassword('');
            setNewUserEmbassy('');
            setNewUserRole('admin');
            await loadData(); // Refresh the user list
            setTimeout(() => setSuccess(''), 5000);
          } else {
            setError('Failed to create user');
          }
        } catch (createError: any) {
          const errorMessage = createError.message || 'Failed to create user';
          if (errorMessage.includes('Email already in use')) {
            setError('Email already in use. Try "Assign Existing User" instead.');
          } else {
            setError(errorMessage);
          }
        }
        
        setLoading(false);
        return;
      } else {
        // Search for existing user by email in users collection
        const usersRef = collection(db, 'users');
        const q = query(usersRef, where('email', '==', newUserEmail));
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
          setError(`User with email "${newUserEmail}" not found. Make sure they have logged in at least once, or create a new user instead.`);
          setLoading(false);
          return;
        }

        userId = querySnapshot.docs[0].data().uid;
        
        // Assign existing user to embassy
        const result = await assignUserToEmbassy(
          userId,
          newUserEmail,
          newUserEmbassy,
          newUserRole,
          user.uid
        );

        if (result.success) {
          setSuccess(`✓ User "${newUserEmail}" assigned to ${embassies.find(e => e.code === newUserEmbassy)?.country} successfully!`);
          setNewUserEmail('');
          setNewUserPassword('');
          setNewUserEmbassy('');
          setNewUserRole('admin');
          await loadData();
          setTimeout(() => setSuccess(''), 5000);
        } else {
          setError(result.error || 'Failed to assign user');
        }
      }
    } catch (err: any) {
      setError(err.message || 'Failed to assign user');
    }

    setLoading(false);
  };

  const handleRemoveUser = async (userId: string) => {
    if (!confirm('Are you sure you want to remove this user assignment?')) return;

    const result = await removeUserAssignment(userId);
    if (result.success) {
      setSuccess('User removed successfully!');
      loadData();
      setTimeout(() => setSuccess(''), 3000);
    } else {
      setError(result.error || 'Failed to remove user');
    }
  };

  if (userRole !== 'super-admin') {
    return (
      <div className="app">
        <div className="container">
          <div className="error-message">
            Access Denied: Only super admins can manage embassies and users.
          </div>
          <button onClick={onBack} className="btn btn-secondary">Back</button>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <div className="embassy-management">
        <div className="embassy-management-header">
          <button onClick={onBack} className="back-button">← Back</button>
          <h1>Embassy Management</h1>
        </div>

        {error && <div className="management-error-message">{error}</div>}
        {success && <div className="management-success-message">{success}</div>}

        <div className="tabs">
          <button 
            className={`tab ${activeTab === 'embassies' ? 'active' : ''}`}
            onClick={() => setActiveTab('embassies')}
          >
            Embassies ({embassies.length})
          </button>
          <button 
            className={`tab ${activeTab === 'users' ? 'active' : ''}`}
            onClick={() => setActiveTab('users')}
          >
            Users ({users.length})
          </button>
        </div>

        {activeTab === 'embassies' && (
          <div className="tab-content">
            <div className="management-section">
              <h2>Create New Embassy</h2>
              <form onSubmit={handleCreateEmbassy} className="management-form">
                <div className="form-row">
                  <div className="form-group">
                    <label>Country *</label>
                    <select
                      value={newEmbassy.country}
                      onChange={(e) => {
                        const country = e.target.value;
                        const code = country ? country.toLowerCase().replace(/\s+/g, '-') : '';
                        setNewEmbassy({ ...newEmbassy, country, code });
                      }}
                      required
                    >
                      <option value="">Select Country</option>
                      {COUNTRIES.map((country) => (
                        <option key={country} value={country}>
                          {country}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Embassy Code * <span className="field-hint">(auto-generated)</span></label>
                    <input
                      type="text"
                      value={newEmbassy.code}
                      onChange={(e) => setNewEmbassy({ ...newEmbassy, code: e.target.value })}
                      placeholder="e.g., drc, kenya"
                      required
                      readOnly
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label>Full Embassy Name * <span className="field-hint">(auto-generated)</span></label>
                  <input
                    type="text"
                    value={newEmbassy.name}
                    onChange={(e) => setNewEmbassy({ ...newEmbassy, name: e.target.value })}
                    placeholder="Embassy name"
                    required
                  />
                  <small style={{ color: '#666', marginTop: '4px', display: 'block' }}>
                    Default: "{newEmbassy.country} Embassy" (you can edit)
                  </small>
                </div>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? '⏳ Creating...' : 'Create Embassy'}
                </button>
              </form>
            </div>

            <div className="management-section">
              <h2>Existing Embassies</h2>
              {loading ? (
                <p>Loading...</p>
              ) : (
                <div className="embassies-list">
                  {embassies.map((embassy) => (
                    <div key={embassy.id} className="embassy-item">
                      <div className="embassy-item-info">
                        <h3>{embassy.country}</h3>
                        <p>{embassy.name}</p>
                        <span className="embassy-code">Code: {embassy.code}</span>
                      </div>
                      <div className="embassy-item-status">
                        <span className={`status-badge ${embassy.active ? 'active' : 'inactive'}`}>
                          {embassy.active ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'users' && (
          <div className="tab-content">
            <div className="management-section">
              <h2>User Management</h2>
              
              <div className="user-action-toggle">
                <button
                  type="button"
                  className={`toggle-option ${createNew ? 'active' : ''}`}
                  onClick={() => setCreateNew(true)}
                >
                  Create New User
                </button>
                <button
                  type="button"
                  className={`toggle-option ${!createNew ? 'active' : ''}`}
                  onClick={() => setCreateNew(false)}
                >
                  Assign Existing User
                </button>
              </div>

              <form onSubmit={handleAssignUser} className="management-form">
                <div className="form-row">
                  <div className="form-group">
                    <label>Email *</label>
                    <input
                      type="email"
                      value={newUserEmail}
                      onChange={(e) => setNewUserEmail(e.target.value)}
                      placeholder="user@example.com"
                      required
                    />
                  </div>
                  {createNew && (
                    <div className="form-group">
                      <label>Password * <span className="field-hint">(min 6 characters)</span></label>
                      <input
                        type="password"
                        value={newUserPassword}
                        onChange={(e) => setNewUserPassword(e.target.value)}
                        placeholder="Password for new user"
                        required={createNew}
                        minLength={6}
                      />
                    </div>
                  )}
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Embassy *</label>
                    <select
                      value={newUserEmbassy}
                      onChange={(e) => setNewUserEmbassy(e.target.value)}
                      required
                    >
                      <option value="">Select Embassy</option>
                      {embassies.map((embassy) => (
                        <option key={embassy.code} value={embassy.code}>
                          {embassy.country} - {embassy.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Role *</label>
                    <select
                      value={newUserRole}
                      onChange={(e) => setNewUserRole(e.target.value as 'user' | 'admin' | 'super-admin')}
                      required
                    >
                      <option value="user">User</option>
                      <option value="admin">Admin</option>
                      <option value="super-admin">Super Admin</option>
                    </select>
                  </div>
                </div>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? 'Assigning...' : 'Assign User'}
                </button>
              </form>
            </div>

            <div className="management-section">
              <h2>User Assignments</h2>
              {loading ? (
                <p>Loading...</p>
              ) : (
                <div className="users-list">
                  {users.map((userProfile) => (
                    <div key={userProfile.uid} className="user-item">
                      <div className="user-item-info">
                        <h3>{userProfile.email}</h3>
                        <p>Embassy: {userProfile.embassyCode}</p>
                        <span className={`role-badge ${userProfile.role}`}>
                          {userProfile.role === 'super-admin' ? 'Super Admin' : userProfile.role === 'admin' ? 'Admin' : 'User'}
                        </span>
                      </div>
                      <button 
                        onClick={() => handleRemoveUser(userProfile.uid)}
                        className="btn btn-danger"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default EmbassyManagement;
