const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const Transaction = require('../models/Transaction');
const { parsePaginationQuery, getDateRange } = require('../utils/helpers');

// Get all transactions
router.get('/', verifyToken, async (req, res) => {
  try {
    const { page, limit, skip } = parsePaginationQuery(req);
    const { type, status, startDate, endDate } = req.query;

    const query = { userId: req.userId };
    if (type) query.type = type;
    if (status) query.status = status;

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const total = await Transaction.countDocuments(query);
    const transactions = await Transaction.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('botId', 'botName')
      .lean();

    res.json({
      success: true,
      data: transactions,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get transaction details
router.get('/:transactionId', verifyToken, async (req, res) => {
  try {
    const transaction = await Transaction.findOne({
      _id: req.params.transactionId,
      userId: req.userId
    }).populate('botId');

    if (!transaction) {
      return res.status(404).json({ success: false, error: 'Transaction not found' });
    }

    res.json({
      success: true,
      data: transaction
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get transaction summary
router.get('/summary/stats', verifyToken, async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const { startDate, endDate } = getDateRange(days);

    const transactions = await Transaction.find({
      userId: req.userId,
      createdAt: { $gte: startDate, $lte: endDate }
    });

    const summary = {
      total: transactions.length,
      totalAmount: transactions.reduce((sum, t) => sum + (t.amount || 0), 0),
      byType: {},
      byStatus: {},
      daily: {}
    };

    transactions.forEach(t => {
      // By type
      summary.byType[t.type] = (summary.byType[t.type] || 0) + 1;

      // By status
      summary.byStatus[t.status] = (summary.byStatus[t.status] || 0) + 1;

      // Daily
      const date = t.createdAt.toISOString().split('T')[0];
      if (!summary.daily[date]) {
        summary.daily[date] = { count: 0, amount: 0 };
      }
      summary.daily[date].count++;
      summary.daily[date].amount += t.amount || 0;
    });

    res.json({
      success: true,
      data: summary,
      period: { startDate, endDate, days: parseInt(days) }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;