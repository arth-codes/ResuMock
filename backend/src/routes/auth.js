const express = require('express');
const router = express.Router();
const { signup, login, logout } = require('../controllers/auth');
const requireAuth = require('../middleware/requireAuth');

router.post('/signup', signup);
router.post('/login', login);
router.post('/logout', logout);

// Verification route to test requireAuth middleware
router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;
