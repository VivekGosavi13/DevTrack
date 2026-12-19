'use strict';

const mongoose = require('mongoose');
const Project = require('../models/Project');
const Task = require('../models/Task');
const { escapeRegex } = require('../utils/pagination');

const LIMIT_PER_TYPE = 5;

/**
 * Global search across project names/descriptions and task titles/descriptions.
 * Filtering happens in MongoDB, never by downloading everything to the client.
 */
async function search(userId, term) {
  const owner = new mongoose.Types.ObjectId(String(userId));
  const rx = new RegExp(escapeRegex(term), 'i');

  const [projects, tasks] = await Promise.all([
    Project.find({ owner, status: { $ne: 'Archived' }, $or: [{ name: rx }, { description: rx }] })
      .select('name color status')
      .sort({ name: 1 })
      .limit(LIMIT_PER_TYPE)
      .lean(),
    Task.find({ owner, $or: [{ title: rx }, { description: rx }, { tags: rx }] })
      .select('title status priority project')
      .sort({ createdAt: -1 })
      .limit(LIMIT_PER_TYPE)
      .populate('project', 'name color')
      .lean(),
  ]);

  return {
    query: term,
    projects: projects.map((p) => ({ id: p._id.toString(), name: p.name, color: p.color, status: p.status })),
    tasks: tasks.map((t) => ({
      id: t._id.toString(),
      title: t.title,
      status: t.status,
      priority: t.priority,
      project: t.project ? { id: t.project._id.toString(), name: t.project.name, color: t.project.color } : null,
    })),
  };
}

module.exports = { search };
