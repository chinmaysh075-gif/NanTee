import React, { useContext, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { CartContext } from '../context/CartContext';
import { cleanPhone } from '../utils/nantee';

function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useContext(AuthContext);
  const { showToast } = useContext(CartContext);
  const [form, setForm] = useState({ full_name: '', email: '', mobile: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const cleanedMobile = form.mobile.trim() ? cleanPhone(form.mobile) : '';
    if (form.mobile.trim() && !cleanedMobile) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await register({
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        mobile: cleanedMobile || '',
        password: form.password,
      });
      showToast(`Account created! Welcome, ${user.full_name}.`);
      navigate('/account');
    } catch (err) {
      setError(err?.response?.data?.msg || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section>
      <div className="auth-card">
        <div className="eyebrow">Join NanTee</div>
        <h2>Create Account</h2>
        {error && <div className="alert error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <label className="field">
            Full Name
            <input
              name="full_name"
              type="text"
              value={form.full_name}
              onChange={handleChange}
              required
            />
          </label>
          <label className="field">
            Email
            <input
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              required
            />
          </label>
          <label className="field">
            Mobile Number (WhatsApp)
            <input
              name="mobile"
              type="tel"
              placeholder="10-digit mobile number"
              value={form.mobile}
              onChange={handleChange}
            />
          </label>
          <label className="field">
            Password
            <input
              name="password"
              type="password"
              minLength={6}
              value={form.password}
              onChange={handleChange}
              required
            />
          </label>
          <button type="submit" className="btn" style={{ width: '100%' }} disabled={submitting}>
            {submitting ? 'Creating account…' : 'Register'}
          </button>
        </form>
        <p className="hint" style={{ marginTop: '14px' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ textDecoration: 'underline', color: 'var(--ink)' }}>
            Sign in here
          </Link>
        </p>
      </div>
    </section>
  );
}

export default RegisterPage;
