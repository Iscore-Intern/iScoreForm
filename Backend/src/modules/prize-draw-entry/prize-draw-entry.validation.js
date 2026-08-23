/**
 * Joi validation schemas for Prize Draw Entry.
 * @module modules/prize-draw-entry/prize-draw-entry.validation
 */

import Joi from 'joi';

/** One answer to a question on a questionnaire-gated draw. */
const responseItemSchema = Joi.object({
  question: Joi.string().trim().required().messages({
    'string.empty': 'Question text is required',
  }),
  type: Joi.string()
    .valid('short', 'long', 'multipleChoice', 'rating', 'number', 'email', 'date', 'file', 'scale')
    .required(),
  // Answer validation lives in the questionnaire-response service, which knows
  // which questions are required and which files arrived.
  answer: Joi.any().optional(),
});

/** Schema for submitting a prize draw entry. */
export const createEntrySchema = Joi.object({
  name: Joi.string().trim().max(120).required().messages({
    'string.empty': 'Name is required',
    'string.max': 'Name cannot exceed 120 characters',
  }),
  employeeId: Joi.string().trim().max(60).required().messages({
    'string.empty': 'Employee ID is required',
    'any.required': 'Employee ID is required',
    'string.max': 'Employee ID cannot exceed 60 characters',
  }),
  email: Joi.string().trim().max(160).email().required().messages({
    'string.empty': 'Email is required',
    'string.email': 'Must be a valid email address',
    'string.max': 'Email cannot exceed 160 characters',
  }),
  phone: Joi.string().trim().max(40).allow('').default('').messages({
    'string.max': 'Phone cannot exceed 40 characters',
  }),
  consent: Joi.boolean().valid(true).required().messages({
    'any.only': 'You must consent to enter the prize draw',
    'any.required': 'Consent is required',
  }),
  // Present only for questionnaire-gated draws.
  responses: Joi.array().items(responseItemSchema).optional(),
});
