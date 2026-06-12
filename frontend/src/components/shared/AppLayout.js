import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import toast from 'react-hot-toast';
import './AppLayout.css';

const NAV_ITEMS = [
  { to: '/dashboard', icon: '⬡', label: 'Dashboard' },
  { to: '/analyze', icon: '🔍', label: 'Analyze' },
  { to: '/history', icon: '📋', label: 'History' },
];

export default function AppLayout() {
  const { currentUser, userProfile, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  async function handleLogout() {
    try {
      await logout();
      navigate('/login');
      toast.success('Logged out successfully');
    } catch {
      toast.error('Logout failed');
    }
  }

  const displayName = userProfile?.fullName || currentUser?.displayName || currentUser?.email?.split('@')[0] || 'User';
  const initials = displayName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  return (
    <div className={`app-layout ${sidebarOpen ? 'sidebar-open' : 'sidebar-closed'}`}>
      {/* Sidebar */}
      <aside className="sidebar">
        {/* Logo */}
        <div className="sidebar-logo">
          <div className="logo-icon">
            <svg width="22" height="22" viewBox="0 0 28 28" fill="none">
              <path d="M14 2L24 7V14C24 19.5 19.5 24.5 14 26C8.5 24.5 4 19.5 4 14V7L14 2Z"
                fill="rgba(59,130,246,0.2)" stroke="#3b82f6" strokeWidth="1.5"/>
              <path d="M9 14L12.5 17.5L19 11" stroke="#3b82f6" strokeWidth="2"
                strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          {sidebarOpen && (
            <div className="logo-text">
              <span className="logo-name">TruthGuard</span>
              <span className="logo-ai">AI</span>
            </div>
          )}
          <button className="sidebar-toggle" onClick={() => setSidebarOpen(!sidebarOpen)}>
            {sidebarOpen ? '◀' : '▶'}
          </button>
        </div>

        {/* Navigation */}
        <nav className="sidebar-nav">
          {NAV_ITEMS.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              <span className="nav-icon">{item.icon}</span>
              {sidebarOpen && <span className="nav-label">{item.label}</span>}
            </NavLink>
          ))}

          {userProfile?.isAdmin && (
            <NavLink
              to="/admin"
              className={({ isActive }) => `nav-item admin-link ${isActive ? 'active' : ''}`}
            >
              <span className="nav-icon">⚙</span>
              {sidebarOpen && <span className="nav-label">Admin Panel</span>}
            </NavLink>
          )}
        </nav>

        {/* User section */}
        <div className="sidebar-user">
          <div className="user-avatar">{initials}</div>
          {sidebarOpen && (
            <div className="user-info">
              <span className="user-name">{displayName}</span>
              <span className="user-email">{currentUser?.email}</span>
            </div>
          )}
          <button
            className="logout-btn"
            onClick={handleLogout}
            title="Logout"
          >
            ⏻
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="main-content">
        <div className="content-wrapper">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
