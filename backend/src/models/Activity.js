'use strict';

const mongoose = require('mongoose');

const ACTIVITY_ACTIONS = [
  'project.created',
  'project.updated',
  'project.archived',
  'project.restored',
  'project.deleted',
  'task.created',
  'task.updated',
  'task.completed',
  'task.reopened',
  'task.deleted',
];

const ENTITY_TYPES = ['project', 'task'];

const activitySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    action: {
      type: String,
      enum: { values: ACTIVITY_ACTIONS, message: '{VALUE} is not a valid activity action' },
      required: true,
    },
    entityType: {
      type: String,
      enum: { values: ENTITY_TYPES, message: '{VALUE} is not a valid entity type' },
      required: true,
    },
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

activitySchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('Activity', activitySchema);
module.exports.ACTIVITY_ACTIONS = ACTIVITY_ACTIONS;
module.exports.ENTITY_TYPES = ENTITY_TYPES;
