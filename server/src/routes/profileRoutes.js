const express = require('express');
const router = express.Router();
const { getProfile, updateProfile } = require('../controllers/profileController');
const authMiddleware = require('../middleware/authMiddleware');

router.use(authMiddleware);
router.get('/', getProfile);
router.put('/', updateProfile);
router.patch('/', updateProfile);


module.exports = router;
