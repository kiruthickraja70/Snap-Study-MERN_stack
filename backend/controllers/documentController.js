import fs from 'fs/promises';
import path from 'path';
import { Document } from '../models/Document.js';
import { Summary } from '../models/Summary.js';
import { Chat } from '../models/Chat.js';
import { Quiz } from '../models/Quiz.js';
import { UPLOADS_DIR } from '../middleware/uploadMiddleware.js';
import { extractTextFromFile } from '../utils/textExtractor.js';

async function safeUnlink(filePath) {
  if (!filePath) return;
  try {
    await fs.unlink(filePath);
  } catch {
    // Ignore missing file on disk
  }
}

export async function uploadDocumentController(req, res, next) {
  const uploadedPath = req.file?.path;
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please select a PDF, DOCX, or TXT file to upload.' });
    }

    const { fileType, extractedText } = await extractTextFromFile(uploadedPath, req.file.originalname);

    const rawTitle = req.body.title?.trim();
    const defaultTitle = path.parse(req.file.originalname).name;
    const subject = req.body.subject?.trim() || 'General';

    const doc = await Document.create({
      userId: req.user._id,
      title: rawTitle || defaultTitle,
      originalFileName: req.file.originalname,
      storedFileName: req.file.filename,
      fileType,
      fileSize: req.file.size,
      subject,
      extractedText,
    });

    return res.status(201).json({
      document: {
        _id: doc._id,
        title: doc.title,
        originalFileName: doc.originalFileName,
        fileType: doc.fileType,
        fileSize: doc.fileSize,
        subject: doc.subject,
        textLength: doc.extractedText.length,
        createdAt: doc.createdAt,
      },
    });
  } catch (err) {
    await safeUnlink(uploadedPath);
    next(err);
  }
}

export async function getDocuments(req, res, next) {
  try {
    const { search = '', subject = '' } = req.query;
    const filter = { userId: req.user._id };

    if (subject && subject !== 'All') {
      filter.subject = String(subject).trim();
    }

    if (search && String(search).trim()) {
      const regex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ title: regex }, { originalFileName: regex }, { subject: regex }];
    }

    const documents = await Document.find(filter)
      .select('-extractedText')
      .sort({ createdAt: -1 })
      .lean();

    const subjects = await Document.distinct('subject', { userId: req.user._id });

    return res.status(200).json({ documents, subjects });
  } catch (err) {
    next(err);
  }
}

export async function getDocumentById(req, res, next) {
  try {
    const doc = await Document.findOne({ _id: req.params.id, userId: req.user._id }).lean();
    if (!doc) {
      return res.status(404).json({ message: 'Document not found or access denied.' });
    }
    return res.status(200).json({ document: doc });
  } catch (err) {
    next(err);
  }
}

export async function deleteDocument(req, res, next) {
  try {
    const doc = await Document.findOne({ _id: req.params.id, userId: req.user._id }).select('+storedFileName');
    if (!doc) {
      return res.status(404).json({ message: 'Document not found or access denied.' });
    }

    const filePath = doc.storedFileName ? path.join(UPLOADS_DIR, doc.storedFileName) : null;

    await Promise.all([
      Document.deleteOne({ _id: doc._id, userId: req.user._id }),
      Summary.deleteMany({ documentId: doc._id, userId: req.user._id }),
      Chat.deleteMany({ documentId: doc._id, userId: req.user._id }),
      Quiz.deleteMany({ documentId: doc._id, userId: req.user._id }),
      safeUnlink(filePath),
    ]);

    return res.status(200).json({ message: 'Document and associated study data deleted.' });
  } catch (err) {
    next(err);
  }
}
