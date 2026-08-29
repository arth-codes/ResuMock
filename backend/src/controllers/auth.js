const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const crypto = require('crypto');
const User = require('../models/user');
const Resume = require('../models/resume');
const InterviewSession = require('../models/interview_session');
const Question = require('../models/question');
const Answer = require('../models/answer');
const PhaseGrade = require('../models/phase_grade');
const Report = require('../models/report');
const Bookmark = require('../models/bookmark');
const { deleteResumeFile } = require('../services/cloudinary.service');
const { sendResetEmail } = require('../services/email.service');

// # Bcrypt cost factor — higher salt rounds slow brute force but are still fast for interactive logins
const BCRYPT_ROUNDS = 12;

// # Store only a SHA-256 digest of the reset token so a database leak never exposes usable reset links
const hashResetToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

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

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({ code: 'email_exists', message: 'Email is already registered' });
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const user = await User.create({ email: normalizedEmail, passwordHash, name });

    setAuthCookie(res, user._id);

    return res.status(201).json({
      user: { id: user._id, email: user.email, name: user.name, role: user.role, bio: user.bio },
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

    const isValidPassword = user ? await bcrypt.compare(password, user.passwordHash) : false;

    if (!user || !isValidPassword) {
      return res.status(401).json({ code: 'invalid_credentials', message: 'Invalid email or password' });
    }

    setAuthCookie(res, user._id);

    return res.json({
      user: { id: user._id, email: user.email, name: user.name, role: user.role, bio: user.bio },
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

const updateAccountSchema = z.object({
  name: z.string().optional(),
  email: z.string().email('Invalid email format').optional(),
  role: z.string().optional(),
  bio: z.string().optional(),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters'),
});

exports.updateAccount = async (req, res, next) => {
  try {
    const parsed = updateAccountSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ code: 'validation_error', message: parsed.error.errors[0].message });
    }

    const { name, email, role, bio } = parsed.data;
    const updates = {};
    if (name !== undefined) updates.name = name;
    if (role !== undefined) updates.role = role;
    if (bio !== undefined) updates.bio = bio;

    if (email !== undefined) {
      const normalizedEmail = email.toLowerCase();
      const existingUser = await User.findOne({ email: normalizedEmail, _id: { $ne: req.user.id } });
      if (existingUser) {
        return res.status(400).json({ code: 'email_exists', message: 'Email is already registered' });
      }
      updates.email = normalizedEmail;
    }

    const user = await User.findByIdAndUpdate(req.user.id, { $set: updates }, { new: true });
    return res.json({
      user: { id: user._id, email: user.email, name: user.name, role: user.role, bio: user.bio }
    });
  } catch (err) {
    next(err);
  }
};

exports.changePassword = async (req, res, next) => {
  try {
    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ code: 'validation_error', message: parsed.error.errors[0].message });
    }

    const { currentPassword, newPassword } = parsed.data;
    const user = await User.findById(req.user.id).select('+passwordHash');

    // Verify the current password before allowing the change
    const isValid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isValid) {
      return res.status(401).json({ code: 'wrong_password', message: 'Current password is incorrect' });
    }

    const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    await User.findByIdAndUpdate(req.user.id, {
      $set: { passwordHash },
      // # Any outstanding reset tokens become invalid once the password changes
      $unset: { resetPasswordToken: 1, resetPasswordExpires: 1 },
    });

    return res.json({ message: 'Password updated successfully' });
  } catch (err) {
    next(err);
  }
};

exports.deleteAccount = async (req, res, next) => {
  try {
    // Delete files from Cloudinary
    const resumes = await Resume.find({ userId: req.user.id });
    for (const resume of resumes) {
      if (resume.cloudinaryPublicId) {
        await deleteResumeFile(resume.cloudinaryPublicId);
      }
    }

    const sessions = await InterviewSession.find({ userId: req.user.id });
    const sessionIds = sessions.map(s => s._id);

    // Cascaded deletes across related collections
    await Promise.all([
      User.deleteOne({ _id: req.user.id }),
      Resume.deleteMany({ userId: req.user.id }),
      InterviewSession.deleteMany({ userId: req.user.id }),
      Question.deleteMany({ sessionId: { $in: sessionIds } }),
      Answer.deleteMany({ sessionId: { $in: sessionIds } }),
      PhaseGrade.deleteMany({ sessionId: { $in: sessionIds } }),
      Report.deleteMany({ sessionId: { $in: sessionIds } }),
      Bookmark.deleteMany({ userId: req.user.id }),
    ]);

    // Clear authentication cookie
    res.clearCookie('token', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
    });

    return res.json({ message: 'Account deleted successfully' });
  } catch (err) {
    next(err);
  }
};

const forgotPasswordSchema = z.object({
  email: z.string().email('Invalid email format'),
});

const resetPasswordSchema = z.object({
  token: z.string().min(1, 'Token is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

exports.forgotPassword = async (req, res, next) => {
  try {
    const parsed = forgotPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ code: 'validation_error', message: parsed.error.errors[0].message });
    }

    const { email } = parsed.data;
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.json({ message: 'If that email is registered, a password reset link has been sent.' });
    }

    const token = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = hashResetToken(token);
    user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
    await user.save();

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const resetUrl = `${frontendUrl}/reset-password?token=${token}`;

    await sendResetEmail(user.email, resetUrl);

    return res.json({ message: 'If that email is registered, a password reset link has been sent.' });
  } catch (err) {
    next(err);
  }
};

exports.resetPassword = async (req, res, next) => {
  try {
    const parsed = resetPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ code: 'validation_error', message: parsed.error.errors[0].message });
    }

    const { token, password } = parsed.data;
    // # Look up by the SHA-256 digest; token has never been stored in plaintext
    const user = await User.findOne({
      resetPasswordToken: hashResetToken(token),
      resetPasswordExpires: { $gt: new Date() },
    });

    if (!user) {
      return res.status(400).json({ code: 'invalid_token', message: 'Password reset link is invalid or has expired.' });
    }

    user.passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    return res.json({ message: 'Password has been reset successfully. You can now log in.' });
  } catch (err) {
    next(err);
  }
};
