'use strict';

const express = require('express');
const controller = require('../controllers/search.controller');
const validate = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const { searchQuerySchema } = require('../validators/activity.validator');

const router = express.Router();

router.use(requireAuth);
router.get('/', validate({ query: searchQuerySchema }), controller.search);

module.exports = router;
