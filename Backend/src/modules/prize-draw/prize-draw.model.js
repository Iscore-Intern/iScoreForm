/**
 * Prize Draw Mongoose model.
 * @module modules/prize-draw/prize-draw.model
 */

import mongoose from 'mongoose';

const prizeDrawSchema = new mongoose.Schema(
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
    prizeDetails: {
      type: String,
      required: [true, 'Prize details are required'],
      maxlength: [500, 'Prize details cannot exceed 500 characters'],
      trim: true,
    },
    entryMethod: {
      type: String,
      required: [true, 'Entry method is required'],
      enum: {
        values: ['automatic', 'manual', 'questionnaire'],
        message: 'Entry method must be one of: automatic, manual, questionnaire',
      },
    },
    startDate: {
      type: Date,
      required: [true, 'Start date is required'],
    },
    endDate: {
      type: Date,
      required: [true, 'End date is required'],
    },
    status: {
      type: String,
      enum: {
        values: ['draft', 'active', 'closed'],
        message: 'Status must be one of: draft, active, closed',
      },
      default: 'active',
      index: true,
    },
  },
  {
    timestamps: true,
  },
);

prizeDrawSchema.index({ status: 1, startDate: 1 });

const PrizeDraw = mongoose.model('PrizeDraw', prizeDrawSchema);

export default PrizeDraw;
