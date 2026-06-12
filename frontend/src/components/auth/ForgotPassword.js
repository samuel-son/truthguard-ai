import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import toast from 'react-hot-toast';

export default function ForgotPassword() {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!email || !/\S+@\S+\.\S+/.test(email)) {
      toast.error('Please enter a valid email address');
      return;
    }
    setLoading(true);
    try {
      await resetPassword(email);
      setSent(true);
      toast.success('Reset email sent!');
    } catch (err) {
      toast.error('Failed to send reset email. Check the address and try again.');
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <div className="fade-in" style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>✉️</div>
        <h1 className="auth-title">Check your inbox</h1>
        <p className="auth-subtitle">We sent a password reset link to <strong>{email}</strong></p>
        <Link to="/login" className="btn btn-secondary" style={{ marginTop: 24, display: 'inline-flex' }}>
          Back to Login
        </Link>
      </div>
    );
  }

  return (
    <div className="fade-in">
      <h1 className="auth-title">Reset password</h1>
      <p className="auth-subtitle">Enter your email and we'll send you a reset link</p>

      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label">Email Address</label>
          <input
            className="form-input"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={e => setEmail(e.target.value)}
          />
        </div>

        <button className="btn btn-primary btn-lg w-full" type="submit" disabled={loading}>
          {loading ? <><span className="spinner" />Sending...</> : 'Send Reset Link'}
        </button>
      </form>

      <div className="auth-switch" style={{ marginTop: 20 }}>
        <Link to="/login" style={{ color: 'var(--accent)' }}>← Back to Login</Link>
      </div>
    </div>
  );
}
