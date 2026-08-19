/**
 * Joi validation schemas for the Questionnaire module.
 * @module modules/questionnaire/questionnaire.validation
 */

import Joi from 'joi';

const questionSchema = Joi.object({
  text: Joi.string().trim().max(300).required().messages({
    'string.empty': 'Question text is required',
    'string.max': 'Question text cannot exceed 300 characters',
  }),
  type: Joi.string().valid('short', 'long', 'multipleChoice', 'rating', 'number', 'email', 'date', 'file', 'scale').required().messages({
    'any.only': 'Question type must be one of: short, long, multipleChoice, rating, number, email, date, file, scale',
  }),
  isRequired: Joi.boolean().default(false),
  options: Joi.when('type', {
    is: 'multipleChoice',
    then: Joi.array().items(Joi.string().trim().max(200)).min(2).required().messages({
      'array.min': 'Multiple-choice questions must have at least 2 options',
    }),
    otherwise: Joi.array().items(Joi.string()).default([]),
  }),
  choices: Joi.when('type', {
    is: 'scale',
    then: Joi.array().items(Joi.string()).default(['very_happy', 'happy', 'neutral', 'not_happy', 'very_unhappy']),
    otherwise: Joi.forbidden(),
  }),
});

/** Schema for creating a questionnaire. */
export const createQuestionnaireSchema = Joi.object({
  title: Joi.string().trim().max(120).required().messages({
    'string.empty': 'Title is required',
    'string.max': 'Title cannot exceed 120 characters',
  }),
  description: Joi.string().trim().max(500).allow('').default('').messages({
    'string.max': 'Description cannot exceed 500 characters',
  }),
  imageBanner: Joi.string().allow('').optional(),
  questions: Joi.array().items(questionSchema).min(1).required().messages({
    'array.min': 'At least one question is required',
  }),
  endDate: Joi.date().iso().allow(null).optional(),
  status: Joi.string().valid('draft', 'published', 'closed').default('published'),
  formType: Joi.string().valid('standard', 'survey').default('standard'),
});

/** Schema for updating a questionnaire. */
export const updateQuestionnaireSchema = Joi.object({
  title: Joi.string().trim().max(120).messages({
    'string.max': 'Title cannot exceed 120 characters',
  }),
  description: Joi.string().trim().max(500).allow('').messages({
    'string.max': 'Description cannot exceed 500 characters',
  }),
  imageBanner: Joi.string().allow('').optional(),
  questions: Joi.array().items(questionSchema).min(1).messages({
    'array.min': 'At least one question is required',
  }),
  endDate: Joi.date().iso().allow(null).optional(),
  status: Joi.string().valid('draft', 'published', 'closed'),
  formType: Joi.string().valid('standard', 'survey'),
})
  .min(1)
  .messages({ 'object.min': 'At least one field must be provided for update' });
