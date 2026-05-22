const express = require('express');
const router = express.Router();
const db = require('../db');

// GET all soft-deleted records for audit purposes
router.get('/audit/deleted', async (req, res) => {
  try {
    const users = await db.query('SELECT * FROM users WHERE deleted_at IS NOT NULL');
    const accounts = await db.query('SELECT * FROM accounts WHERE deleted_at IS NOT NULL');
    const transactions = await db.query('SELECT * FROM transactions WHERE deleted_at IS NOT NULL');
    
    res.json({
      deletedUsers: users.rows,
      deletedAccounts: accounts.rows,
      deletedTransactions: transactions.rows
    });
  } catch (err) {
    res.status(500).json({ error: 'Audit retrieval failed' });
  }
});

module.exports = router;
