const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const { parsePaginationQuery } = require('../utils/helpers');

// Get credits balance
router.get('/balance', verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    res.json({
      success: true,
      data: {
        credits: user.credits,
        usedCredits: user.usedCredits,
        hasUsedFreeTrial: user.hasUsedFreeTrial,
        walletBalance: user.walletBalance,
        totalSpent: user.usedCredits
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get credits history
router.get('/history', verifyToken, async (req, res) => {
  try {
    const { page, limit, skip } = parsePaginationQuery(req);
    const { type, status } = req.query;

    const query = { userId: req.userId };
    if (type) query.type = type;
    if (status) query.status = status;

    const total = await Transaction.countDocuments(query);
    const transactions = await Transaction.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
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

// Add credits (purchase)
router.post('/add', verifyToken, async (req, res) => {
  try {
    const { amount, paymentMethod = 'stripe' } = req.body;

    if (!amount || amount < 1) {
      return res.status(400).json({ success: false, error: 'Invalid amount' });
    }

    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    // In production, integrate with Stripe/PayPal
    const creditAmount = amount * 10; // 1 USD = 10 credits

    user.credits += creditAmount;
    await user.save();

    // Record transaction
    const transaction = new Transaction({
      userId: req.userId,
      type: 'credit_purchase',
      amount: creditAmount,
      paymentMethod,
      status: 'completed',
      description: `Purchased ${creditAmount} credits`,
      balanceBefore: user.credits - creditAmount,
      balanceAfter: user.credits
    });
    await transaction.save();

    res.json({
      success: true,
      message: 'Credits added successfully',
      data: {
        credits: user.credits,
        transaction
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Refund credits
router.post('/refund', verifyToken, async (req, res) => {
  try {
    const { transactionId, amount, reason } = req.body;

    if (!amount || amount < 1) {
      return res.status(400).json({ success: false, error: 'Invalid amount' });
    }

    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    user.credits += amount;
    user.usedCredits = Math.max(0, user.usedCredits - amount);
    await user.save();

    // Record refund transaction
    const refund = new Transaction({
      userId: req.userId,
      type: 'credit_refund',
      amount,
      status: 'completed',
      description: `Refund: ${reason || 'No reason provided'}`,
      balanceBefore: user.credits - amount,
      balanceAfter: user.credits
    });
    await refund.save();

    res.json({
      success: true,
      message: 'Refund processed successfully',
      data: {
        credits: user.credits,
        refund
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;