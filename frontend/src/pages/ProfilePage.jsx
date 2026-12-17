import { useState } from 'react';
import { FiLogOut, FiSave, FiShield } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api, { getErrorMessage } from '../services/api';

export default function ProfilePage() {
  const { user, updateUserState, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [profile, setProfile] = useState({
    name: user?.name || '',
    email: user?.email || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPassword, setSavingPassword] = useState(false);

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const { data } = await api.put('/users/profile', profile);
      updateUserState(data.user);
      showToast('Profile updated successfully!', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to update profile.'), 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (passwords.newPassword.length < 8) {
      return showToast('New password must be at least 8 characters.', 'warning');
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      return showToast('New passwords do not match.', 'warning');
    }

    setSavingPassword(true);
    try {
      await api.put('/users/change-password', {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      showToast('Password changed successfully!', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to change password.'), 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h3 className="fw-bold mb-1">Profile &amp; Security</h3>
          <p className="text-muted mb-0">Manage your account details and password.</p>
        </div>
        <button
          type="button"
          className="btn btn-outline-danger d-inline-flex align-items-center gap-2"
          onClick={handleLogout}
        >
          <FiLogOut /> Logout
        </button>
      </div>

      <div className="row g-4">
        <div className="col-lg-6">
          <div className="ss-card p-4 h-100">
            <h5 className="fw-bold mb-3">Account Information</h5>
            <form onSubmit={handleProfileUpdate}>
              <div className="mb-3">
                <label htmlFor="prof-name" className="form-label small fw-semibold">
                  Full Name
                </label>
                <input
                  id="prof-name"
                  type="text"
                  className="form-control"
                  value={profile.name}
                  onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                  required
                />
              </div>
              <div className="mb-4">
                <label htmlFor="prof-email" className="form-label small fw-semibold">
                  Email Address
                </label>
                <input
                  id="prof-email"
                  type="email"
                  className="form-control"
                  value={profile.email}
                  onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                  required
                />
              </div>
              <button
                type="submit"
                className="btn btn-indigo d-inline-flex align-items-center gap-2"
                disabled={savingProfile}
              >
                <FiSave /> {savingProfile ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="ss-card p-4 h-100">
            <h5 className="fw-bold mb-3 d-flex align-items-center gap-2">
              <FiShield className="text-indigo" /> Change Password
            </h5>
            <form onSubmit={handlePasswordChange}>
              <div className="mb-3">
                <label htmlFor="cur-pass" className="form-label small fw-semibold">
                  Current Password
                </label>
                <input
                  id="cur-pass"
                  type="password"
                  className="form-control"
                  value={passwords.currentPassword}
                  onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
                  required
                />
              </div>
              <div className="mb-3">
                <label htmlFor="new-pass" className="form-label small fw-semibold">
                  New Password
                </label>
                <input
                  id="new-pass"
                  type="password"
                  className="form-control"
                  value={passwords.newPassword}
                  onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
                  required
                />
              </div>
              <div className="mb-4">
                <label htmlFor="conf-pass" className="form-label small fw-semibold">
                  Confirm New Password
                </label>
                <input
                  id="conf-pass"
                  type="password"
                  className="form-control"
                  value={passwords.confirmPassword}
                  onChange={(e) => setPasswords({ ...passwords, confirmPassword: e.target.value })}
                  required
                />
              </div>
              <button type="submit" className="btn btn-outline-indigo" disabled={savingPassword}>
                {savingPassword ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
