const express = require('express');
const multer = require('multer');
const rateLimit = require('express-rate-limit');
const router = express.Router();

const Resume = require('../models/resume');
const requireAuth = require('../middleware/requireAuth');
const requireOwnership = require('../middleware/requireOwnership');
const {
  uploadResume,
  listResumes,
  getResume,
  updateResume,
  deleteResume,
} = require('../controllers/resume');

// Multer memory storage capped at 5MB per upload
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // Reject files larger than 5MB
});

// # Tighter rate limit specifically for file uploads to protect Gemini AI quota & Cloudinary storage
const uploadRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { code: 'rate_limit_exceeded', message: 'Too many uploads. Please try again later.' },
});

// Routes
router.post('/upload', requireAuth, uploadRateLimiter, upload.single('resume'), uploadResume);
router.get('/', requireAuth, listResumes);
router.get('/:id', requireAuth, requireOwnership(Resume), getResume);
router.patch('/:id', requireAuth, requireOwnership(Resume), updateResume);
router.delete('/:id', requireAuth, requireOwnership(Resume), deleteResume);

module.exports = router;
