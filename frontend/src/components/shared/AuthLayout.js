import React from 'react';
import { Outlet, Link } from 'react-router-dom';
import './AuthLayout.css';

export default function AuthLayout() {
  return (
    <div className="auth-layout">
      {/* Animated background */}
      <div className="auth-bg">
        <div className="auth-grid" />
        <div className="auth-glow" />
      </div>

      <div className="auth-container">
        {/* Logo */}
        <Link to="/login" className="auth-logo">
          <div className="auth-logo-icon">
            <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
              <path d="M14 2L24 7V14C24 19.5 19.5 24.5 14 26C8.5 24.5 4 19.5 4 14V7L14 2Z"
                fill="rgba(59,130,246,0.2)" stroke="#3b82f6" strokeWidth="1.5"/>
              <path d="M9 14L12.5 17.5L19 11" stroke="#3b82f6" strokeWidth="2"
                strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <div>
            <span className="auth-logo-name">TruthGuard</span>
            <span className="auth-logo-ai"> AI</span>
          </div>
        </Link>

        {/* Page content */}
        <div className="auth-card">
          <Outlet />
        </div>

        <p className="auth-footer">
          AI Hallucination Detection & Verification System
        </p>
      </div>
    </div>
  );
}
