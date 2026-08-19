/**
 * Joi validation schemas for Prize Draw Entry.
 * @module modules/prize-draw-entry/prize-draw-entry.validation
 */

import Joi from 'joi';

/** Schema for submitting a prize draw entry. */
export const createEntrySchema = Joi.object({
  name: Joi.string().trim().max(120).required().messages({
    'string.empty': 'Name is required',
    'string.max': 'Name cannot exceed 120 characters',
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
});
