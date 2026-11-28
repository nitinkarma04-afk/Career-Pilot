const express = require('express');
const router = express.Router();
const { getProblems, submitAssessment, getAssessmentHistory } = require('../controllers/dsaController');
const authMiddleware = require('../middleware/authMiddleware');

router.use(authMiddleware);
router.get('/problems', getProblems);
router.post('/assessment', submitAssessment);
router.get('/assessment/history', getAssessmentHistory);

module.exports = router;
