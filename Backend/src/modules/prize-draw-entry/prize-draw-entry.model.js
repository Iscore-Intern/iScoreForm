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
    email: {
      type: String,
      required: [true, 'Email is required'],
      maxlength: [160, 'Email cannot exceed 160 characters'],
      trim: true,
      lowercase: true,
    },
    phone: {
      type: String,
      maxlength: [40, 'Phone cannot exceed 40 characters'],
      trim: true,
      default: '',
    },
    consent: {
      type: Boolean,
      required: [true, 'Consent is required'],
    },
  },
  {
    timestamps: true,
  },
);

// Prevent duplicate entries: one email per draw
prizeDrawEntrySchema.index({ prizeDrawId: 1, email: 1 }, { unique: true });

const PrizeDrawEntry = mongoose.model('PrizeDrawEntry', prizeDrawEntrySchema);

export default PrizeDrawEntry;
