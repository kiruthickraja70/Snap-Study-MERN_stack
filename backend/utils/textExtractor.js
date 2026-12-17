import fs from 'fs/promises';
import path from 'path';
import mammoth from 'mammoth';
import pdfParse from 'pdf-parse/lib/pdf-parse.js';
import { AppError } from '../middleware/errorMiddleware.js';

function normalizeText(raw) {
  return String(raw || '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export async function extractTextFromFile(filePath, originalName) {
  const ext = path.extname(originalName).toLowerCase().replace('.', '');
  let extracted = '';

  if (ext === 'txt') {
    extracted = await fs.readFile(filePath, 'utf-8');
  } else if (ext === 'pdf') {
    const buffer = await fs.readFile(filePath);
    const parsed = await pdfParse(buffer);
    extracted = parsed.text || '';
  } else if (ext === 'docx') {
    const buffer = await fs.readFile(filePath);
    const result = await mammoth.extractRawText({ buffer });
    extracted = result.value || '';
  } else {
    throw new AppError('Unsupported document format.', 400);
  }

  const cleaned = normalizeText(extracted);
  if (!cleaned || cleaned.length < 10) {
    throw new AppError(
      'Could not extract readable text from this document. Ensure it is not an image-only scan or empty file.',
      400
    );
  }

  return {
    fileType: ext,
    extractedText: cleaned,
  };
}
