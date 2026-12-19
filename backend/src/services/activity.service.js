'use strict';

const Activity = require('../models/Activity');
const { getPagination, buildMeta } = require('../utils/pagination');

/**
 * Write one activity record. Activity logging must never break the operation
 * that produced it, so failures are logged and swallowed.
 */
async function record({ userId, action, entityType, entityId, description }) {
  try {
    await Activity.create({ user: userId, action, entityType, entityId, description });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[activity] failed to record activity:', err.message);
  }
}

async function list(userId, { entityType, page, limit } = {}) {
  const pagination = getPagination({ page, limit });
  const filter = { user: userId };
  if (entityType) filter.entityType = entityType;

  const [items, total] = await Promise.all([
    Activity.find(filter).sort({ createdAt: -1 }).skip(pagination.skip).limit(pagination.limit).lean(),
    Activity.countDocuments(filter),
  ]);

  return {
    items: items.map((item) => ({
      id: item._id.toString(),
      action: item.action,
      entityType: item.entityType,
      entityId: item.entityId.toString(),
      description: item.description,
      createdAt: item.createdAt,
    })),
    meta: buildMeta({ page: pagination.page, limit: pagination.limit, total }),
  };
}

module.exports = { record, list };
