/**
 * TruthGuard AI - Main App Component
 * Routing and layout structure
 */

import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import './styles/globals.css';

// Layouts
import AuthLayout from './components/shared/AuthLayout';
import AppLayout from './components/shared/AppLayout';

// Auth Pages
import Login from './components/auth/Login';
import Register from './components/auth/Register';
import ForgotPassword from './components/auth/ForgotPassword';

// App Pages
import Dashboard from './components/dashboard/Dashboard';
import Analysis from './components/analysis/Analysis';
import AnalysisResult from './components/analysis/AnalysisResult';
import History from './components/history/History';
import AdminPanel from './components/admin/AdminPanel';

// ─── Protected Route ─────────────────────────────────────────────────────────
function ProtectedRoute({ children }) {
  const { currentUser } = useAuth();
  return currentUser ? children : <Navigate to="/login" replace />;
}

// ─── Public Route (redirect if logged in) ───────────────────────────────────
function PublicRoute({ children }) {
  const { currentUser } = useAuth();
  return currentUser ? <Navigate to="/dashboard" replace /> : children;
}

// ─── App Routes ──────────────────────────────────────────────────────────────
function AppRoutes() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
        <Route path="/forgot-password" element={<PublicRoute><ForgotPassword /></PublicRoute>} />
      </Route>

      {/* Protected Routes */}
      <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/analyze" element={<Analysis />} />
        <Route path="/result/:questionId" element={<AnalysisResult />} />
        <Route path="/history" element={<History />} />
        <Route path="/admin" element={<AdminPanel />} />
      </Route>

      {/* Default */}
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <AppRoutes />
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#131d35',
              color: '#f0f4ff',
              border: '1px solid rgba(59,130,246,0.2)',
              fontSize: '14px'
            },
            success: { iconTheme: { primary: '#10b981', secondary: '#131d35' } },
            error: { iconTheme: { primary: '#ef4444', secondary: '#131d35' } }
          }}
        />
      </AuthProvider>
    </Router>
  );
}
