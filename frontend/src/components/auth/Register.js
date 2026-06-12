import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import toast from 'react-hot-toast';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirmPassword: '' });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  function validate() {
    const errs = {};
    if (!form.fullName || form.fullName.length < 2) errs.fullName = 'Full name required (min 2 chars)';
    if (!form.email || !/\S+@\S+\.\S+/.test(form.email)) errs.email = 'Valid email required';
    if (!form.password || form.password.length < 8) errs.password = 'Password must be at least 8 characters';
    if (!/[A-Z]/.test(form.password)) errs.password = 'Password must contain an uppercase letter';
    if (!/[0-9]/.test(form.password)) errs.password = 'Password must contain a number';
    if (form.password !== form.confirmPassword) errs.confirmPassword = 'Passwords do not match';
    return errs;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setLoading(true);
    try {
      await register(form.fullName.trim(), form.email, form.password);
      toast.success('Account created! Welcome to TruthGuard AI.');
      navigate('/dashboard');
    } catch (err) {
      const msg = err.code === 'auth/email-already-in-use'
        ? 'An account with this email already exists'
        : err.message || 'Registration failed';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  const passwordStrength = () => {
    const p = form.password;
    if (!p) return null;
    let score = 0;
    if (p.length >= 8) score++;
    if (/[A-Z]/.test(p)) score++;
    if (/[0-9]/.test(p)) score++;
    if (/[^A-Za-z0-9]/.test(p)) score++;
    const labels = ['', 'Weak', 'Fair', 'Good', 'Strong'];
    const colors = ['', 'var(--hallucination)', 'var(--unverified)', 'var(--partial)', 'var(--verified)'];
    return { score, label: labels[score], color: colors[score] };
  };

  const strength = passwordStrength();

  return (
    <div className="fade-in">
      <h1 className="auth-title">Create account</h1>
      <p className="auth-subtitle">Join TruthGuard AI to start verifying facts</p>

      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label">Full Name</label>
          <input
            className={`form-input ${errors.fullName ? 'error' : ''}`}
            type="text"
            placeholder="John Doe"
            value={form.fullName}
            onChange={e => setForm({ ...form, fullName: e.target.value })}
          />
          {errors.fullName && <span className="form-error">{errors.fullName}</span>}
        </div>

        <div className="form-group">
          <label className="form-label">Email Address</label>
          <input
            className={`form-input ${errors.email ? 'error' : ''}`}
            type="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={e => setForm({ ...form, email: e.target.value })}
          />
          {errors.email && <span className="form-error">{errors.email}</span>}
        </div>

        <div className="form-group">
          <label className="form-label">Password</label>
          <input
            className={`form-input ${errors.password ? 'error' : ''}`}
            type="password"
            placeholder="Min 8 characters, 1 uppercase, 1 number"
            value={form.password}
            onChange={e => setForm({ ...form, password: e.target.value })}
          />
          {strength && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
              <div className="progress-bar" style={{ flex: 1 }}>
                <div className="progress-fill" style={{
                  width: `${(strength.score / 4) * 100}%`,
                  background: strength.color
                }} />
              </div>
              <span style={{ fontSize: 11, color: strength.color, fontWeight: 600 }}>{strength.label}</span>
            </div>
          )}
          {errors.password && <span className="form-error">{errors.password}</span>}
        </div>

        <div className="form-group">
          <label className="form-label">Confirm Password</label>
          <input
            className={`form-input ${errors.confirmPassword ? 'error' : ''}`}
            type="password"
            placeholder="Re-enter password"
            value={form.confirmPassword}
            onChange={e => setForm({ ...form, confirmPassword: e.target.value })}
          />
          {errors.confirmPassword && <span className="form-error">{errors.confirmPassword}</span>}
        </div>

        <button className="btn btn-primary btn-lg w-full" type="submit" disabled={loading}>
          {loading ? <><span className="spinner" />Creating account...</> : 'Create Account'}
        </button>
      </form>

      <div className="auth-switch" style={{ marginTop: 20 }}>
        Already have an account?{' '}
        <Link to="/login" style={{ color: 'var(--accent)', fontWeight: 600 }}>Sign in</Link>
      </div>
    </div>
  );
}
