const express = require('express');
const router = express.Router();
const {
  getProblems,
  getProblemById,
  runCode,
  submitCode,
  toggleBookmark,
  toggleSolved,
  submitAssessment,
  getAssessmentHistory,
  getAssessmentQuestions
} = require('../controllers/dsaController');
const authMiddleware = require('../middleware/authMiddleware');

router.use(authMiddleware);

router.get('/problems', getProblems);
router.get('/problems/:problemId', getProblemById);
router.post('/run', runCode);
router.post('/submit', submitCode);
router.post('/bookmark/:problemId', toggleBookmark);
router.post('/toggle-solved/:problemId', toggleSolved);

// Timed Assessment, Question Generator & History (keep both legacy & new aliases)
router.get('/assessments/questions', getAssessmentQuestions);
router.get('/assessment/questions', getAssessmentQuestions);
router.post('/assessment', submitAssessment);
router.post('/assess', submitAssessment);
router.get('/assessments/history', getAssessmentHistory);
router.get('/assessment/history', getAssessmentHistory);
router.get('/history', getAssessmentHistory);

module.exports = router;
