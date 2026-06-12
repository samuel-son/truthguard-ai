/**
 * Authentication Routes
 * Handles user registration profile creation via Firebase Auth
 */

const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const { registerValidator } = require('../middleware/validation');
const { createUser, getUserById } = require('../services/dbService');
const { auth } = require('../config/firebase');

/**
 * POST /api/auth/register
 * Creates user profile in Firestore after Firebase Auth registration
 */
router.post('/register', registerValidator, async (req, res) => {
  const { fullName, email, uid } = req.body;

  try {
    // uid is passed from frontend after successful Firebase Auth createUser
    if (!uid) {
      return res.status(400).json({ error: 'User ID required' });
    }

    // Check if user profile already exists
    const existing = await getUserById(uid);
    if (existing) {
      return res.status(200).json({ message: 'Profile already exists', user: existing });
    }

    // Create Firestore profile
    await createUser(uid, { fullName, email });

    res.status(201).json({
      message: 'Profile created successfully',
      user: { uid, fullName, email }
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: 'Failed to create user profile' });
  }
});

/**
 * GET /api/auth/me
 * Get current user's profile
 */
router.get('/me', verifyToken, async (req, res) => {
  try {
    const user = await getUserById(req.user.uid);
    if (!user) {
      return res.status(404).json({ error: 'User profile not found' });
    }
    res.json({ user });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

/**
 * POST /api/auth/verify-token
 * Verify a Firebase ID token is valid
 */
router.post('/verify-token', verifyToken, (req, res) => {
  res.json({ valid: true, user: req.user });
});

/**
 * POST /api/auth/set-admin
 * Set admin custom claim (restricted — only for development/setup)
 */
router.post('/set-admin', verifyToken, async (req, res) => {
  const { targetUid } = req.body;

  // Only allow in development
  if (process.env.NODE_ENV !== 'development') {
    return res.status(403).json({ error: 'Not available in production' });
  }

  try {
    await auth.setCustomUserClaims(targetUid || req.user.uid, { admin: true });
    res.json({ message: 'Admin claim set. Re-login to apply.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
