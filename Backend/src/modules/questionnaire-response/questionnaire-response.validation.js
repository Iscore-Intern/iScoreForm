/**
 * Joi validation schemas for Questionnaire Response.
 * @module modules/questionnaire-response/questionnaire-response.validation
 */

import Joi from 'joi';

const responseItemSchema = Joi.object({
  question: Joi.string().trim().required().messages({
    'string.empty': 'Question text is required',
  }),
  type: Joi.string().valid('short', 'long', 'multipleChoice', 'rating', 'number', 'email', 'date', 'file', 'scale').required().messages({
    'any.only': 'Type must be one of: short, long, multipleChoice, rating, number, email, date, file, scale',
  }),
  // Answer validation is handled by the service since it depends on question.isRequired and files
  answer: Joi.any().optional(),
});

/** Schema for submitting a questionnaire response. */
export const createResponseSchema = Joi.object({
  employeeId: Joi.string().trim().required().messages({
    'string.empty': 'Employee ID is required',
  }),
  firstName: Joi.string().trim().required().messages({
    'string.empty': 'First name is required',
  }),
  lastName: Joi.string().trim().required().messages({
    'string.empty': 'Last name is required',
  }),
  // Joi will automatically JSON parse a string into an array if the schema is array
  responses: Joi.array().items(responseItemSchema).min(1).required().messages({
    'array.min': 'At least one response is required',
  }),
});
