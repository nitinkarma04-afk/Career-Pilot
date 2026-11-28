const express = require('express');
const router = express.Router();
const { getChatHistory, sendMessage } = require('../controllers/mentorController');
const authMiddleware = require('../middleware/authMiddleware');

router.use(authMiddleware);
router.get('/chat', getChatHistory);
router.post('/chat', sendMessage);

module.exports = router;
