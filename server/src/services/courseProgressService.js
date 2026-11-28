/**
 * Course Progress Service
 * Calculates course progress, lesson completion metrics, student learning analytics,
 * and handles preserving learning state across playlist metadata refreshes.
 */

/**
 * Computes individual course progress metrics and determines status.
 * @param {Object} course - Mongoose course document or plain object
 * @returns {{ totalLessons: number, completedLessons: number, remainingLessons: number, progressPercentage: number, status: string }}
 */
const calculateCourseMetrics = (course) => {
  const lessons = Array.isArray(course?.lessons) ? course.lessons : [];
  const totalLessons = lessons.length;
  const completedLessons = lessons.filter((l) => Boolean(l.isCompleted)).length;
  const remainingLessons = Math.max(0, totalLessons - completedLessons);

  // Safeguard against division by zero
  const progressPercentage = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

  let status = 'not_started';
  if (totalLessons > 0) {
    if (completedLessons === totalLessons) {
      status = 'completed';
    } else if (completedLessons > 0) {
      status = 'in_progress';
    } else {
      // Check if any lesson has playback progress
      const hasPlayback = lessons.some((l) => (l.lastPlaybackPosition || 0) > 0);
      status = hasPlayback ? 'in_progress' : 'not_started';
    }
  }

  return {
    totalLessons,
    completedLessons,
    remainingLessons,
    progressPercentage,
    status
  };
};

/**
 * Merges refreshed YouTube playlist data into existing course lessons,
 * preserving all user learning progress (completion status, completed timestamp, playback position).
 * Matches strictly on YouTube videoId.
 * @param {Array} existingLessons - Current course lessons from MongoDB
 * @param {Array} refreshedLessons - Newly fetched lessons from YouTube Data API
 * @returns {Array} - Merged lessons array preserving student progress
 */
const mergeRefreshedLessons = (existingLessons = [], refreshedLessons = []) => {
  const existingMap = new Map();

  existingLessons.forEach((l) => {
    if (l && l.videoId) {
      existingMap.set(l.videoId, l);
    }
  });

  return refreshedLessons.map((newLesson, idx) => {
    const existing = existingMap.get(newLesson.videoId);

    if (existing) {
      return {
        ...newLesson,
        position: idx + 1,
        // Preserve user progress
        isCompleted: Boolean(existing.isCompleted),
        completedAt: existing.completedAt || null,
        lastPlaybackPosition: existing.lastPlaybackPosition || 0,
        lastWatchedAt: existing.lastWatchedAt || null
      };
    }

    // New lesson added to playlist
    return {
      ...newLesson,
      position: idx + 1,
      isCompleted: false,
      completedAt: null,
      lastPlaybackPosition: 0,
      lastWatchedAt: null
    };
  });
};

/**
 * Computes platform-wide learning analytics across all courses for an authenticated student.
 * Safely handles an empty course library without division-by-zero errors.
 * @param {Array} courses - Array of course documents belonging to the user
 * @returns {Object} - Complete analytics summary
 */
const calculateStudentAnalytics = (courses = []) => {
  const totalCourses = courses.length;

  let totalLessons = 0;
  let completedLessons = 0;
  let totalTrackedSeconds = 0;

  const statusBreakdown = {
    notStarted: 0,
    inProgress: 0,
    completed: 0
  };

  const categoryMap = new Map();
  const recentActivity = [];

  courses.forEach((c) => {
    const metrics = calculateCourseMetrics(c);
    totalLessons += metrics.totalLessons;
    completedLessons += metrics.completedLessons;

    if (metrics.status === 'completed') {
      statusBreakdown.completed += 1;
    } else if (metrics.status === 'in_progress') {
      statusBreakdown.inProgress += 1;
    } else {
      statusBreakdown.notStarted += 1;
    }

    // Category aggregation
    const cat = c.category || 'General';
    if (!categoryMap.has(cat)) {
      categoryMap.set(cat, {
        category: cat,
        courseCount: 0,
        completedLessons: 0,
        totalLessons: 0
      });
    }
    const catStat = categoryMap.get(cat);
    catStat.courseCount += 1;
    catStat.completedLessons += metrics.completedLessons;
    catStat.totalLessons += metrics.totalLessons;

    // Lessons activity & tracked study time
    if (Array.isArray(c.lessons)) {
      c.lessons.forEach((l) => {
        if (l.lastPlaybackPosition > 0) {
          totalTrackedSeconds += l.lastPlaybackPosition;
        }

        if (l.lastWatchedAt || l.completedAt) {
          const timestamp = l.lastWatchedAt || l.completedAt;
          recentActivity.push({
            courseId: c._id,
            courseTitle: c.title,
            videoId: l.videoId,
            lessonTitle: l.title,
            position: l.position,
            thumbnailUrl: l.thumbnailUrl,
            lastWatchedAt: timestamp,
            isCompleted: Boolean(l.isCompleted),
            playbackPosition: l.lastPlaybackPosition || 0,
            durationSeconds: l.durationSeconds || 0
          });
        }
      });
    }
  });

  const remainingLessons = Math.max(0, totalLessons - completedLessons);

  // Overall completion percentage: completed lessons / total lessons * 100
  const overallCompletionPercentage =
    totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

  // Format category breakdown with calculated percentage
  const categoryBreakdown = Array.from(categoryMap.values()).map((cat) => ({
    category: cat.category,
    courseCount: cat.courseCount,
    completedLessons: cat.completedLessons,
    totalLessons: cat.totalLessons,
    completionPercentage:
      cat.totalLessons > 0 ? Math.round((cat.completedLessons / cat.totalLessons) * 100) : 0
  }));

  // Sort recent activity by latest timestamp descending (limit to top 10)
  recentActivity.sort((a, b) => new Date(b.lastWatchedAt) - new Date(a.lastWatchedAt));
  const topRecentActivity = recentActivity.slice(0, 10);

  const estimatedTrackedMinutes = Math.round(totalTrackedSeconds / 60);

  return {
    totalCourses,
    totalLessons,
    completedLessons,
    remainingLessons,
    overallCompletionPercentage,
    estimatedTrackedMinutes,
    statusBreakdown,
    categoryBreakdown,
    recentActivity: topRecentActivity
  };
};

module.exports = {
  calculateCourseMetrics,
  mergeRefreshedLessons,
  calculateStudentAnalytics
};
