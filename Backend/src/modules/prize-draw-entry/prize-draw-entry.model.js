/**
 * Prize Draw Entry Mongoose model.
 * @module modules/prize-draw-entry/prize-draw-entry.model
 */

import mongoose from 'mongoose';

const prizeDrawEntrySchema = new mongoose.Schema(
  {
    prizeDrawId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PrizeDraw',
      required: [true, 'Prize draw ID is required'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Name is required'],
      maxlength: [120, 'Name cannot exceed 120 characters'],
      trim: true,
    },
    employeeId: {
      type: String,
      maxlength: [60, 'Employee ID cannot exceed 60 characters'],
      trim: true,
      default: '',
      index: true,
    },
    email: {
      type: String,
      maxlength: [160, 'Email cannot exceed 160 characters'],
      trim: true,
      lowercase: true,
      default: '',
    },
    phone: {
      type: String,
      maxlength: [40, 'Phone cannot exceed 40 characters'],
      trim: true,
      default: '',
    },
    consent: {
      type: Boolean,
      default: true,
    },
    isManual: {
      type: Boolean,
      default: false,
    },
    isBlocked: {
      type: Boolean,
      default: false,
      index: true,
    },
    // Set when the draw is questionnaire-gated: the answers submitted alongside
    // this entry, stored in the questionnaire's own responses collection.
    questionnaireResponseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'QuestionnaireResponse',
      default: null,
    },
  },

  {
    timestamps: true,
  },
);

// Prevent duplicate entries: one employee per draw
prizeDrawEntrySchema.index({ prizeDrawId: 1, employeeId: 1 }, { unique: true });

const PrizeDrawEntry = mongoose.model('PrizeDrawEntry', prizeDrawEntrySchema);

export default PrizeDrawEntry;
