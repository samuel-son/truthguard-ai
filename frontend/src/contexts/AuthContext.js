/**
 * Authentication Context
 * Provides Firebase Auth state throughout the app
 */

import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
  onAuthStateChanged
} from 'firebase/auth';
import { auth } from '../config/firebase';
import api from '../services/api';

const AuthContext = createContext(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  // ─── Register ─────────────────────────────────────────────────────────────
  async function register(fullName, email, password) {
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(credential.user, { displayName: fullName });

    // Create Firestore profile via backend
    const token = await credential.user.getIdToken();
    await api.post('/auth/register',
      { fullName, email, uid: credential.user.uid },
      { headers: { Authorization: `Bearer ${token}` } }
    );

    return credential.user;
  }

  // ─── Login ────────────────────────────────────────────────────────────────
  async function login(email, password) {
    return signInWithEmailAndPassword(auth, email, password);
  }

  // ─── Logout ───────────────────────────────────────────────────────────────
  async function logout() {
    await signOut(auth);
    setUserProfile(null);
  }

  // ─── Password Reset ───────────────────────────────────────────────────────
  async function resetPassword(email) {
    return sendPasswordResetEmail(auth, email);
  }

  // ─── Get ID Token ─────────────────────────────────────────────────────────
  async function getToken() {
    if (!currentUser) return null;
    return currentUser.getIdToken();
  }

  // ─── Fetch User Profile ───────────────────────────────────────────────────
  async function fetchProfile(user) {
    try {
      const token = await user.getIdToken();
      const res = await api.get('/auth/me', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUserProfile(res.data.user);
    } catch (err) {
      console.error('Failed to fetch profile:', err);
    }
  }

  // ─── Auth State Listener ──────────────────────────────────────────────────
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        await fetchProfile(user);
      } else {
        setUserProfile(null);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const value = {
    currentUser,
    userProfile,
    loading,
    register,
    login,
    logout,
    resetPassword,
    getToken,
    fetchProfile
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}
