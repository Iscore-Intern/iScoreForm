/**
 * Questionnaire Mongoose model.
 * @module modules/questionnaire/questionnaire.model
 */

import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema(
  {
    text: {
      type: String,
      required: [true, 'Question text is required'],
      maxlength: [300, 'Question text cannot exceed 300 characters'],
      trim: true,
    },
    type: {
      type: String,
      required: [true, 'Question type is required'],
      enum: {
        values: ['short', 'long', 'multipleChoice', 'checkbox', 'rating', 'number', 'email', 'date', 'file', 'scale'],
        message: 'Question type must be one of: short, long, multipleChoice, checkbox, rating, number, email, date, file, scale',
      },
    },
    isRequired: {
      type: Boolean,
      default: true,
    },
    pageNumber: {
      type: Number,
      default: 1,
      min: 1,
    },
    options: [
      {
        type: String,
        maxlength: [200, 'Option text cannot exceed 200 characters'],
        trim: true,
      },
    ],
  },
);

const pageSchema = new mongoose.Schema(
  {
    pageNumber: {
      type: Number,
      required: true,
      min: 1,
    },
    title: {
      type: String,
      maxlength: [120, 'Page title cannot exceed 120 characters'],
      trim: true,
      default: '',
    },
    description: {
      type: String,
      maxlength: [500, 'Page description cannot exceed 500 characters'],
      trim: true,
      default: '',
    },
  },
  { _id: false },
);

const questionnaireSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      maxlength: [120, 'Title cannot exceed 120 characters'],
      trim: true,
    },
    description: {
      type: String,
      maxlength: [500, 'Description cannot exceed 500 characters'],
      trim: true,
      default: '',
    },
    imageBanner: {
      type: String, // Store path/URL to the banner
    },
    backgroundImage: {
      type: String, // Store path/URL to custom form background
      default: null,
    },
    pages: {
      type: [pageSchema],
      default: () => [{ pageNumber: 1, title: '', description: '' }],
    },
    questions: {

      type: [questionSchema],
      validate: {
        validator: (v) => Array.isArray(v) && v.length > 0,
        message: 'At least one question is required',
      },
    },
    endDate: {
      type: Date,
      // Not required for backward compatibility with old forms, but enforced if present
    },
    status: {
      type: String,
      enum: {
        values: ['draft', 'published', 'closed'],
        message: 'Status must be one of: draft, published, closed',
      },
      default: 'published',
      index: true,
    },
    formType: {
      type: String,
      enum: ['standard', 'survey'],
      default: 'standard',
    },
    // Set when the creator deletes the form. It stays recoverable, and its
    // responses stay readable, until the retention window runs out.
    deletedAt: {
      type: Date,
      default: null,
      index: true,
    },
  },
  {
    timestamps: true,
  },
);

questionnaireSchema.index({ status: 1, createdAt: -1 });
questionnaireSchema.index({ deletedAt: 1 });

const Questionnaire = mongoose.model('Questionnaire', questionnaireSchema);

export default Questionnaire;
