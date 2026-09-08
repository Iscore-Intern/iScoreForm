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

    // Set from the form's own question document at submit time, never from
    // the client. Lets the dashboard aggregate by question identity instead
    // of matching on text. Responses written before this field existed have
    // none — the dashboard falls back to matching by text for those.
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      required: false,
    },

    // The question's stable key, also set from the form rather than the client.
    // Unlike questionId this survives editing the form, so it is what the
    // dashboard and the export match on; questionId is kept as the bridge for
    // answers stored before this field existed.
    questionKey: {
      type: String,
      required: false,
      trim: true,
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
        // No longer required to be non-empty: a respondent can now legitimately
        // branch past every question and answer nothing at all. Authoring
        // validation guarantees every form has at least one unconditional
        // question, so this can no longer be used to detect a broken payload.
        validator: (v) => Array.isArray(v),
        message: 'Responses must be a list',
      },
    },
    // Keys of questions this respondent branched away from, so the export and
    // dashboard can tell "not shown" apart from "shown and left blank". Set
    // once at submit time rather than recomputed later — recomputing would
    // re-interpret history every time a rule or its source question changes.
    // Absent on responses submitted before this field existed, which reads
    // correctly as "everything was shown" for them.
    hiddenQuestionKeys: {
      type: [String],
      default: [],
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
