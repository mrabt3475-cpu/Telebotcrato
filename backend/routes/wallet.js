const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const User = require('../models/User');
const Transaction = require('../models/Transaction');

// Get wallet info
router.get('/info', verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    res.json({
      success: true,
      data: {
        walletBalance: user.walletBalance,
        credits: user.credits,
        referralEarnings: user.referralEarnings,
        totalTransactions: await Transaction.countDocuments({ userId: req.userId })
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Transfer to wallet
router.post('/transfer-to-wallet', verifyToken, async (req, res) => {
  try {
    const { amount } = req.body;

    if (!amount || amount < 1) {
      return res.status(400).json({ success: false, error: 'Invalid amount' });
    }

    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    if (user.credits < amount) {
      return res.status(400).json({ success: false, error: 'Insufficient credits' });
    }

    user.credits -= amount;
    user.walletBalance += amount;
    await user.save();

    // Record transaction
    const transaction = new Transaction({
      userId: req.userId,
      type: 'transfer_to_wallet',
      amount,
      status: 'completed',
      description: `Transferred ${amount} credits to wallet`,
      balanceBefore: user.credits + amount,
      balanceAfter: user.credits
    });
    await transaction.save();

    res.json({
      success: true,
      message: 'Transfer completed successfully',
      data: {
        credits: user.credits,
        walletBalance: user.walletBalance,
        transaction
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Withdraw from wallet
router.post('/withdraw', verifyToken, async (req, res) => {
  try {
    const { amount, bankAccount, bankCode } = req.body;

    if (!amount || amount < 10) {
      return res.status(400).json({ success: false, error: 'Minimum withdrawal is 10' });
    }

    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    if (user.walletBalance < amount) {
      return res.status(400).json({ success: false, error: 'Insufficient wallet balance' });
    }

    // Create pending transaction
    const transaction = new Transaction({
      userId: req.userId,
      type: 'withdrawal',
      amount,
      status: 'pending',
      description: `Withdrawal request - ${bankCode}`,
      balanceBefore: user.walletBalance,
      balanceAfter: user.walletBalance - amount,
      metadata: { bankAccount, bankCode }
    });
    await transaction.save();

    // Deduct from wallet
    user.walletBalance -= amount;
    await user.save();

    res.json({
      success: true,
      message: 'Withdrawal request submitted successfully',
      data: {
        walletBalance: user.walletBalance,
        transaction
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;