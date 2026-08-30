/**
 * Centralized error-handling middleware.
 * @module middlewares/errorHandler
 */

import ApiError from '../utils/ApiError.js';

/**
 * Express error-handling middleware.
 * Produces a consistent JSON error shape:
 * { success: false, message: string, errors: string[] }
 *
 * @param {Error} err
 * @param {import('express').Request} _req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} _next
 */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, _req, res, _next) => {
  // Mongoose validation error
  if (err.name === 'ValidationError' && err.errors) {
    const errors = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      success: false,
      message: 'Some of the details you entered need fixing',
      errors,
    });
  }

  // Mongoose cast error (bad ObjectId)
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: 'That link does not look right. Please check it and try again.',
      errors: [],
    });
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    // A field name means nothing to whoever is filling the form in, so say what
    // actually clashed. Employee ID is the only rule they can act on.
    const clashedFields = Object.keys(err.keyPattern || {});
    return res.status(409).json({
      success: false,
      message: clashedFields.includes('employeeId')
        ? 'This employee ID has already been used here. Each employee can only take part once.'
        : 'These details have already been submitted. Please check them and try again.',
      errors: [],
    });
  }

  // Our custom ApiError
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      errors: err.errors,
    });
  }

  // Unexpected errors
  console.error('Unhandled error:', err);
  return res.status(500).json({
    success: false,
    message: 'Internal server error',
    errors: [],
  });
};

export default errorHandler;
