import mongoose from 'mongoose';

const documentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Document title is required'],
      trim: true,
      maxlength: [160, 'Title cannot exceed 160 characters'],
    },
    originalFileName: {
      type: String,
      required: true,
      trim: true,
    },
    storedFileName: {
      type: String,
      required: true,
      select: false,
    },
    fileType: {
      type: String,
      required: true,
      enum: ['pdf', 'docx', 'txt'],
    },
    fileSize: {
      type: Number,
      required: true,
      min: 1,
    },
    subject: {
      type: String,
      default: 'General',
      trim: true,
      maxlength: [60, 'Subject cannot exceed 60 characters'],
      index: true,
    },
    extractedText: {
      type: String,
      required: [true, 'Extracted text is required'],
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

documentSchema.index({ userId: 1, createdAt: -1 });
documentSchema.index({ userId: 1, subject: 1 });

export const Document = mongoose.model('Document', documentSchema);
