const mongoose = require('mongoose');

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

module.exports = mongoose.model('Word', WordSchema);


