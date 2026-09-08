/**
 * Joi validation schemas for Questionnaire Response.
 * @module modules/questionnaire-response/questionnaire-response.validation
 */

import Joi from 'joi';

const responseItemSchema = Joi.object({
  question: Joi.string().trim().required().messages({
    'string.empty': 'Your answers could not be read. Please reload the page and try again.',
    'any.required': 'Your answers could not be read. Please reload the page and try again.',
  }),
  type: Joi.string().valid('short', 'long', 'multipleChoice', 'checkbox', 'rating', 'number', 'email', 'date', 'file', 'scale').required().messages({
    'any.only': 'Your answers could not be read. Please reload the page and try again.',
    'any.required': 'Your answers could not be read. Please reload the page and try again.',
  }),

  // Lets the service match an answer to its question by identity rather than by
  // text. Optional: older clients do not send it, and the service falls back.
  questionKey: Joi.string().trim().max(64).optional(),

  // Answer validation is handled by the service since it depends on question.isRequired and files
  answer: Joi.any().optional(),
});

/** Schema for submitting a questionnaire response. */
export const createResponseSchema = Joi.object({
  employeeId: Joi.string().trim().required().messages({
    'string.empty': 'Please enter your employee ID',
    'any.required': 'Please enter your employee ID',
  }),
  firstName: Joi.string().trim().required().messages({
    'string.empty': 'Please enter your first name',
    'any.required': 'Please enter your first name',
  }),
  lastName: Joi.string().trim().required().messages({
    'string.empty': 'Please enter your last name',
    'any.required': 'Please enter your last name',
  }),
  // Joi will automatically JSON parse a string into an array if the schema is array.
  // No .min(1): a respondent can legitimately branch past every question and
  // answer nothing. This only ever meant "the payload parsed", not "you
  // answered something" — the real invariant lives in authoring validation,
  // which requires every form to have at least one unconditional question.
  responses: Joi.array().items(responseItemSchema).required().messages({
    'any.required': 'Your answers could not be read. Please reload the page and try again.',
  }),
});
