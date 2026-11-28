const express = require('express');
const router = express.Router();
const { getRoadmap, updateTaskStatus, generateRoadmap } = require('../controllers/roadmapController');
const authMiddleware = require('../middleware/authMiddleware');

router.use(authMiddleware);
router.get('/', getRoadmap);
router.put('/task', updateTaskStatus);
router.post('/generate', generateRoadmap);

module.exports = router;
