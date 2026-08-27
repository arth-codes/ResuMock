const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const { signup, login, logout, updateAccount, changePassword, deleteAccount, forgotPassword, resetPassword } = require('../controllers/auth');
const requireAuth = require('../middleware/requireAuth');
const User = require('../models/user');

// # Rate limit sensitive auth and account routes to protect against brute-force and credential stuffing
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // 20 requests per IP per window
  message: { code: 'rate_limit_exceeded', message: 'Too many requests. Please try again later.' },
});

router.post('/signup', authLimiter, signup);
router.post('/login', authLimiter, login);
router.post('/logout', logout);
router.post('/forgot-password', authLimiter, forgotPassword);
router.post('/reset-password', authLimiter, resetPassword);

// Verification route to test requireAuth middleware
router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ code: 'not_found', message: 'User not found' });
    }
    return res.json({
      user: { id: user._id, email: user.email, name: user.name, role: user.role, bio: user.bio }
    });
  } catch (err) {
    next(err);
  }
});

// Account management
router.patch('/account', requireAuth, authLimiter, updateAccount);
router.patch('/password', requireAuth, authLimiter, changePassword);
router.delete('/account', requireAuth, authLimiter, deleteAccount);

module.exports = router;


