import mongoose from 'mongoose';

const WordSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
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
    },
    isPublic: {
      type: Boolean,
      default: true // Mặc định công khai để người khác có thể học
    }
  },
  {
    timestamps: true
  }
);

export default mongoose.models.Word || mongoose.model('Word', WordSchema);
