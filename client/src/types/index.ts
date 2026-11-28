export interface User {
  id: string;
  name: string;
  email: string;
  role: 'student' | 'admin';
  onboardingStatus?: 'not_started' | 'in_progress' | 'completed';
  onboardingStep?: number;
  onboardingCompletedAt?: string;
  termsAccepted?: boolean;
}

export interface Skill {
  name: string;
  category?: string;
  proficiencyLevel?: number;
  proficiency?: 'Beginner' | 'Intermediate' | 'Advanced';
  verified?: boolean;
  yearsOfExperience?: number;
}

export interface Project {
  title: string;
  description: string;
  techStack: string[];
  githubLink?: string;
}

export interface Certification {
  name: string;
  issuer: string;
  year: string;
}

export interface CareerGoals {
  primaryGoal?: string;
  secondaryGoals?: string[];
}

export interface ProfessionalLinks {
  github?: string;
  linkedin?: string;
  portfolio?: string;
  leetcode?: string;
  other?: string;
}

export interface EmploymentPreferences {
  workArrangement?: 'onsite' | 'hybrid' | 'remote' | 'flexible';
  preferredLocations?: string[];
  employmentType?: 'internship' | 'full-time' | 'contract' | 'flexible';
  targetTimeline?: string;
  willingToRelocate?: boolean;
}

export interface SalaryPreferences {
  currency?: string;
  period?: 'yearly' | 'monthly';
  minimum?: number;
  expected?: number;
}

export interface StudentProfile {
  _id?: string;
  userId: string | User;
  educationStatus?: string;
  qualification?: string;
  education?:
    | string
    | {
        qualification?: string;
        degree?: string;
        specialization?: string;
        institution?: string;
        currentYear?: string;
        startYear?: string;
        graduationYear?: string;
        grade?: string;
        gradeScale?: string;
        coursework?: string[];
      };
  college?: string;
  institution?: string;
  degree?: string;
  specialization?: string;
  currentYear?: string;
  startYear?: string;
  graduationYear?: string;
  grade?: string;
  gradeScale?: string;
  coursework?: string[];
  targetRole: string;
  secondaryTargetRoles?: string[];
  isCustomTargetRole?: boolean;
  careerGoals?: CareerGoals;
  experienceLevel?: string;
  experience?: string;
  bio?: string;
  skills: Skill[];
  projects?: Project[];
  certifications?: Certification[];
  preferredCareerPath?: string;
  experienceSummary?: string[];
  professionalLinks?: ProfessionalLinks;
  employmentPreferences?: EmploymentPreferences;
  salaryPreferences?: SalaryPreferences;
  profileCompletion?: number;
}

export interface CategoryScore {
  category: string;
  weight: number;
  score: number;
  maxScore: number;
  explanation: string;
  evidence: string[];
  recommendations: string[];
}

export interface RecommendedKeyword {
  keyword: string;
  category: string;
  inResume: boolean;
  recommendation: string;
}

export interface BulletImprovement {
  originalText: string;
  weakness: string;
  suggestedRewrite: string;
  reason: string;
}

export interface JobMatchResult {
  targetRole?: string;
  jobDescriptionExcerpt?: string;
  jobMatchScore: number;
  matchingSkills: string[];
  missingSkills: string[];
  missingKeywords: string[];
  summary: string;
}

export interface ParsedResumeData {
  candidateName?: string;
  email?: string;
  phone?: string;
  links?: { label: string; url: string }[];
  detectedSections?: string[];
  skills?: string[];
  education?: { degree: string; institution?: string; year?: string }[];
  metricCount?: number;
  wordCount?: number;
  pageCount?: number;
}

export interface ScoringBreakdown {
  deterministicScore: number;
  aiQualityScore: number;
  finalScore: number;
  formula: string;
}

export interface AtsAnalysisDetails {
  score?: number;
  formattingConcerns?: string[];
  sectionCompleteness?: string[];
  readabilityConcerns?: string[];
  parsingProblems?: string[];
}

export interface SkillsAnalysisDetails {
  technicalSkills?: string[];
  softSkills?: string[];
  missingSkills?: string[];
  skillsToHighlight?: string[];
}

export interface ExperienceAnalysisDetails {
  qualityRating?: string;
  responsibilitiesVsAchievements?: string;
  missingMetrics?: string[];
  suggestions?: string[];
}

export interface ProjectsAnalysisDetails {
  relevanceRating?: string;
  techStackVisibility?: string;
  individualContributionEvidence?: string;
  suggestions?: string[];
}

export interface EducationAnalysisDetails {
  completeness?: string;
  certificationRelevance?: string;
  missingDetails?: string[];
  suggestions?: string[];
}

export interface WritingAnalysisDetails {
  grammarClarity?: string;
  actionVerbQuality?: string;
  vaguePhrases?: string[];
  suggestions?: string[];
}

export interface PrioritizedRecommendation {
  priority: 'high' | 'medium' | 'low';
  category: string;
  recommendation: string;
}

export interface Resume {
  _id?: string;
  fileName: string;
  originalName: string;
  fileSize?: number;
  fileHash?: string;
  filePath?: string;
  parsedText?: string;
  status?: 'pending' | 'processing' | 'completed' | 'failed';
  errorMessage?: string;
  pageCount?: number;
  wordCount?: number;
  atsScore: number;
  categoryScores?: CategoryScore[];
  parsedData?: ParsedResumeData;
  strengths: string[];
  weaknesses: string[];
  missingSkills: string[];
  formattingSuggestions: string[];
  keywordSuggestions: string[];
  recommendedKeywords?: RecommendedKeyword[];
  bulletImprovements?: BulletImprovement[];
  improvementSuggestions?: string[];
  scoringBreakdown?: ScoringBreakdown;
  atsAnalysis?: AtsAnalysisDetails;
  skillsAnalysis?: SkillsAnalysisDetails;
  experienceAnalysis?: ExperienceAnalysisDetails;
  projectsAnalysis?: ProjectsAnalysisDetails;
  educationAnalysis?: EducationAnalysisDetails;
  writingAnalysis?: WritingAnalysisDetails;
  recommendations?: string[];
  prioritizedRecommendations?: PrioritizedRecommendation[];
  jobMatch?: JobMatchResult | null;
  analysisMethod?: 'deterministic_engine' | 'ai_enhanced' | 'mock';
  analyzedAt: string;
  createdAt?: string;
  updatedAt?: string;
}


export interface JobDescription {
  _id?: string;
  company: string;
  jobTitle: string;
  description: string;
  requiredSkills: string[];
  preferredSkills: string[];
}

export interface GapItem {
  skill: string;
  currentProficiency: number;
  requiredProficiency: number;
  priority: 'High' | 'Medium' | 'Low' | 'Strong';
  category: string;
}

export interface SkillGap {
  _id?: string;
  targetRole: string;
  matchingSkills: string[];
  missingSkills: string[];
  gapItems: GapItem[];
  highPriorityGaps: string[];
  mediumPriorityGaps: string[];
  strongSkills: string[];
  analyzedAt: string;
}

export interface RoadmapTask {
  taskId: string;
  title: string;
  description: string;
  category: 'DSA' | 'Core Tech' | 'System Design' | 'Resume' | 'Interview' | 'Projects';
  priority: 'High' | 'Medium' | 'Low';
  estimatedTime: string;
  status: 'pending' | 'in_progress' | 'completed';
  completionPercentage: number;
}

export interface RoadmapWeek {
  weekNumber: number;
  title: string;
  description: string;
  status: 'locked' | 'in_progress' | 'completed';
  tasks: RoadmapTask[];
}

export interface Roadmap {
  _id?: string;
  targetRole: string;
  overallProgress: number;
  weeks: RoadmapWeek[];
}

export interface DSAProblem {
  problemId: string;
  title: string;
  description: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  topic: 'Arrays' | 'Strings' | 'Linked List' | 'Stack' | 'Queue' | 'Trees' | 'Graphs' | 'Dynamic Programming';
  examples: { input: string; output: string; explanation: string }[];
  options: string[];
  correctOptionIndex: number;
}

export interface TopicBreakdown {
  topic: string;
  total: number;
  correct: number;
  percentage: number;
}

export interface DSAAssessment {
  _id?: string;
  score: number;
  totalQuestions: number;
  correctAnswers: number;
  difficulty: string;
  topicBreakdown: TopicBreakdown[];
  weakTopics: string[];
  completedAt: string;
}

export interface InterviewQuestion {
  questionId: string;
  question: string;
  expectedConcepts: string[];
  studentAnswer?: string;
  score?: number;
  feedback?: string;
}

export interface InterviewSession {
  _id?: string;
  targetRole: string;
  type: 'Technical' | 'Behavioral' | 'Mixed';
  difficulty: 'Entry' | 'Mid' | 'Senior';
  status: 'in_progress' | 'completed';
  questions: InterviewQuestion[];
  technicalScore: number;
  communicationScore: number;
  overallScore: number;
  strengths: string[];
  weaknesses: string[];
  improvementSuggestions: string[];
  completedAt?: string;
}

export interface ChatMessage {
  _id?: string;
  role: 'user' | 'assistant';
  content: string;
  contextSnapshot?: {
    targetRole?: string;
    readinessScore?: number;
    topGaps?: string[];
  };
  createdAt?: string;
}

export interface ReadinessBreakdown {
  totalScore: number;
  breakdown: {
    resume: { score: number; weight: string; contribution: number };
    skills: { score: number; weight: string; contribution: number };
    dsa: { score: number; weight: string; contribution: number };
    interview: { score: number; weight: string; contribution: number };
    roadmap: { score: number; weight: string; contribution: number };
  };
}

export interface CourseLesson {
  _id?: string;
  videoId: string;
  title: string;
  description?: string;
  thumbnailUrl: string;
  position: number;
  durationSeconds: number;
  durationFormatted: string;
  isCompleted: boolean;
  completedAt?: string | null;
  lastPlaybackPosition: number;
  lastWatchedAt?: string | null;
}

export interface Course {
  _id: string;
  userId: string;
  youtubePlaylistId: string;
  playlistUrl: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  channelTitle: string;
  channelId?: string;
  category: string;
  status: 'not_started' | 'in_progress' | 'completed';
  lastSelectedVideoId?: string | null;
  lastStudiedAt?: string | null;
  lessons: CourseLesson[];
  createdAt: string;
  updatedAt: string;
  totalLessons?: number;
  completedLessons?: number;
  remainingLessons?: number;
  completionPercentage?: number;
}

export interface CourseAnalytics {
  totalCourses: number;
  totalLessons: number;
  completedLessons: number;
  remainingLessons: number;
  overallCompletionPercentage: number;
  estimatedTrackedMinutes: number;
  statusBreakdown: {
    notStarted: number;
    inProgress: number;
    completed: number;
  };
  categoryBreakdown: Array<{
    category: string;
    courseCount: number;
    completedLessons: number;
    totalLessons: number;
    completionPercentage: number;
  }>;
  recentActivity: Array<{
    courseId: string;
    courseTitle: string;
    videoId: string;
    lessonTitle: string;
    position: number;
    thumbnailUrl: string;
    lastWatchedAt: string;
    isCompleted: boolean;
    playbackPosition: number;
    durationSeconds: number;
  }>;
}

export interface DocumentItem {
  _id: string;
  userId: string;
  originalFileName: string;
  storedFileName: string;
  mimeType: string;
  fileSize: number;
  fileType: 'pdf' | 'docx' | 'txt';
  fileHash?: string;
  extractedText?: string;
  pageCount?: number | null;
  wordCount: number;
  paragraphCount?: number;
  chunkCount?: number;
  processingStatus: 'uploaded' | 'extracted' | 'chunked' | 'embedded' | 'indexed' | 'failed' | 'processing';
  processingError?: string;
  embeddedChunkCount?: number;
  indexedChunkCount?: number;
  embeddingModel?: string | null;
  indexedAt?: string | null;
  indexingError?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentChunkItem {
  _id: string;
  documentId: string;
  userId: string;
  chunkIndex: number;
  chunkText: string;
  characterCount: number;
  wordCount: number;
  sourceFileName: string;
  fileType: 'pdf' | 'docx' | 'txt';
  pageNumber?: number | null;
  config?: {
    chunkSize: number;
    chunkOverlap: number;
    unit: string;
  };
  embeddingStatus?: 'pending' | 'processing' | 'embedded' | 'failed';
  embeddingModel?: string | null;
  embeddingDimensions?: number | null;
  embeddingInputFormat?: string | null;
  embeddingVersion?: string | null;
  embeddingError?: string | null;
  embeddedAt?: string | null;
  isMockEmbedding?: boolean;
  indexingStatus?: 'pending' | 'indexed' | 'failed';
  qdrantPointId?: string | null;
  indexedAt?: string | null;
  indexingError?: string | null;
  createdAt: string;
}

export interface EmbeddingStatusResponse {
  success: boolean;
  documentId: string;
  originalFileName: string;
  processingStatus: string;
  totalChunks: number;
  embeddedChunkCount: number;
  embeddingModel: string | null;
  statusBreakdown: {
    pending: number;
    processing: number;
    embedded: number;
    failed: number;
  };
  isFullyEmbedded: boolean;
  failedChunks: Array<{
    chunkIndex: number;
    error: string;
  }>;
}

export interface QdrantIndexStatusResponse {
  success: boolean;
  documentId: string;
  originalFileName: string;
  processingStatus: string;
  chunkCount: number;
  embeddedChunkCount: number;
  indexedChunkCount: number;
  indexingStatusBreakdown: {
    pending: number;
    indexed: number;
    failed: number;
  };
  isFullyIndexed: boolean;
  indexedAt: string | null;
  indexingError: string | null;
  failedChunks: Array<{
    chunkIndex: number;
    error: string;
  }>;
}

export interface RAGCitation {
  sourceId: string;
  documentId: string;
  chunkId: string;
  fileName: string;
  chunkIndex: number;
  pageNumber?: number | null;
  excerpt: string;
}

export interface RAGRetrievalMetadata {
  queryEmbeddingMs?: number;
  qdrantSearchMs?: number;
  mongoFetchMs?: number;
  generationMs?: number;
  totalMs?: number;
  retrievedCount?: number;
  validChunkCount?: number;
}

export interface RAGMessageItem {
  _id: string;
  conversationId: string;
  userId: string;
  role: 'user' | 'assistant';
  content: string;
  citations?: RAGCitation[];
  retrievalMetadata?: RAGRetrievalMetadata;
  createdAt: string;
}

export interface RAGConversationItem {
  _id: string;
  userId: string;
  title: string;
  selectedDocumentIds?: Array<{ _id: string; originalFileName: string; fileType: string } | string>;
  createdAt: string;
  updatedAt: string;
}

export interface RAGQueryResponse {
  success: boolean;
  conversationId: string;
  userMessageId: string;
  messageId: string;
  answer: string;
  citations: RAGCitation[];
  retrievalMetadata: RAGRetrievalMetadata;
}

