const mongoose = require('mongoose');

const lessonSchema = new mongoose.Schema({
  videoId: {
    type: String,
    required: true,
    trim: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    default: ''
  },
  thumbnailUrl: {
    type: String,
    default: ''
  },
  position: {
    type: Number,
    required: true,
    default: 1
  },
  durationSeconds: {
    type: Number,
    default: 0
  },
  durationFormatted: {
    type: String,
    default: '00:00'
  },
  isCompleted: {
    type: Boolean,
    default: false
  },
  completedAt: {
    type: Date,
    default: null
  },
  lastPlaybackPosition: {
    type: Number,
    default: 0
  },
  lastWatchedAt: {
    type: Date,
    default: null
  }
});

const courseSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    youtubePlaylistId: {
      type: String,
      required: true,
      trim: true
    },
    playlistUrl: {
      type: String,
      required: true,
      trim: true
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      default: ''
    },
    thumbnailUrl: {
      type: String,
      default: ''
    },
    channelTitle: {
      type: String,
      default: ''
    },
    channelId: {
      type: String,
      default: ''
    },
    category: {
      type: String,
      enum: [
        'Web Development',
        'Data Structures & Algorithms',
        'System Design',
        'Machine Learning & AI',
        'DevOps & Cloud',
        'Mobile Development',
        'Computer Science Fundamentals',
        'Career & Interview Prep',
        'General'
      ],
      default: 'General'
    },
    status: {
      type: String,
      enum: ['not_started', 'in_progress', 'completed'],
      default: 'not_started'
    },
    lastSelectedVideoId: {
      type: String,
      default: null
    },
    lastStudiedAt: {
      type: Date,
      default: null
    },
    lessons: [lessonSchema]
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Compound uniqueness constraint for authenticated user and YouTube playlist ID
courseSchema.index({ userId: 1, youtubePlaylistId: 1 }, { unique: true });

// Useful indexes for queries
courseSchema.index({ userId: 1, status: 1 });
courseSchema.index({ userId: 1, category: 1 });
courseSchema.index({ userId: 1, lastStudiedAt: -1 });

// Virtuals for derived progress metrics
courseSchema.virtual('totalLessons').get(function () {
  return Array.isArray(this.lessons) ? this.lessons.length : 0;
});

courseSchema.virtual('completedLessons').get(function () {
  return Array.isArray(this.lessons) ? this.lessons.filter((l) => l.isCompleted).length : 0;
});

courseSchema.virtual('remainingLessons').get(function () {
  const total = Array.isArray(this.lessons) ? this.lessons.length : 0;
  const completed = Array.isArray(this.lessons) ? this.lessons.filter((l) => l.isCompleted).length : 0;
  return Math.max(0, total - completed);
});

courseSchema.virtual('completionPercentage').get(function () {
  const total = Array.isArray(this.lessons) ? this.lessons.length : 0;
  if (total === 0) return 0;
  const completed = Array.isArray(this.lessons) ? this.lessons.filter((l) => l.isCompleted).length : 0;
  return Math.round((completed / total) * 100);
});

module.exports = mongoose.model('Course', courseSchema);
