'use strict';

const mongoose = require('mongoose');

const TASK_STATUSES = ['To Do', 'In Progress', 'In Review', 'Done'];
const TASK_PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
      minlength: [2, 'Task title must be at least 2 characters'],
      maxlength: [160, 'Task title must be at most 160 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [4000, 'Description must be at most 4000 characters'],
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: [true, 'Task must belong to a project'],
      index: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: { values: TASK_STATUSES, message: '{VALUE} is not a valid task status' },
      default: 'To Do',
      index: true,
    },
    priority: {
      type: String,
      enum: { values: TASK_PRIORITIES, message: '{VALUE} is not a valid task priority' },
      default: 'Medium',
      index: true,
    },
    dueDate: { type: Date, default: null },
    tags: {
      type: [String],
      default: [],
      validate: {
        validator: (tags) => tags.length <= 10,
        message: 'A task can have at most 10 tags',
      },
    },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

taskSchema.index({ owner: 1, status: 1 });
taskSchema.index({ owner: 1, project: 1 });
taskSchema.index({ owner: 1, priority: 1 });
taskSchema.index({ owner: 1, dueDate: 1 });
taskSchema.index({ owner: 1, createdAt: -1 });
taskSchema.index({ project: 1, status: 1 });

/**
 * Keep completedAt in sync for document saves. Service-layer updates that go
 * through findOneAndUpdate set it explicitly (see task.service.js).
 */
taskSchema.pre('save', function syncCompletedAt(next) {
  if (this.isModified('status')) {
    if (this.status === 'Done' && !this.completedAt) this.completedAt = new Date();
    if (this.status !== 'Done') this.completedAt = null;
  }
  next();
});

module.exports = mongoose.model('Task', taskSchema);
module.exports.TASK_STATUSES = TASK_STATUSES;
module.exports.TASK_PRIORITIES = TASK_PRIORITIES;
