const express = require('express');
const router = express.Router();

const Bookmark = require('../models/bookmark');
const requireAuth = require('../middleware/requireAuth');
const requireOwnership = require('../middleware/requireOwnership');
const { createBookmark, getBookmarks, deleteBookmark } = require('../controllers/bookmarks');

// Mount routes
router.post('/', requireAuth, createBookmark);
router.get('/', requireAuth, getBookmarks);
router.delete('/:id', requireAuth, requireOwnership(Bookmark, 'id'), deleteBookmark);

module.exports = router;
