import mongoose from 'mongoose';

const WordSchema = new mongoose.Schema(
  {
    term: {
      type: String,
      required: true,
      trim: true
    },
    meaning: {
      type: String,
      required: true,
      trim: true
    },
    phonetic: {
      type: String,
      required: true,
      trim: true
    },
    stress: {
      type: String,
      required: true,
      trim: true
    },
    example: {
      type: String,
      trim: true
    },
    tags: {
      type: [String],
      default: []
    }
  },
  {
    timestamps: true
  }
);

export default mongoose.models.Word || mongoose.model('Word', WordSchema);
