import React, { useContext, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { AuthContext } from '../context/AuthContext';
import { CartContext } from '../context/CartContext';

function MyAccountPage() {
  const { user, loading, logout, setUser } = useContext(AuthContext);
  const { showToast } = useContext(CartContext);
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setFullName(user.full_name || '');
      setMobile(user.mobile || '');
    }
  }, [user]);

  if (loading) {
    return (
      <section>
        <p className="muted">Loading account…</p>
      </section>
    );
  }

  if (!user) {
    return (
      <section>
        <div className="auth-card">
          <div className="eyebrow">Account</div>
          <h2>Sign in required</h2>
          <p>Please sign in to view your profile and track your NanTee orders.</p>
          <Link className="btn" to="/login">
            Sign In
          </Link>
        </div>
      </section>
    );
  }

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put('/auth/me', { full_name: fullName, mobile });
      setUser(res.data);
      showToast('Profile updated.');
    } catch (err) {
      showToast(err?.response?.data?.msg || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    showToast('Signed out.');
    navigate('/');
  };

  return (
    <section>
      <div className="eyebrow">Profile</div>
      <h2>My Account</h2>
      <div className="two-col">
        <form className="card-box" onSubmit={handleSave}>
          <b>ACCOUNT DETAILS</b>
          <label className="field">
            Full name
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          </label>
          <label className="field">
            Email
            <input value={user.email} disabled />
          </label>
          <label className="field">
            Mobile
            <input value={mobile} onChange={(e) => setMobile(e.target.value)} />
          </label>
          <button type="submit" className="btn" disabled={saving}>
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </form>

        <div className="card-box">
          <b>QUICK LINKS</b>
          <p>Role: <b>{user.is_admin ? 'Administrator' : 'Customer'}</b></p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '14px' }}>
            <Link className="btn secondary" to="/my-orders">
              View My Orders
            </Link>
            {user.is_admin && (
              <Link className="btn" to="/admin">
                Open Admin Dashboard
              </Link>
            )}
            <button type="button" className="btn secondary" onClick={handleLogout}>
              Sign Out
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export default MyAccountPage;
