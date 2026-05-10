const crypto = require('crypto');

// Generate JWT Token
function generateToken(userId, expiresIn = '7d') {
  const jwt = require('jsonwebtoken');
  return jwt.sign(
    { userId },
    process.env.JWT_SECRET,
    { expiresIn }
  );
}

// Generate Referral Code
function generateReferralCode(userId) {
  const code = `REF_${userId.toString().slice(-4)}_${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  return code;
}

// Generate Bot Token (Simulated)
function generateBotToken() {
  return `bot_${Date.now()}_${crypto.randomBytes(8).toString('hex')}`;
}

// Hash Password
function hashPassword(password) {
  const bcrypt = require('bcryptjs');
  const salt = bcrypt.genSaltSync(10);
  return bcrypt.hashSync(password, salt);
}

// Compare Password
function comparePassword(password, hash) {
  const bcrypt = require('bcryptjs');
  return bcrypt.compareSync(password, hash);
}

// Format Currency
function formatCurrency(amount, currency = 'USD') {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency
  }).format(amount);
}

// Calculate Commission
function calculateCommission(amount, percentage) {
  return (amount * percentage) / 100;
}

// Validate Email
function isValidEmail(email) {
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(email);
}

// Truncate String
function truncateString(str, length = 100) {
  return str.length > length ? str.substring(0, length) + '...' : str;
}

// Get Date Range
function getDateRange(days = 30) {
  const endDate = new Date();
  const startDate = new Date(endDate.getTime() - days * 24 * 60 * 60 * 1000);
  return { startDate, endDate };
}

// Parse Pagination Query
function parsePaginationQuery(req) {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

module.exports = {
  generateToken,
  generateReferralCode,
  generateBotToken,
  hashPassword,
  comparePassword,
  formatCurrency,
  calculateCommission,
  isValidEmail,
  truncateString,
  getDateRange,
  parsePaginationQuery
};