import mongoose from 'mongoose';

const definitionSchema = new mongoose.Schema(
  {
    term: { type: String, required: true, trim: true },
    definition: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const summarySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    documentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Document',
      required: true,
      index: true,
    },
    summary: {
      type: String,
      required: true,
    },
    keyPoints: {
      type: [String],
      default: [],
    },
    definitions: {
      type: [definitionSchema],
      default: [],
    },
    examNotes: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

summarySchema.index({ userId: 1, createdAt: -1 });

export const Summary = mongoose.model('Summary', summarySchema);
