/**
 * Wraps an async route handler to forward errors to Express error middleware.
 * @module middlewares/asyncHandler
 */

/**
 * @param {Function} fn - Async route handler function.
 * @returns {Function} Express middleware that catches rejected promises.
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

export default asyncHandler;
