const test = require('node:test');
const assert = require('node:assert/strict');

const {
  extractPlaylistId,
  parseDuration,
  generateMockPlaylist
} = require('../src/services/youtubeService');

const {
  calculateCourseMetrics,
  mergeRefreshedLessons,
  calculateStudentAnalytics
} = require('../src/services/courseProgressService');

// 1. Valid YouTube Playlist URL Parsing
test('Course YouTube Service - Extract Playlist ID from Various Valid Formats', () => {
  const standardUrl = 'https://www.youtube.com/playlist?list=PL4cUxeGndae83jE_tC_k43iZ2d1rP56_d';
  assert.equal(extractPlaylistId(standardUrl), 'PL4cUxeGndae83jE_tC_k43iZ2d1rP56_d');

  const watchWithListUrl = 'https://www.youtube.com/watch?v=k32voqQhODc&list=PLot-Xpze53lf5C3HSjCnyFghlW0G1UnXo';
  assert.equal(extractPlaylistId(watchWithListUrl), 'PLot-Xpze53lf5C3HSjCnyFghlW0G1UnXo');

  const shortUrlWithList = 'https://youtu.be/k32voqQhODc?list=PL4cUxeGndae83jE_tC_k43iZ2d1rP56_d';
  assert.equal(extractPlaylistId(shortUrlWithList), 'PL4cUxeGndae83jE_tC_k43iZ2d1rP56_d');

  const rawPlaylistId = 'PL4cUxeGndae83jE_tC_k43iZ2d1rP56_d';
  assert.equal(extractPlaylistId(rawPlaylistId), 'PL4cUxeGndae83jE_tC_k43iZ2d1rP56_d');
});

// 2. Invalid URL and SSRF Rejection
test('Course YouTube Service - Reject Non-YouTube, Arbitrary, and Malicious URLs', () => {
  assert.equal(extractPlaylistId('https://evil-site.com/playlist?list=PL1234567890'), null);
  assert.equal(extractPlaylistId('http://169.254.169.254/latest/meta-data/'), null);
  assert.equal(extractPlaylistId('https://vimeo.com/123456789'), null);
  assert.equal(extractPlaylistId('not-a-valid-url-at-all'), null);
  assert.equal(extractPlaylistId(''), null);
  assert.equal(extractPlaylistId(null), null);
  assert.equal(extractPlaylistId(undefined), null);
});

// 3. ISO 8601 Duration Parser
test('Course YouTube Service - Parse ISO 8601 Durations Accurately', () => {
  const d1 = parseDuration('PT15M33S');
  assert.equal(d1.seconds, 933);
  assert.equal(d1.formatted, '15:33');

  const d2 = parseDuration('PT1H2M10S');
  assert.equal(d2.seconds, 3730);
  assert.equal(d2.formatted, '1:02:10');

  const d3 = parseDuration('PT45S');
  assert.equal(d3.seconds, 45);
  assert.equal(d3.formatted, '00:45');

  const empty = parseDuration('');
  assert.equal(empty.seconds, 0);
  assert.equal(empty.formatted, '00:00');
});

// 4. Course Metrics Calculation & Status
test('Course Progress Service - Accurate Metrics & Status Transition', () => {
  const courseAllPending = {
    lessons: [
      { isCompleted: false, lastPlaybackPosition: 0 },
      { isCompleted: false, lastPlaybackPosition: 0 }
    ]
  };
  const m1 = calculateCourseMetrics(courseAllPending);
  assert.equal(m1.totalLessons, 2);
  assert.equal(m1.completedLessons, 0);
  assert.equal(m1.remainingLessons, 2);
  assert.equal(m1.progressPercentage, 0);
  assert.equal(m1.status, 'not_started');

  const coursePartial = {
    lessons: [
      { isCompleted: true, lastPlaybackPosition: 100 },
      { isCompleted: false, lastPlaybackPosition: 0 }
    ]
  };
  const m2 = calculateCourseMetrics(coursePartial);
  assert.equal(m2.completedLessons, 1);
  assert.equal(m2.remainingLessons, 1);
  assert.equal(m2.progressPercentage, 50);
  assert.equal(m2.status, 'in_progress');

  const courseAllCompleted = {
    lessons: [
      { isCompleted: true },
      { isCompleted: true },
      { isCompleted: true }
    ]
  };
  const m3 = calculateCourseMetrics(courseAllCompleted);
  assert.equal(m3.progressPercentage, 100);
  assert.equal(m3.status, 'completed');
});

// 5. Empty Course Library Safeguard (Zero Division)
test('Course Progress Service - Empty Course Library Safeguard Against Division by Zero', () => {
  const emptyLibraryAnalytics = calculateStudentAnalytics([]);
  assert.equal(emptyLibraryAnalytics.totalCourses, 0);
  assert.equal(emptyLibraryAnalytics.totalLessons, 0);
  assert.equal(emptyLibraryAnalytics.completedLessons, 0);
  assert.equal(emptyLibraryAnalytics.remainingLessons, 0);
  assert.equal(emptyLibraryAnalytics.overallCompletionPercentage, 0);

  const emptyLessonsMetrics = calculateCourseMetrics({ lessons: [] });
  assert.equal(emptyLessonsMetrics.totalLessons, 0);
  assert.equal(emptyLessonsMetrics.progressPercentage, 0);
  assert.equal(emptyLessonsMetrics.status, 'not_started');
});

// 6. Overall Progress Across Multiple Courses Calculation
test('Course Progress Service - Weighted Student Analytics Across Diverse Courses', () => {
  const courses = [
    {
      _id: 'course-1',
      title: 'Course 1',
      category: 'Web Development',
      lessons: [
        { videoId: 'v1', isCompleted: true, lastPlaybackPosition: 500, completedAt: new Date() },
        { videoId: 'v2', isCompleted: true, lastPlaybackPosition: 600, completedAt: new Date() }
      ]
    },
    {
      _id: 'course-2',
      title: 'Course 2',
      category: 'Data Structures & Algorithms',
      lessons: [
        { videoId: 'v3', isCompleted: false, lastPlaybackPosition: 0 },
        { videoId: 'v4', isCompleted: false, lastPlaybackPosition: 0 },
        { videoId: 'v5', isCompleted: false, lastPlaybackPosition: 0 },
        { videoId: 'v6', isCompleted: false, lastPlaybackPosition: 0 },
        { videoId: 'v7', isCompleted: false, lastPlaybackPosition: 0 },
        { videoId: 'v8', isCompleted: false, lastPlaybackPosition: 0 }
      ]
    }
  ];

  // Total lessons: 2 + 6 = 8. Completed: 2. Overall %: (2 / 8) * 100 = 25%
  const analytics = calculateStudentAnalytics(courses);
  assert.equal(analytics.totalCourses, 2);
  assert.equal(analytics.totalLessons, 8);
  assert.equal(analytics.completedLessons, 2);
  assert.equal(analytics.remainingLessons, 6);
  assert.equal(analytics.overallCompletionPercentage, 25);
  assert.equal(analytics.statusBreakdown.completed, 1);
  assert.equal(analytics.statusBreakdown.notStarted, 1);
});

// 7. Metadata Refresh Preserving Student Progress by YouTube Video ID
test('Course Progress Service - Merge Refreshed Metadata Preserving Lesson Progress', () => {
  const existingLessons = [
    {
      videoId: 'vid-01',
      title: 'Old Title 1',
      isCompleted: true,
      completedAt: new Date('2026-08-01'),
      lastPlaybackPosition: 450,
      lastWatchedAt: new Date('2026-08-01')
    },
    {
      videoId: 'vid-02',
      title: 'Old Title 2',
      isCompleted: false,
      completedAt: null,
      lastPlaybackPosition: 120,
      lastWatchedAt: new Date('2026-08-02')
    }
  ];

  const refreshedLessons = [
    {
      videoId: 'vid-01',
      title: 'Updated Title 1 (New Thumbnail)',
      thumbnailUrl: 'https://img.youtube.com/new1.jpg',
      durationSeconds: 900,
      durationFormatted: '15:00'
    },
    {
      videoId: 'vid-02',
      title: 'Updated Title 2',
      thumbnailUrl: 'https://img.youtube.com/new2.jpg',
      durationSeconds: 1200,
      durationFormatted: '20:00'
    },
    {
      videoId: 'vid-03',
      title: 'Newly Added Video in Playlist',
      thumbnailUrl: 'https://img.youtube.com/new3.jpg',
      durationSeconds: 600,
      durationFormatted: '10:00'
    }
  ];

  const merged = mergeRefreshedLessons(existingLessons, refreshedLessons);

  assert.equal(merged.length, 3);
  // vid-01 should have updated title but preserved completion
  assert.equal(merged[0].videoId, 'vid-01');
  assert.equal(merged[0].title, 'Updated Title 1 (New Thumbnail)');
  assert.equal(merged[0].isCompleted, true);
  assert.equal(merged[0].lastPlaybackPosition, 450);

  // vid-02 should have preserved playback position
  assert.equal(merged[1].videoId, 'vid-02');
  assert.equal(merged[1].isCompleted, false);
  assert.equal(merged[1].lastPlaybackPosition, 120);

  // vid-03 should be cleanly initialized as incomplete
  assert.equal(merged[2].videoId, 'vid-03');
  assert.equal(merged[2].isCompleted, false);
  assert.equal(merged[2].lastPlaybackPosition, 0);
  assert.equal(merged[2].position, 3);
});

// 8. Mock Playlist Generator Validation
test('Course YouTube Service - Mock Generator Provides Valid Schema & Video IDs', () => {
  const mockCourse = generateMockPlaylist('PL_test_123');
  assert.equal(mockCourse.playlistId, 'PL_test_123');
  assert.ok(mockCourse.title.length > 5);
  assert.ok(mockCourse.lessons.length >= 4);
  assert.ok(mockCourse.lessons[0].videoId.length > 0);
  assert.ok(mockCourse.lessons[0].durationSeconds > 0);
});
