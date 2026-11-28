const express = require('express');
const router = express.Router();
const {
  getOnboardingState,
  saveOnboardingProgress,
  completeOnboarding
} = require('../controllers/onboardingController');
const authMiddleware = require('../middleware/authMiddleware');

router.use(authMiddleware);

router.get('/', getOnboardingState);
router.patch('/', saveOnboardingProgress);
router.post('/complete', completeOnboarding);

module.exports = router;
