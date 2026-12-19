'use strict';

const express = require('express');
const controller = require('../controllers/activity.controller');
const validate = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const { listActivityQuerySchema } = require('../validators/activity.validator');

const router = express.Router();

router.use(requireAuth);
router.get('/', validate({ query: listActivityQuerySchema }), controller.listActivity);

module.exports = router;
