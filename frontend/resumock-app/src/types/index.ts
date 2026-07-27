// ── Entity types matching BACKEND_SCHEMA.md ───────────────────────────────────

export interface User {
  _id: string;
  email: string;
  name: string;
  createdAt: string;
  initials: string;
}

export interface Resume {
  _id: string;
  userId: string;
  fileName: string;
  cloudinaryUrl: string;
  parsedData: {
    projects: string[];
    skills: string[];
    experience: string[];
  };
  uploadedAt: string;
  sizeDisplay: string;
  parsedMatchScore: number;
  isActive?: boolean;
}

export type InterviewRole =
  | 'Frontend Developer'
  | 'Backend Developer'
  | 'Full-Stack Developer'
  | 'Software Engineer'
  | 'Data Analyst'
  | 'Data Scientist'
  | 'ML/AI Engineer'
  | 'DevOps Engineer'
  | 'Mobile Developer'
  | 'QA/SDET'
  | 'Cybersecurity';

export type Difficulty = 'easy' | 'medium' | 'hard';
export type SessionStatus = 'in-progress' | 'completed';
export type QuestionPhase = 'dsa' | 'project' | 'culture-fit';

export interface InterviewSession {
  _id: string;
  userId: string;
  resumeId: string;
  role: InterviewRole;
  targetCompany: string;
  difficulty: Difficulty;
  status: SessionStatus;
  startedAt: string;
  submittedAt?: string;
  totalTimeSeconds?: number;
  overallScore?: number;
}

export interface Question {
  _id: string;
  sessionId: string;
  phase: QuestionPhase;
  order: number;
  questionText: string;
  rubric?: string;
  // UI-only enrichment
  title: string;
  category: string;
  categoryBadge: 'dsa' | 'project' | 'culture';
  difficulty: string;
  points: string;
  statement: string;
  example: string;
  constraints: string;
  codeTemplates: Record<string, string>;
}

export interface Judge0Result {
  status: string;
  testCasesPassed: string;
  runtime: string;
  memory: string;
}

export interface Answer {
  _id: string;
  questionId: string;
  sessionId: string;
  submittedText: string;
  judge0Result?: Judge0Result;
  timeSpentSeconds: number;
  pasteFlag: boolean;
}

export interface QuestionScore {
  questionId: string;
  score: number;
  feedback: string;
  testCasesPassed?: string;
}

export interface PhaseGrade {
  _id: string;
  sessionId: string;
  phase: QuestionPhase;
  questionScores: QuestionScore[];
  gradedAt: string;
}

export interface SwotSummary {
  strengths: string[];
  weaknesses: string[];
  opportunities: string[];
  threats: string[];
}

export interface PerQuestionBreakdown {
  questionId: string;
  phase: QuestionPhase;
  questionTitle: string;
  score: number;
  feedback: string;
  timeSpentSeconds: number;
  testCasesPassed?: string;
  badgeVariant: 'dsa' | 'project' | 'culture';
}

export interface IntegrityFlag {
  questionId: string;
  type: 'paste' | 'duplicate';
  detail: string;
}

export interface Report {
  _id: string;
  sessionId: string;
  overallScore: number;
  performanceRating: string;
  summaryText: string;
  swotSummary: SwotSummary;
  perQuestionBreakdown: PerQuestionBreakdown[];
  integrityFlags: IntegrityFlag[];
  generatedAt: string;
}

export interface Bookmark {
  _id: string;
  userId: string;
  questionId: string;
  questionTitle: string;
  phase: QuestionPhase;
  difficulty: string;
  note?: string;
  createdAt: string;
}

export interface DashboardProgress {
  sessions: { score: number; label: string }[];
  averageScore: number;
  streakDays: number;
  improvementPct: number;
}

export interface ChatMessage {
  role: 'ai' | 'user';
  content: string;
}

export interface AiRecommendation {
  title: string;
  body: string;
  estimatedMins: number;
}
