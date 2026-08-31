/**
 * Questionnaire Response Mongoose model.
 * @module modules/questionnaire-response/questionnaire-response.model
 */

import mongoose from 'mongoose';

const responseItemSchema = new mongoose.Schema(
  {
    question: {
      type: String,
      required: [true, 'Question text is required'],
      trim: true,
    },
    type: {
      type: String,
      required: [true, 'Question type is required'],
      enum: {
        values: ['short', 'long', 'multipleChoice', 'checkbox', 'rating', 'number', 'email', 'date', 'file', 'scale'],
        message: 'Type must be one of: short, long, multipleChoice, checkbox, rating, number, email, date, file, scale',
      },
    },

    answer: {
      type: mongoose.Schema.Types.Mixed,
      required: [true, 'Answer is required'],
    },
  },
  { _id: false },
);

const questionnaireResponseSchema = new mongoose.Schema(
  {
    questionnaireId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Questionnaire',
      required: [true, 'Questionnaire ID is required'],
      index: true,
    },
    employeeId: {
      type: String,
      required: [true, 'Employee ID is required'],
      index: true,
    },
    firstName: {
      type: String,
      required: [true, 'First name is required'],
      trim: true,
    },
    lastName: {
      type: String,
      required: [true, 'Last name is required'],
      trim: true,
    },
    responses: {
      type: [responseItemSchema],
      validate: {
        validator: (v) => Array.isArray(v) && v.length > 0,
        message: 'At least one response is required',
      },
    },
  },
  {
    timestamps: true,
  },
);

questionnaireResponseSchema.index({ questionnaireId: 1, createdAt: -1 });
// Index for filtering by filename in file answers
questionnaireResponseSchema.index({ 'responses.answer.storedName': 1 });
// Prevent duplicate submissions: one response per employee, per form
questionnaireResponseSchema.index({ questionnaireId: 1, employeeId: 1 }, { unique: true });

const QuestionnaireResponse = mongoose.model(
  'QuestionnaireResponse',
  questionnaireResponseSchema,
);

export default QuestionnaireResponse;
