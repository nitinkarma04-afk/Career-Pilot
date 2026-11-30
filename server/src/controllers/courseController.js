const mongoose = require('mongoose');
const Course = require('../models/Course');
const Roadmap = require('../models/Roadmap');
const youtubeService = require('../services/youtubeService');
const courseProgressService = require('../services/courseProgressService');

/**
 * POST /api/courses/import
 * Imports a YouTube playlist by URL or ID for the authenticated user.
 */
const importCourse = async (req, res, next) => {
  try {
    const { playlistUrl, category } = req.body;

    if (!playlistUrl || typeof playlistUrl !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'A valid YouTube playlist URL or Playlist ID is required.'
      });
    }

    const playlistId = youtubeService.extractPlaylistId(playlistUrl);
    const videoId = playlistId ? null : youtubeService.extractVideoId(playlistUrl);

    if (!playlistId && !videoId) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid YouTube playlist or single video URL.'
      });
    }

    const resolvedId = playlistId || `video_${videoId}`;

    // Check duplicate import for this user
    const existingCourse = await Course.findOne({
      userId: req.user.userId,
      youtubePlaylistId: resolvedId
    });

    if (existingCourse) {
      return res.status(409).json({
        success: false,
        message: 'You have already imported this course into your Learning Hub.',
        courseId: existingCourse._id
      });
    }

    // Fetch playlist or single-video metadata from YouTube
    const playlistData = playlistId
      ? await youtubeService.fetchPlaylistData(playlistId)
      : await youtubeService.fetchSingleVideoData(videoId);

    if (!playlistData.lessons || playlistData.lessons.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No accessible videos were found in this playlist. Please ensure the playlist is public and contains active videos.'
      });
    }

    // Determine category
    const validCategories = [
      'Web Development',
      'Data Structures & Algorithms',
      'System Design',
      'Machine Learning & AI',
      'DevOps & Cloud',
      'Mobile Development',
      'Computer Science Fundamentals',
      'Career & Interview Prep',
      'General'
    ];

    const finalCategory = validCategories.includes(category) ? category : 'General';

    // Create course record
    const newCourse = await Course.create({
      userId: req.user.userId,
      youtubePlaylistId: resolvedId,
      playlistUrl: playlistUrl.trim(),
      title: playlistData.title,
      description: playlistData.description,
      thumbnailUrl: playlistData.thumbnailUrl,
      channelTitle: playlistData.channelTitle,
      channelId: playlistData.channelId,
      category: finalCategory,
      status: 'not_started',
      lastSelectedVideoId: playlistData.lessons[0]?.videoId || null,
      lessons: playlistData.lessons
    });

    res.status(201).json({
      success: true,
      message: playlistId ? 'Playlist imported successfully!' : 'Video tutorial imported successfully!',
      course: newCourse
    });
  } catch (error) {
    console.error('[CourseController] Import Error:', error.message);
    res.status(400).json({
      success: false,
      message: error.message || 'Failed to import YouTube playlist'
    });
  }
};

/**
 * GET /api/courses
 * Lists all courses for the authenticated student with optional search, filters, and sorting.
 */
const getCourses = async (req, res, next) => {
  try {
    const { category, status, search, sortBy } = req.query;

    const query = { userId: req.user.userId };

    if (category && category !== 'All') {
      query.category = category;
    }

    if (status && status !== 'All') {
      query.status = status;
    }

    if (search && search.trim()) {
      query.$or = [
        { title: { $regex: search.trim(), $options: 'i' } },
        { channelTitle: { $regex: search.trim(), $options: 'i' } }
      ];
    }

    let courses = await Course.find(query).lean({ virtuals: true });

    // In-memory sorting based on derived metrics or fields
    if (sortBy === 'progress_desc') {
      courses.sort((a, b) => (b.completionPercentage || 0) - (a.completionPercentage || 0));
    } else if (sortBy === 'progress_asc') {
      courses.sort((a, b) => (a.completionPercentage || 0) - (b.completionPercentage || 0));
    } else if (sortBy === 'title_asc') {
      courses.sort((a, b) => a.title.localeCompare(b.title));
    } else if (sortBy === 'lessons_desc') {
      courses.sort((a, b) => (b.lessons?.length || 0) - (a.lessons?.length || 0));
    } else {
      // Default: Recently studied first, then created recently
      courses.sort((a, b) => {
        const timeA = a.lastStudiedAt ? new Date(a.lastStudiedAt).getTime() : new Date(a.createdAt).getTime();
        const timeB = b.lastStudiedAt ? new Date(b.lastStudiedAt).getTime() : new Date(b.createdAt).getTime();
        return timeB - timeA;
      });
    }

    res.json({
      success: true,
      count: courses.length,
      courses
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/courses/:courseId
 * Retrieves a single course and its full lesson list.
 */
const getCourseById = async (req, res, next) => {
  try {
    const { courseId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({ success: false, message: 'Invalid course ID format' });
    }

    const course = await Course.findOne({
      _id: courseId,
      userId: req.user.userId
    });

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found or unauthorized'
      });
    }

    res.json({
      success: true,
      course
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/courses/:courseId
 * Updates editable course metadata (category, title).
 */
const updateCourse = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    const { category, title } = req.body;

    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({ success: false, message: 'Invalid course ID format' });
    }

    const course = await Course.findOne({
      _id: courseId,
      userId: req.user.userId
    });

    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found or unauthorized' });
    }

    if (category) course.category = category;
    if (title && title.trim()) course.title = title.trim();

    await course.save();

    res.json({
      success: true,
      message: 'Course updated successfully',
      course
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/courses/:courseId
 * Removes a course and its saved progress from the student's library.
 */
const deleteCourse = async (req, res, next) => {
  try {
    const { courseId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({ success: false, message: 'Invalid course ID format' });
    }

    const deleted = await Course.findOneAndDelete({
      _id: courseId,
      userId: req.user.userId
    });

    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Course not found or unauthorized' });
    }

    res.json({
      success: true,
      message: 'Course deleted from library successfully'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/courses/:courseId/refresh
 * Refetches playlist metadata from YouTube while preserving student progress on existing lessons.
 */
const refreshCourse = async (req, res, next) => {
  try {
    const { courseId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({ success: false, message: 'Invalid course ID format' });
    }

    const course = await Course.findOne({
      _id: courseId,
      userId: req.user.userId
    });

    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found or unauthorized' });
    }

    // Refetch latest playlist or single-video data
    const freshData = course.youtubePlaylistId.startsWith('video_')
      ? await youtubeService.fetchSingleVideoData(course.youtubePlaylistId.replace(/^video_/, ''))
      : await youtubeService.fetchPlaylistData(course.youtubePlaylistId);

    // Merge fresh lessons with existing lessons, preserving student progress
    const mergedLessons = courseProgressService.mergeRefreshedLessons(course.lessons, freshData.lessons);

    course.title = freshData.title || course.title;
    course.description = freshData.description || course.description;
    course.thumbnailUrl = freshData.thumbnailUrl || course.thumbnailUrl;
    course.channelTitle = freshData.channelTitle || course.channelTitle;
    course.lessons = mergedLessons;

    // Recalculate status
    const metrics = courseProgressService.calculateCourseMetrics(course);
    course.status = metrics.status;

    await course.save();

    res.json({
      success: true,
      message: 'Playlist metadata refreshed successfully. Your learning progress was preserved.',
      course
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message || 'Failed to refresh course metadata'
    });
  }
};

/**
 * PATCH /api/courses/:courseId/lessons/:videoId/progress
 * Updates lesson completion status and/or playback resume position.
 */
const updateLessonProgress = async (req, res, next) => {
  try {
    const { courseId, videoId } = req.params;
    const { isCompleted, playbackPosition } = req.body;

    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({ success: false, message: 'Invalid course ID format' });
    }

    if (!videoId) {
      return res.status(400).json({ success: false, message: 'Video ID parameter is required' });
    }

    const course = await Course.findOne({
      _id: courseId,
      userId: req.user.userId
    });

    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found or unauthorized' });
    }

    const lesson = course.lessons.find((l) => l.videoId === videoId);
    if (!lesson) {
      return res.status(404).json({ success: false, message: 'Lesson video not found in this course' });
    }

    // Update completion state if supplied
    if (isCompleted !== undefined) {
      lesson.isCompleted = Boolean(isCompleted);
      lesson.completedAt = lesson.isCompleted ? new Date() : null;
    }

    // Update playback position if supplied
    if (playbackPosition !== undefined) {
      const pos = Number(playbackPosition);
      if (!isNaN(pos) && pos >= 0) {
        lesson.lastPlaybackPosition = Math.round(pos);
        lesson.lastWatchedAt = new Date();
      }
    }

    // Update course resume pointers
    course.lastSelectedVideoId = videoId;
    course.lastStudiedAt = new Date();

    // Recalculate course status
    const metrics = courseProgressService.calculateCourseMetrics(course);
    course.status = metrics.status;

    await course.save();

    // Sync completed course with active Roadmap task if applicable
    if (course.status === 'completed') {
      try {
        const roadmap = await Roadmap.findOne({ userId: req.user.userId });
        if (roadmap && Array.isArray(roadmap.weeks) && roadmap.weeks.length > 0) {
          const CATEGORY_ROADMAP_MAP = {
            'Data Structures & Algorithms': 'DSA',
            'System Design': 'System Design',
            'Career & Interview Prep': 'Interview',
            'Web Development': 'Core Tech',
            'Machine Learning & AI': 'Core Tech',
            'DevOps & Cloud': 'Core Tech',
            'Mobile Development': 'Projects',
            'Computer Science Fundamentals': 'Core Tech',
          };

          const mappedRoadmapCat = CATEGORY_ROADMAP_MAP[course.category] || 'Core Tech';
          const titleKeywords = (course.title || '')
            .toLowerCase()
            .split(/[^a-z0-9.+#]+/)
            .filter((w) => w.length >= 3);

          const activeWeek =
            roadmap.weeks.find((w) => w.status === 'in_progress') ||
            roadmap.weeks.find((w) => w.tasks.some((t) => t.status !== 'completed'));

          if (activeWeek) {
            const matchingTask = activeWeek.tasks.find((t) => {
              if (t.status === 'completed') return false;
              const haystack = `${t.title} ${t.description}`.toLowerCase();
              const keywordMatch = titleKeywords.some((kw) => haystack.includes(kw));
              return keywordMatch || t.category === mappedRoadmapCat;
            });

            if (matchingTask) {
              matchingTask.status = 'completed';
              matchingTask.completionPercentage = 100;

              let totalTasks = 0;
              let completedTasks = 0;
              for (let i = 0; i < roadmap.weeks.length; i += 1) {
                const wk = roadmap.weeks[i];
                wk.tasks.forEach((t) => {
                  totalTasks += 1;
                  if (t.status === 'completed') completedTasks += 1;
                });
                const allDone = wk.tasks.length > 0 && wk.tasks.every((t) => t.status === 'completed');
                if (allDone) {
                  wk.status = 'completed';
                  const nextWk = roadmap.weeks[i + 1];
                  if (nextWk && nextWk.status === 'locked') {
                    nextWk.status = 'in_progress';
                  }
                }
              }

              roadmap.overallProgress = Math.round((completedTasks / Math.max(1, totalTasks)) * 100);
              await roadmap.save();
            }
          }
        }
      } catch (syncErr) {
        console.warn('[CourseController] Roadmap sync skipped:', syncErr.message);
      }
    }

    res.json({
      success: true,
      message: 'Progress updated',
      course,
      updatedLesson: lesson
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/courses/analytics/summary
 * Retrieves high-level learning statistics across all courses for the student.
 */
const getCourseAnalytics = async (req, res, next) => {
  try {
    const courses = await Course.find({ userId: req.user.userId }).lean({ virtuals: true });
    const analytics = courseProgressService.calculateStudentAnalytics(courses);

    res.json({
      success: true,
      analytics
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  importCourse,
  getCourses,
  getCourseById,
  updateCourse,
  deleteCourse,
  refreshCourse,
  updateLessonProgress,
  getCourseAnalytics
};
