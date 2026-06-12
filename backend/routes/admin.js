/**
 * Admin Routes
 * System-wide statistics and user management (admin only)
 */

const express = require('express');
const router = express.Router();
const { verifyAdmin } = require('../middleware/auth');
const { getAdminStats, getAllUsers } = require('../services/dbService');

router.get('/stats', verifyAdmin, async (req, res) => {
  try {
    const stats = await getAdminStats();
    res.json(stats);
  } catch (error) {
    console.error('Admin stats error:', error);
    res.status(500).json({ error: 'Failed to fetch admin stats' });
  }
});

router.get('/users', verifyAdmin, async (req, res) => {
  try {
    const users = await getAllUsers(parseInt(req.query.limit) || 50);
    res.json({ users, total: users.length });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

module.exports = router;
