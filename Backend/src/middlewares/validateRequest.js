/**
 * Generic Joi validation middleware factory.
 * @module middlewares/validateRequest
 */

import ApiError from '../utils/ApiError.js';

/**
 * Creates an Express middleware that validates req.body against a Joi schema.
 * @param {import('joi').ObjectSchema} schema - Joi validation schema.
 * @returns {Function} Express middleware.
 */
const validateRequest = (schema) => (req, _res, next) => {
  // When submitted as multipart/form-data, JSON fields arrive as strings.
  // Parse them back before validation.
  if (typeof req.body.responses === 'string') {
    try {
      req.body.responses = JSON.parse(req.body.responses);
    } catch {
      throw ApiError.badRequest('Your answers could not be read. Please reload the page and try again.');
    }
  }

  const { error, value } = schema.validate(req.body, {
    abortEarly: false,
    stripUnknown: true,
  });

  if (error) {
    const errors = error.details.map((detail) => detail.message);
    throw ApiError.badRequest('Some of the details you entered need fixing', errors);
  }

  // Replace req.body with sanitized/coerced values
  req.body = value;
  next();
};

export default validateRequest;
