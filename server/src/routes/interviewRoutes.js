const express = require('express');
const router = express.Router();
const {
  startSession,
  respondToTurn,
  submitSessionAnswers,
  getSessions,
  synthesizeSpeech
} = require('../controllers/interviewController');
const authMiddleware = require('../middleware/authMiddleware');

router.use(authMiddleware);

router.post('/start', startSession);
router.post('/respond', respondToTurn);
router.post('/submit', submitSessionAnswers);
router.post('/tts', synthesizeSpeech);
router.get('/sessions', getSessions);
router.get('/history', getSessions);

module.exports = router;
