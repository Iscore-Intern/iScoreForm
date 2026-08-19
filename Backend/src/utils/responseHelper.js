/**
 * Consistent JSON response helpers.
 * @module utils/responseHelper
 */

/**
 * Sends a success JSON response.
 * @param {import('express').Response} res
 * @param {object} [data=null] - Response payload.
 * @param {string} [message='Success'] - Human-readable message.
 * @param {number} [statusCode=200] - HTTP status code.
 */
export function sendSuccess(res, data = null, message = 'Success', statusCode = 200) {
  res.status(statusCode).json({
    success: true,
    data,
    message,
  });
}

/**
 * Sends a paginated success response.
 * @param {import('express').Response} res
 * @param {Array} items - The paginated items.
 * @param {number} total - Total number of items matching the query.
 * @param {number} page - Current page number.
 * @param {number} limit - Items per page.
 * @param {string} [message='Success']
 */
export function sendPaginated(res, items, total, page, limit, message = 'Success') {
  res.status(200).json({
    success: true,
    data: items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
    message,
  });
}
