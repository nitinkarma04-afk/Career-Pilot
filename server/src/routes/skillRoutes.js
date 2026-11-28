const express = require('express');
const router = express.Router();
const { analyzeSkills, getSkillGap } = require('../controllers/skillsController');
const authMiddleware = require('../middleware/authMiddleware');

router.use(authMiddleware);
router.get('/', getSkillGap);
router.post('/analyze', analyzeSkills);

module.exports = router;
