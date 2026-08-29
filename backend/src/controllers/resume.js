const crypto = require('crypto');
const pdfParseModule = require('pdf-parse');
const mammoth = require('mammoth');
const Resume = require('../models/resume');
const { uploadResumeBuffer, deleteResumeFile } = require('../services/cloudinary.service');
const { parseResumeText } = require('../services/gemini.service');

const { z } = require('zod');

// Detect file type using magic bytes to prevent renamed malicious uploads
const detectFileType = (buffer) => {
  if (!buffer || buffer.length < 4) return null;
  // %PDF (0x25, 0x50, 0x44, 0x46)
  if (buffer[0] === 0x25 && buffer[1] === 0x50 && buffer[2] === 0x44 && buffer[3] === 0x46) return 'pdf';
  // PK\x03\x04 (0x50, 0x4B, 0x03, 0x04) - Zip container for DOCX
  if (buffer[0] === 0x50 && buffer[1] === 0x4B && buffer[2] === 0x03 && buffer[3] === 0x04) return 'docx';
  return null;
};

// Extract plain text from PDF or DOCX buffer
const extractText = async (buffer, fileType) => {
  if (fileType === 'pdf') {
    if (typeof pdfParseModule === 'function') {
      const data = await pdfParseModule(buffer);
      return data.text;
    } else if (pdfParseModule.PDFParse) {
      const parser = new pdfParseModule.PDFParse({ data: buffer });
      const res = await parser.getText();
      return res.text || '';
    }
  }
  if (fileType === 'docx') {
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  }
  throw new Error('Unsupported file format');
};


exports.uploadResume = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ code: 'validation_error', message: 'Please upload a resume file' });
    }

    // # Validate magic bytes signature to ensure actual file type matches PDF/DOCX
    const fileType = detectFileType(req.file.buffer);
    if (!fileType) {
      return res.status(400).json({ code: 'invalid_file_type', message: 'Only valid PDF and DOCX files are allowed' });
    }

    // # Generate UUID for storage filename to prevent filename collisions and path traversal
    const resumeId = crypto.randomUUID();

    // # Overlap the network-bound Cloudinary upload with the local text extraction
    // # so storage and extraction run at the same time instead of serially.
    const uploadPromise = uploadResumeBuffer(req.file.buffer, req.user.id, resumeId, fileType);
    const rawText = await extractText(req.file.buffer, fileType);
    const parsedData = await parseWithRetry(rawText);

    const [uploadResult] = await Promise.all([uploadPromise]);

    const resume = await Resume.create({
      userId: req.user.id,
      fileName: req.file.originalname, // Original filename kept for display only
      cloudinaryUrl: uploadResult.url,
      cloudinaryPublicId: uploadResult.publicId,
      parsedData,
    });

    return res.status(201).json({ resume });
  } catch (err) {
    next(err);
  }
};

// # Retry the AI parse once on transient failures and degrade gracefully to a
// # text-only fallback so a single model hiccup never forces a re-upload.
async function parseWithRetry(rawText) {
  try {
    return await parseResumeText(rawText);
  } catch (firstErr) {
    try {
      return await parseResumeText(rawText);
    } catch {
      return {
        projects: [],
        skills: [],
        experience: [],
        rawText: (rawText || '').substring(0, 10000),
      };
    }
  }
}

exports.listResumes = async (req, res, next) => {
  try {
    const resumes = await Resume.find({ userId: req.user.id }).sort({ uploadedAt: -1 });
    return res.json({ resumes });
  } catch (err) {
    next(err);
  }
};

exports.getResume = async (req, res) => {
  // req.resource is pre-loaded and ownership-verified by requireOwnership middleware
  return res.json({ resume: req.resource });
};

const updateResumeSchema = z.object({
  parsedData: z.object({}).passthrough(),
});

exports.updateResume = async (req, res, next) => {
  try {
    const parsed = updateResumeSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ code: 'validation_error', message: parsed.error.errors[0].message });
    }

    req.resource.parsedData = parsed.data.parsedData;
    await req.resource.save();

    return res.json({ resume: req.resource });
  } catch (err) {
    next(err);
  }
};

exports.deleteResume = async (req, res, next) => {
  try {
    // # Delete the Cloudinary file before removing the DB row so a failed CDN
    // # delete can be retried without an orphaned record
    if (req.resource.cloudinaryPublicId) {
      await deleteResumeFile(req.resource.cloudinaryPublicId);
    }

    await Resume.findByIdAndDelete(req.params.id);

    return res.json({ message: 'Resume deleted successfully' });
  } catch (err) {
    next(err);
  }
};
