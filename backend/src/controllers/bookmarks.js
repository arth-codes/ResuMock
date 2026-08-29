const { z } = require('zod');
const Bookmark = require('../models/bookmark');
const Question = require('../models/question');

const createBookmarkSchema = z.object({
  questionId: z.string().min(1, 'questionId is required'),
  note: z.string().optional(),
});

exports.createBookmark = async (req, res, next) => {
  try {
    const parsed = createBookmarkSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ code: 'validation_error', message: parsed.error.errors[0].message });
    }
    const { questionId, note } = parsed.data;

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

exports.getBookmarks = async (req, res, next) => {
  try {
    const bookmarks = await Bookmark.find({ userId: req.user.id }).populate('questionId');
    return res.json(bookmarks);
  } catch (err) {
    next(err);
  }
};

exports.deleteBookmark = async (req, res, next) => {
  try {
    await req.resource.deleteOne();
    return res.json({ message: 'Bookmark deleted' });
  } catch (err) {
    next(err);
  }
};
