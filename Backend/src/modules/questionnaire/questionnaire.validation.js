/**
 * Joi validation schemas for the Questionnaire module.
 * @module modules/questionnaire/questionnaire.validation
 */

import Joi from 'joi';

const questionSchema = Joi.object({
  text: Joi.string().trim().max(300).required().messages({
    'string.empty': 'Please enter the question text',
    'any.required': 'Please enter the question text',
    'string.max': 'Question text cannot be longer than 300 characters',
  }),
  type: Joi.string().valid('short', 'long', 'multipleChoice', 'rating', 'number', 'email', 'date', 'file', 'scale').required().messages({
    'any.only': 'That is not an answer type this form supports. Please pick one from the list.',
    'any.required': 'Please choose an answer type for this question',
  }),
  isRequired: Joi.boolean().default(false),
  options: Joi.when('type', {
    is: 'multipleChoice',
    then: Joi.array().items(Joi.string().trim().max(200)).min(2).required().messages({
      'array.min': 'Please add at least two choices to this multiple-choice question',
      'any.required': 'Please add at least two choices to this multiple-choice question',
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
    'string.empty': 'Please enter a title for this form',
    'any.required': 'Please enter a title for this form',
    'string.max': 'The title cannot be longer than 120 characters',
  }),
  description: Joi.string().trim().max(500).allow('').default('').messages({
    'string.max': 'The description cannot be longer than 500 characters',
  }),
  imageBanner: Joi.string().allow('').optional(),
  questions: Joi.array().items(questionSchema).min(1).required().messages({
    'array.min': 'Please add at least one question',
    'any.required': 'Please add at least one question',
  }),
  endDate: Joi.date().iso().allow(null).optional(),
  status: Joi.string().valid('draft', 'published', 'closed').default('published'),
  formType: Joi.string().valid('standard', 'survey').default('standard'),
});

/** Schema for updating a questionnaire. */
export const updateQuestionnaireSchema = Joi.object({
  title: Joi.string().trim().max(120).messages({
    'string.max': 'The title cannot be longer than 120 characters',
  }),
  description: Joi.string().trim().max(500).allow('').messages({
    'string.max': 'The description cannot be longer than 500 characters',
  }),
  imageBanner: Joi.string().allow('').optional(),
  questions: Joi.array().items(questionSchema).min(1).messages({
    'array.min': 'Please add at least one question',
  }),
  endDate: Joi.date().iso().allow(null).optional(),
  status: Joi.string().valid('draft', 'published', 'closed'),
  formType: Joi.string().valid('standard', 'survey'),
})
  .min(1)
  .messages({ 'object.min': 'Please change at least one detail before saving' });
