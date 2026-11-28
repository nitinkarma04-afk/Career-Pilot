# CareerPilot AI — Database Schema Documentation

CareerPilot AI uses **MongoDB** with **Mongoose ODM**. Below are the core collections and relationship models:

## Models Overview

### 1. User (`users`)
- `_id`: ObjectId
- `name`: String
- `email`: String (Unique)
- `password`: String (Bcrypt Hash)
- `role`: String ('student' | 'admin')
- `createdAt`, `updatedAt`

### 2. StudentProfile (`studentprofiles`)
- `userId`: Ref -> User (Unique)
- `education`: String
- `college`: String
- `degree`: String
- `graduationYear`: String
- `targetRole`: String
- `experience`: String
- `bio`: String
- `skills`: Array of `{ name: String, proficiencyLevel: Number (0-100) }`
- `projects`: Array of `{ title, description, techStack, githubLink }`
- `certifications`: Array of `{ name, issuer, year }`

### 3. Resume (`resumes`)
- `userId`: Ref -> User
- `fileName`: String
- `originalName`: String
- `filePath`: String
- `parsedText`: String
- `atsScore`: Number (0-100)
- `strengths`: [String]
- `weaknesses`: [String]
- `missingSkills`: [String]
- `formattingSuggestions`: [String]
- `keywordSuggestions`: [String]
- `improvementSuggestions`: [String]
- `analyzedAt`: Date

### 4. JobDescription (`jobdescriptions`)
- `userId`: Ref -> User
- `company`: String
- `jobTitle`: String
- `description`: String
- `requiredSkills`: [String]
- `preferredSkills`: [String]

### 5. SkillGap (`skillgaps`)
- `userId`: Ref -> User
- `targetRole`: String
- `matchingSkills`: [String]
- `missingSkills`: [String]
- `gapItems`: Array of `{ skill, currentProficiency, requiredProficiency, priority }`
- `highPriorityGaps`: [String]
- `mediumPriorityGaps`: [String]
- `strongSkills`: [String]

### 6. Roadmap (`roadmaps`)
- `userId`: Ref -> User
- `targetRole`: String
- `overallProgress`: Number (0-100)
- `weeks`: Array of `{ weekNumber, title, description, status, tasks: [{ taskId, title, description, category, priority, estimatedTime, status }] }`

### 7. DSAProblem (`dsaproblems`)
- `problemId`: String (Unique)
- `title`: String
- `description`: String
- `difficulty`: String ('Easy' | 'Medium' | 'Hard')
- `topic`: String ('Arrays', 'Strings', 'Linked List', 'Trees', 'Graphs', 'Dynamic Programming')
- `examples`: [{ input, output, explanation }]
- `options`: [String]
- `correctOptionIndex`: Number

### 8. DSAAssessment (`dsaassessments`)
- `userId`: Ref -> User
- `score`: Number
- `totalQuestions`: Number
- `correctAnswers`: Number
- `answers`: [{ problemId, selectedOption, isCorrect, topic }]
- `topicBreakdown`: [{ topic, total, correct, percentage }]
- `weakTopics`: [String]

### 9. InterviewSession (`interviewtasks`)
- `userId`: Ref -> User
- `targetRole`: String
- `type`: String ('Technical' | 'Behavioral')
- `difficulty`: String ('Entry' | 'Mid' | 'Senior')
- `questions`: [{ questionId, question, expectedConcepts, studentAnswer }]
- `technicalScore`: Number
- `communicationScore`: Number
- `overallScore`: Number
- `strengths`: [String]
- `improvementSuggestions`: [String]

### 10. ChatMessage (`chatmessages`)
- `userId`: Ref -> User
- `role`: String ('user' | 'assistant')
- `content`: String
- `contextSnapshot`: Object

### 11. Course (`courses`)
- `userId`: Ref -> User (Required, Indexed)
- `youtubePlaylistId`: String (Required)
- `playlistUrl`: String (Required)
- `title`: String (Required)
- `description`: String
- `thumbnailUrl`: String
- `channelTitle`: String
- `channelId`: String
- `category`: String ('Web Development' | 'Data Structures & Algorithms' | 'System Design' | 'Machine Learning & AI' | 'DevOps & Cloud' | 'Mobile Development' | 'Computer Science Fundamentals' | 'Career & Interview Prep' | 'General')
- `status`: String ('not_started' | 'in_progress' | 'completed')
- `lastSelectedVideoId`: String
- `lastStudiedAt`: Date
- `lessons`: Array of Subdocuments:
  - `videoId`: String (YouTube Video ID, Required)
  - `title`: String (Required)
  - `description`: String
  - `thumbnailUrl`: String
  - `position`: Number
  - `durationSeconds`: Number
  - `durationFormatted`: String (e.g., '20:45')
  - `isCompleted`: Boolean (Default: false)
  - `completedAt`: Date
  - `lastPlaybackPosition`: Number (seconds, for resuming)
  - `lastWatchedAt`: Date
- **Compound Index**: `{ userId: 1, youtubePlaylistId: 1 }` (Unique)
- **Query Indexes**: `{ userId: 1, status: 1 }`, `{ userId: 1, category: 1 }`, `{ userId: 1, lastStudiedAt: -1 }`
- **Virtuals**: `totalLessons`, `completedLessons`, `remainingLessons`, `completionPercentage`
