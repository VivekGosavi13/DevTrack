'use strict';

const express = require('express');

const router = express.Router();

router.get('/health', (req, res) => res.status(200).json({ success: true, message: 'DevTrack API is running', data: { uptime: process.uptime() } }));

router.use('/auth', require('./auth.routes'));
router.use('/users', require('./user.routes'));
router.use('/projects', require('./project.routes'));
router.use('/tasks', require('./task.routes'));
router.use('/dashboard', require('./dashboard.routes'));
router.use('/activity', require('./activity.routes'));
router.use('/search', require('./search.routes'));

module.exports = router;
