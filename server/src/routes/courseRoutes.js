const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const courseController = require('../controllers/courseController');

// All course endpoints require authentication
router.use(authMiddleware);

// Analytics summary (Must precede /:courseId to prevent collision)
router.get('/analytics/summary', courseController.getCourseAnalytics);

// Course Collection routes
router.post('/import', courseController.importCourse);
router.get('/', courseController.getCourses);

// Individual Course routes
router.get('/:courseId', courseController.getCourseById);
router.patch('/:courseId', courseController.updateCourse);
router.delete('/:courseId', courseController.deleteCourse);
router.post('/:courseId/refresh', courseController.refreshCourse);

// Lesson Progress update
router.patch('/:courseId/lessons/:videoId/progress', courseController.updateLessonProgress);

module.exports = router;
