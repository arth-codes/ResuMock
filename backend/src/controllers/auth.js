const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const User = require('../models/user');

const signupSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  name: z.string().optional(),
});

const loginSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(1, 'Password is required'),
});

// Helper to issue JWT cookie with strict security flags
const setAuthCookie = (res, userId) => {
  const token = jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.cookie('token', token, {
    httpOnly: true, // Prevents client-side JS access to token (mitigates XSS)
    secure: process.env.NODE_ENV === 'production', // Ensures HTTPS transmission in production
    sameSite: 'strict', // Prevents cross-site request forgery (CSRF)
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
};

exports.signup = async (req, res, next) => {
  try {
    const parsed = signupSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ code: 'validation_error', message: parsed.error.errors[0].message });
    }

    const { email, password, name } = parsed.data;
    const normalizedEmail = email.toLowerCase();

    // Check email uniqueness prior to hashing password
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({ code: 'email_exists', message: 'Email is already registered' });
    }

    // Hash password with salt cost factor 10
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ email: normalizedEmail, passwordHash, name });

    setAuthCookie(res, user._id);

    // # Return basic user details only — password hash is strictly excluded
    return res.status(201).json({
      user: { id: user._id, email: user.email, name: user.name },
    });
  } catch (err) {
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ code: 'validation_error', message: parsed.error.errors[0].message });
    }

    const { email, password } = parsed.data;
    const user = await User.findOne({ email: email.toLowerCase() });

    // Compare password hash if user exists
    const isValidPassword = user ? await bcrypt.compare(password, user.passwordHash) : false;

    // # Return identical generic message for both missing user and bad password to prevent email enumeration attacks
    if (!user || !isValidPassword) {
      return res.status(401).json({ code: 'invalid_credentials', message: 'Invalid email or password' });
    }

    setAuthCookie(res, user._id);

    return res.json({
      user: { id: user._id, email: user.email, name: user.name },
    });
  } catch (err) {
    next(err);
  }
};

exports.logout = (req, res) => {
  // Clear the httpOnly cookie with exact same options as when set
  res.clearCookie('token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
  });
  return res.json({ message: 'Logged out successfully' });
};
