/**
 * Questionnaire Mongoose model.
 * @module modules/questionnaire/questionnaire.model
 */

import mongoose from 'mongoose';

// A branching rule: this question is shown only if the source question
// (named by key) was answered with one of `values`. `_id: false` because
// this is a value, not an identity of its own.
const showIfSchema = new mongoose.Schema(
  {
    questionKey: {
      type: String,
      required: true,
    },
    values: [String],
  },
  { _id: false },
);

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
    // A question's identity, stable across edits. Deliberately has NO default:
    // an update $sets the whole questions array, and defaults run while casting
    // each subdocument — which is exactly why _id is re-minted on every save.
    // A generated default here would churn the same way and be far harder to
    // notice. Keys are minted by the service on create and by the editor for
    // new questions; older questions are backfilled from their _id on read.
    key: {
      type: String,
      trim: true,
      maxlength: [64, 'Question key cannot exceed 64 characters'],
    },
    // Absent means "no rule". Deliberately no default object — a stray {}
    // would read as a rule with no source, and every question would need to
    // explicitly opt out rather than opting in.
    showIf: { type: showIfSchema, default: undefined },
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
      enum: ['standard'],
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
