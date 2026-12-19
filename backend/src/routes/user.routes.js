'use strict';

const express = require('express');
const controller = require('../controllers/user.controller');
const validate = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const { updateProfileSchema } = require('../validators/auth.validator');

const router = express.Router();

router.use(requireAuth);
router.get('/profile', controller.getProfile);
router.put('/profile', validate({ body: updateProfileSchema }), controller.updateProfile);

module.exports = router;
