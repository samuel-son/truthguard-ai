/**
 * History Routes
 * User's analysis history with search and filtering
 */

const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const { historyQueryValidator } = require('../middleware/validation');
const { getUserHistory } = require('../services/dbService');

router.get('/', verifyToken, historyQueryValidator, async (req, res) => {
  try {
    const { limit = 10, startDate, endDate } = req.query;
    const history = await getUserHistory(req.user.uid, {
      limit: parseInt(limit),
      startDate,
      endDate
    });
    res.json({ history, total: history.length });
  } catch (error) {
    console.error('History fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch history' });
  }
});

module.exports = router;
