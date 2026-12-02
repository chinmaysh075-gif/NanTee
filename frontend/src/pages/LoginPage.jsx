import React, { useContext, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { CartContext } from '../context/CartContext';

function LoginPage() {
  const navigate = useNavigate();
  const { login } = useContext(AuthContext);
  const { showToast } = useContext(CartContext);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(identifier.trim(), password);
      showToast(`Welcome back, ${user.full_name}!`);
      navigate(user.is_admin ? '/admin' : '/account');
    } catch (err) {
      setError(err?.response?.data?.msg || 'Login failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section>
      <div className="auth-card">
        <div className="eyebrow">Account Access</div>
        <h2>Sign In</h2>
        {error && <div className="alert error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <label className="field">
            Email or Mobile
            <input
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="you@example.com or 10-digit mobile"
              required
            />
          </label>
          <label className="field">
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>
          <button type="submit" className="btn" style={{ width: '100%' }} disabled={submitting}>
            {submitting ? 'Signing in…' : 'Sign In'}
          </button>
        </form>
        <p className="hint" style={{ marginTop: '14px' }}>
          New to NanTee?{' '}
          <Link to="/register" style={{ textDecoration: 'underline', color: 'var(--ink)' }}>
            Create an account
          </Link>
        </p>
      </div>
    </section>
  );
}

export default LoginPage;
