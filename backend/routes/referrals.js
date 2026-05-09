const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const User = require('../models/User');
const Referral = require('../models/Referral');
const { generateReferralCode } = require('../utils/helpers');

// Get referral info
router.get('/info', verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    const referrals = await Referral.find({ referrerId: req.userId })
      .populate('referredUserId', 'firstName lastName username email createdAt');

    const referralLink = `${process.env.FRONTEND_URL}/referral/${user.referralCode}`;

    res.json({
      success: true,
      data: {
        referralCode: user.referralCode,
        referralLink,
        referralCount: user.referralCount,
        referralEarnings: user.referralEarnings,
        referrals,
        topPerformers: await Referral.find({ referrerId: req.userId })
          .sort({ totalEarnings: -1 })
          .limit(5)
          .populate('referredUserId', 'firstName lastName')
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Register referral
router.post('/register', verifyToken, async (req, res) => {
  try {
    const { referralCode } = req.body;

    // Find referrer
    const referrer = await User.findOne({ referralCode });
    if (!referrer) {
      return res.status(404).json({ success: false, error: 'Invalid referral code' });
    }

    // Check if already referred
    const existingReferral = await Referral.findOne({ referredUserId: req.userId });
    if (existingReferral) {
      return res.status(400).json({ success: false, error: 'Already have a referrer' });
    }

    const bonusCredits = parseInt(process.env.REFERRAL_BONUS_CREDITS) || 50;

    // Update referrer
    referrer.referralCount += 1;
    referrer.referralEarnings += bonusCredits;
    referrer.credits += bonusCredits;
    await referrer.save();

    // Update referred user
    const user = await User.findById(req.userId);
    user.referrerId = referrer._id;
    user.credits += bonusCredits;
    await user.save();

    // Create referral record
    const referral = new Referral({
      referrerId: referrer._id,
      referredUserId: req.userId,
      creditReward: bonusCredits,
      status: 'active',
      isActive: true,
      activatedAt: new Date()
    });
    await referral.save();

    res.json({
      success: true,
      message: 'Referral registered successfully',
      data: {
        bonusCredits,
        referrer: { name: referrer.firstName, code: referrer.referralCode },
        referral
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get referral statistics
router.get('/stats', verifyToken, async (req, res) => {
  try {
    const referrals = await Referral.find({ referrerId: req.userId });
    const activeReferrals = referrals.filter(r => r.isActive).length;
    const totalEarnings = referrals.reduce((sum, r) => sum + r.totalEarnings, 0);

    res.json({
      success: true,
      data: {
        totalReferrals: referrals.length,
        activeReferrals,
        totalEarnings,
        averageEarningsPerReferral: referrals.length > 0 ? totalEarnings / referrals.length : 0,
        pendingReferrals: referrals.filter(r => r.status === 'pending').length
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;