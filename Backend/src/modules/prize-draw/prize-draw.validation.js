/**
 * Joi validation schemas for the Prize Draw module.
 * @module modules/prize-draw/prize-draw.validation
 */

import Joi from 'joi';

/** A Mongo ObjectId, as it arrives over the wire. */
const objectId = Joi.string()
  .trim()
  .pattern(/^[0-9a-fA-F]{24}$/)
  .messages({
    'string.pattern.base': 'Questionnaire selection is not valid',
    'any.required': 'Please select the questionnaire entrants must answer',
  });

/** Schema for creating a prize draw. */
export const createPrizeDrawSchema = Joi.object({
  title: Joi.string().trim().max(120).required().messages({
    'string.empty': 'Title is required',
    'string.max': 'Title cannot exceed 120 characters',
  }),
  description: Joi.string().trim().max(500).allow('').default('').messages({
    'string.max': 'Description cannot exceed 500 characters',
  }),
  prizeDetails: Joi.string().trim().max(500).required().messages({
    'string.empty': 'Prize details are required',
    'string.max': 'Prize details cannot exceed 500 characters',
  }),
  entryMethod: Joi.string().valid('automatic', 'manual', 'questionnaire').required().messages({
    'any.only': 'Entry method must be one of: automatic, manual, questionnaire',
  }),
  questionnaireId: objectId.when('entryMethod', {
    is: 'questionnaire',
    then: Joi.required(),
    otherwise: Joi.valid(null, '').default(null),
  }),
  startDate: Joi.date().iso().required().messages({
    'date.format': 'Start date must be a valid ISO date',
    'any.required': 'Start date is required',
  }),
  endDate: Joi.date().iso().greater(Joi.ref('startDate')).required().messages({
    'date.format': 'End date must be a valid ISO date',
    'date.greater': 'End date must be after start date',
    'any.required': 'End date is required',
  }),
  status: Joi.string().valid('draft', 'active', 'closed').default('active'),
  winnerCount: Joi.number().integer().min(1).max(50).default(1).messages({
    'number.base': 'Number of winners must be a number',
    'number.min': 'A draw must have at least one winner',
    'number.max': 'A draw cannot have more than 50 winners',
  }),
});

/** Schema for updating a prize draw. */
export const updatePrizeDrawSchema = Joi.object({
  title: Joi.string().trim().max(120).messages({
    'string.max': 'Title cannot exceed 120 characters',
  }),
  description: Joi.string().trim().max(500).allow('').messages({
    'string.max': 'Description cannot exceed 500 characters',
  }),
  prizeDetails: Joi.string().trim().max(500).messages({
    'string.max': 'Prize details cannot exceed 500 characters',
  }),
  entryMethod: Joi.string().valid('automatic', 'manual', 'questionnaire').messages({
    'any.only': 'Entry method must be one of: automatic, manual, questionnaire',
  }),
  questionnaireId: objectId.when('entryMethod', {
    is: 'questionnaire',
    then: Joi.required(),
    otherwise: Joi.valid(null, ''),
  }),
  startDate: Joi.date().iso().messages({
    'date.format': 'Start date must be a valid ISO date',
  }),
  endDate: Joi.date().iso().messages({
    'date.format': 'End date must be a valid ISO date',
  }),
  status: Joi.string().valid('draft', 'active', 'closed'),
  winnerCount: Joi.number().integer().min(1).max(50).messages({
    'number.min': 'A draw must have at least one winner',
    'number.max': 'A draw cannot have more than 50 winners',
  }),
})
  .min(1)
  .messages({ 'object.min': 'At least one field must be provided for update' });
