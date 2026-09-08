/**
 * Joi validation schemas for the Questionnaire module.
 * @module modules/questionnaire/questionnaire.validation
 */

import Joi from 'joi';

const pageSchema = Joi.object({
  pageNumber: Joi.number().integer().min(1).required(),
  title: Joi.string().trim().max(120).allow('').default(''),
  description: Joi.string().trim().max(500).allow('').default(''),
});

const questionSchema = Joi.object({
  text: Joi.string().trim().max(300).required().messages({
    'string.empty': 'Please enter the question text',
    'any.required': 'Please enter the question text',
    'string.max': 'Question text cannot be longer than 300 characters',
  }),
  type: Joi.string().valid('short', 'long', 'multipleChoice', 'checkbox', 'rating', 'number', 'email', 'date', 'file', 'scale').required().messages({
    'any.only': 'That is not an answer type this form supports. Please pick one from the list.',
    'any.required': 'Please choose an answer type for this question',
  }),
  isRequired: Joi.boolean().default(true),
  pageNumber: Joi.number().integer().min(1).default(1),
  // Matched loosely on purpose: new keys are uuids, but a question that predates
  // this field is keyed by its 24-hex _id, and .guid() would reject those on the
  // first save of an older form.
  key: Joi.string().trim().max(64).pattern(/^[A-Za-z0-9_-]+$/).optional(),
  // Shows this question only if an earlier question (named by key) was
  // answered with one of `values`. Absent/null means "no rule".
  showIf: Joi.object({
    questionKey: Joi.string().trim().max(64).required(),
    values: Joi.array().items(Joi.string().trim().max(200)).min(1).required(),
  }).allow(null).optional(),
  options: Joi.when('type', {
    is: Joi.valid('multipleChoice', 'checkbox'),
    then: Joi.array().items(Joi.string().trim().max(200)).min(1).required().messages({
      'array.min': 'Please add at least one choice to this question',
      'any.required': 'Please add choices to this question',
    }),
    otherwise: Joi.array().items(Joi.string()).default([]),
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
  imageBanner: Joi.string().allow('', null).optional(),
  backgroundImage: Joi.string().allow('', null).optional(),
  pages: Joi.array().items(pageSchema).optional(),
  questions: Joi.array().items(questionSchema).min(1).required().messages({
    'array.min': 'Please add at least one question',
    'any.required': 'Please add at least one question',
  }),
  endDate: Joi.date().iso().allow(null).optional(),
  status: Joi.string().valid('draft', 'published', 'closed').default('published'),
  formType: Joi.string().valid('standard').default('standard'),
});

/** Schema for updating a questionnaire. */
export const updateQuestionnaireSchema = Joi.object({
  title: Joi.string().trim().max(120).messages({
    'string.max': 'The title cannot be longer than 120 characters',
  }),
  description: Joi.string().trim().max(500).allow('').messages({
    'string.max': 'The description cannot be longer than 500 characters',
  }),
  imageBanner: Joi.string().allow('', null).optional(),
  backgroundImage: Joi.string().allow('', null).optional(),
  pages: Joi.array().items(pageSchema).optional(),
  questions: Joi.array().items(questionSchema).min(1).messages({
    'array.min': 'Please add at least one question',
  }),
  endDate: Joi.date().iso().allow(null).optional(),
  status: Joi.string().valid('draft', 'published', 'closed'),
  formType: Joi.string().valid('standard'),
})
  .min(1)
  .messages({ 'object.min': 'Please change at least one detail before saving' });

