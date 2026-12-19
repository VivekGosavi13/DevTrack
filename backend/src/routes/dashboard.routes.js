'use strict';

const express = require('express');
const controller = require('../controllers/dashboard.controller');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);

router.get('/stats', controller.getStats);
router.get('/chart', controller.getChart);
router.get('/activity', controller.getActivity);
router.get('/upcoming-tasks', controller.getUpcomingTasks);
router.get('/project-progress', controller.getProjectProgress);

module.exports = router;
