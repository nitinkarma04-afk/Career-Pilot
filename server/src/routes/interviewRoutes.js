const express = require('express');
const router = express.Router();
const { startSession, submitSessionAnswers, getSessions } = require('../controllers/interviewController');
const authMiddleware = require('../middleware/authMiddleware');

router.use(authMiddleware);
router.post('/start', startSession);
router.post('/submit', submitSessionAnswers);
router.get('/sessions', getSessions);

module.exports = router;
