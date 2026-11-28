const mongoose = require('mongoose');

const skillSchema = new mongoose.Schema({
  name: { type: String, required: true },
  category: {
    type: String,
    default: 'Other'
  },
  proficiency: {
    type: String,
    enum: ['Beginner', 'Intermediate', 'Advanced'],
    default: 'Intermediate'
  },
  proficiencyLevel: { type: Number, min: 0, max: 100, default: 60 },
  yearsOfExperience: { type: Number, default: 0 }
}, { _id: false });

const projectSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: String,
  techStack: [String],
  githubLink: String,
  liveDemoLink: String
}, { _id: false });

const certificationSchema = new mongoose.Schema({
  name: { type: String, required: true },
  issuer: String,
  year: String
}, { _id: false });

const studentProfileSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
    index: true
  },

  // Step 2: Educational Background
  educationStatus: {
    type: String,
    enum: [
      'School student',
      'Diploma student',
      'Undergraduate student',
      'Postgraduate student',
      'Recent graduate',
      'Experienced professional',
      'Other'
    ],
    default: 'Undergraduate student'
  },
  qualification: {
    type: String,
    default: 'B.Tech / B.E.'
  },
  education: {
    qualification: { type: String, default: 'B.Tech / B.E.' },
    degree: { type: String, default: 'Computer Science and Engineering' },
    specialization: { type: String, default: 'Computer Science' },
    institution: { type: String, default: '' },
    currentYear: { type: String, default: '' },
    startYear: { type: String, default: '' },
    graduationYear: { type: String, default: '2026' },
    grade: { type: String, default: '' },
    gradeScale: { type: String, enum: ['CGPA (10 pt)', 'Percentage (%)'], default: 'CGPA (10 pt)' },
    coursework: [{ type: String }]
  },

  // Legacy education string fields for compatibility
  college: { type: String, default: '' },
  degree: { type: String, default: '' },
  graduationYear: { type: String, default: '2026' },

  // Step 3: Career Goals & Target Job
  careerGoals: {
    primaryGoal: {
      type: String,
      default: 'Get my first software development job'
    },
    secondaryGoals: [{ type: String }]
  },
  targetRole: {
    type: String,
    default: 'Software Development Engineer'
  },
  secondaryTargetRoles: [{ type: String }],
  isCustomTargetRole: {
    type: Boolean,
    default: false
  },
  employmentPreferences: {
    workArrangement: {
      type: String,
      enum: ['Onsite', 'Hybrid', 'Remote', 'Flexible'],
      default: 'Flexible'
    },
    preferredLocations: [{ type: String }],
    targetEmploymentType: {
      type: String,
      enum: ['Full-time', 'Internship', 'Contract', 'Flexible'],
      default: 'Full-time'
    },
    targetTimeline: {
      type: String,
      enum: ['Immediately', 'Within 1 month', 'Within 3 months', 'Within 6 months', 'Exploring opportunities', 'No fixed timeline'],
      default: 'Within 3 months'
    },
    relocationWilling: {
      type: Boolean,
      default: true
    }
  },
  salaryPreferences: {
    minSalary: { type: String, default: '' },
    preferredSalary: { type: String, default: '' },
    currency: { type: String, default: 'INR' },
    period: { type: String, enum: ['Per Annum', 'Per Month', 'yearly'], default: 'Per Annum' }
  },

  // Step 4: Technical Skills & Experience
  experienceLevel: {
    type: String,
    enum: [
      'Beginner',
      'Student with academic projects',
      'Fresher / entry-level',
      'Internship experience',
      '1–2 years',
      '3–5 years',
      '6+ years',
      'Career switcher'
    ],
    default: 'Fresher / entry-level'
  },
  experience: { type: String, default: 'Fresher' },
  bio: { type: String, default: '' },
  skills: [skillSchema],
  experienceSummary: {
    hasAcademicProjects: { type: Boolean, default: false },
    hasPersonalProjects: { type: Boolean, default: false },
    hasInternships: { type: Boolean, default: false },
    hasFullTimeExp: { type: Boolean, default: false },
    hasOpenSource: { type: Boolean, default: false },
    hasCertifications: { type: Boolean, default: false }
  },
  projects: [projectSchema],
  certifications: [certificationSchema],
  professionalLinks: {
    github: { type: String, default: '' },
    linkedin: { type: String, default: '' },
    portfolio: { type: String, default: '' },
    leetcode: { type: String, default: '' },
    other: { type: String, default: '' }
  },

  preferredCareerPath: { type: String, default: 'Software Engineering' },
  profileCompletion: { type: Number, default: 0, min: 0, max: 100 }
}, { timestamps: true });

// Helper method to compute profile completion percentage
studentProfileSchema.methods.calculateCompletion = function() {
  let score = 0;
  // Account basics: 10
  score += 10;
  // Education status & institution: 20
  if (this.educationStatus) score += 10;
  if (this.education?.institution || this.college) score += 10;
  // Target role & primary goal: 25
  if (this.targetRole) score += 15;
  if (this.careerGoals?.primaryGoal) score += 10;
  // Experience level & skills: 25
  if (this.experienceLevel) score += 10;
  if (this.skills && this.skills.length >= 3) score += 15;
  else if (this.skills && this.skills.length > 0) score += 8;
  // Professional links / preferences: 20
  if (this.professionalLinks?.github || this.professionalLinks?.linkedin) score += 10;
  if (this.employmentPreferences?.workArrangement) score += 10;

  this.profileCompletion = Math.min(100, Math.max(0, score));
  return this.profileCompletion;
};

module.exports = mongoose.model('StudentProfile', studentProfileSchema);
