const express = require('express');
const router = express.Router();
const { getJobDescription, saveJobDescription } = require('../controllers/jobController');
const authMiddleware = require('../middleware/authMiddleware');

router.use(authMiddleware);
router.get('/', getJobDescription);
router.post('/', saveJobDescription);

module.exports = router;
