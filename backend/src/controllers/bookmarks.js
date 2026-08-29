const { z } = require('zod');
const Bookmark = require('../models/bookmark');
const Question = require('../models/question');

const createBookmarkSchema = z.object({
  questionId: z.string().min(1, 'questionId is required'),
  note: z.string().optional(),
});

/** POST /api/bookmarks — create a new bookmark */
exports.createBookmark = async (req, res, next) => {
  try {
    const parsed = createBookmarkSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ code: 'validation_error', message: parsed.error.errors[0].message });
    }
    const { questionId, note } = parsed.data;

    // # Verify the question exists before creating a bookmark that could dangle
    const question = await Question.findById(questionId);
    if (!question) {
      return res.status(404).json({ code: 'not_found', message: 'Question not found' });
    }

    let bookmark = await Bookmark.findOne({ userId: req.user.id, questionId });
    if (bookmark) {
      if (note !== undefined) {
        bookmark.note = note;
        await bookmark.save();
      }
      return res.status(200).json(bookmark);
    }

    bookmark = await Bookmark.create({
      userId: req.user.id,
      questionId,
      note,
    });

    return res.status(201).json(bookmark);
  } catch (err) {
    next(err);
  }
};

/** GET /api/bookmarks — retrieve all bookmarks for the user */
exports.getBookmarks = async (req, res, next) => {
  try {
    const bookmarks = await Bookmark.find({ userId: req.user.id }).populate('questionId');
    return res.json(bookmarks);
  } catch (err) {
    next(err);
  }
};

/** DELETE /api/bookmarks/:id — delete a bookmark */
exports.deleteBookmark = async (req, res, next) => {
  try {
    // req.resource is pre-loaded and ownership-checked by requireOwnership(Bookmark, 'id')
    await req.resource.deleteOne();
    return res.json({ message: 'Bookmark deleted' });
  } catch (err) {
    next(err);
  }
};
