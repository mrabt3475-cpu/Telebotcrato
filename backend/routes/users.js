const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const User = require('../models/User');

// Get user profile
router.get('/profile', verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select('-__v');
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Update user profile
router.put('/profile', verifyToken, async (req, res) => {
  try {
    const { firstName, lastName, email, username, preferences } = req.body;

    const user = await User.findByIdAndUpdate(
      req.userId,
      {
        firstName: firstName || undefined,
        lastName: lastName || undefined,
        email: email || undefined,
        username: username || undefined,
        preferences: preferences || undefined,
        updatedAt: new Date()
      },
      { new: true, runValidators: true }
    );

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: user
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get user statistics
router.get('/stats', verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    const Transaction = require('../models/Transaction');
    const Bot = require('../models/Bot');

    const stats = {
      totalBots: await Bot.countDocuments({ userId: req.userId }),
      activeBots: await Bot.countDocuments({ userId: req.userId, isActive: true }),
      totalTransactions: await Transaction.countDocuments({ userId: req.userId }),
      totalSpent: user.usedCredits,
      credits: user.credits,
      walletBalance: user.walletBalance,
      referralCount: user.referralCount,
      referralEarnings: user.referralEarnings
    };

    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Delete account
router.delete('/account', verifyToken, async (req, res) => {
  try {
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({ success: false, error: 'Password is required' });
    }

    // Delete user and related data
    await User.findByIdAndDelete(req.userId);
    const Bot = require('../models/Bot');
    await Bot.deleteMany({ userId: req.userId });

    res.json({
      success: true,
      message: 'Account deleted successfully'
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;