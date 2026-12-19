'use strict';

/** Consistent success envelope: { success, message, data }. */
function sendSuccess(res, statusCode, message, data = {}) {
  return res.status(statusCode).json({ success: true, message, data });
}

/** Consistent pagination envelope used by list endpoints. */
function sendPaginated(res, message, items, meta) {
  return res.status(200).json({
    success: true,
    message,
    data: { items },
    meta,
  });
}

module.exports = { sendSuccess, sendPaginated };
