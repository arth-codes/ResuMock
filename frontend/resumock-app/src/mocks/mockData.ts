// ── Central mock data store — replace these imports with real API calls in Stage 2 ──
import type {
  User, Resume, InterviewSession, Question, Report,
  Bookmark, DashboardProgress, AiRecommendation, ChatMessage
} from '../types';

// ─────────────────────────────────────────────────────────────────────────────
// Current User
// ─────────────────────────────────────────────────────────────────────────────
export const mockUser: User = {
  _id: 'user_001',
  email: 'alex.chen@example.com',
  name: 'Alex Chen',
  initials: 'AC',
  createdAt: '2026-01-01T00:00:00Z',
};

// ─────────────────────────────────────────────────────────────────────────────
// Resumes
// ─────────────────────────────────────────────────────────────────────────────
export const mockResumes: Resume[] = [
  {
    _id: 'resume_001',
    userId: 'user_001',
    fileName: 'Alex_Chen_FullStack_2026.pdf',
    cloudinaryUrl: 'https://res.cloudinary.com/mock/resumes/user_001/resume_001.pdf',
    parsedData: {
      projects: ['Distributed Chat App', 'E-commerce Platform', 'Real-time Analytics Dashboard'],
      skills: ['React', 'TypeScript', 'Node.js', 'PostgreSQL', 'Distributed Systems', 'WebSockets', 'Kafka', 'Docker'],
      experience: ['Senior Full-Stack Engineer @ TechCorp (2 yrs)', 'Software Engineer @ StartupXYZ (2 yrs)'],
    },
    uploadedAt: '2026-10-24T10:30:00Z',
    sizeDisplay: '1.2 MB',
    parsedMatchScore: 88,
    isActive: true,
  },
  {
    _id: 'resume_002',
    userId: 'user_001',
    fileName: 'Senior_Backend_Architect_v2.pdf',
    cloudinaryUrl: 'https://res.cloudinary.com/mock/resumes/user_001/resume_002.pdf',
    parsedData: {
      projects: ['Microservices Platform', 'API Gateway', 'Kubernetes Cluster Automation'],
      skills: ['Go', 'Microservices', 'Kubernetes', 'Redis', 'System Architecture', 'gRPC'],
      experience: ['Staff Engineer @ BigCo (3 yrs)', 'Backend Lead @ AnotherCo (2 yrs)'],
    },
    uploadedAt: '2026-10-15T09:00:00Z',
    sizeDisplay: '840 KB',
    parsedMatchScore: 82,
    isActive: false,
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// Interview Sessions (History)
// ─────────────────────────────────────────────────────────────────────────────
export const mockSessions: InterviewSession[] = [
  {
    _id: 'session_001',
    userId: 'user_001',
    resumeId: 'resume_001',
    role: 'Full-Stack Developer',
    targetCompany: 'Stripe',
    difficulty: 'hard',
    status: 'completed',
    startedAt: '2026-10-24T10:30:00Z',
    submittedAt: '2026-10-24T11:15:00Z',
    totalTimeSeconds: 2700,
    overallScore: 92,
  },
  {
    _id: 'session_002',
    userId: 'user_001',
    resumeId: 'resume_001',
    role: 'Backend Developer',
    targetCompany: 'Linear',
    difficulty: 'medium',
    status: 'completed',
    startedAt: '2026-10-21T14:15:00Z',
    submittedAt: '2026-10-21T15:00:00Z',
    totalTimeSeconds: 2520,
    overallScore: 84,
  },
  {
    _id: 'session_003',
    userId: 'user_001',
    resumeId: 'resume_001',
    role: 'Frontend Developer',
    targetCompany: 'Vercel',
    difficulty: 'medium',
    status: 'completed',
    startedAt: '2026-10-18T11:00:00Z',
    submittedAt: '2026-10-18T11:45:00Z',
    totalTimeSeconds: 2700,
    overallScore: 88,
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// 10 Mock Questions for Test Screen
// ─────────────────────────────────────────────────────────────────────────────
export const mockQuestions: Question[] = [
  {
    _id: 'q_001', sessionId: 'session_001', phase: 'dsa', order: 1,
    questionText: 'Given an array of integers nums and a target, return indices of the two numbers that add up to target.',
    title: '1. Two Sum Algorithm',
    category: 'DSA • Section 1', categoryBadge: 'dsa',
    difficulty: 'Easy', points: '100',
    statement: '<p>Given an array of integers <code>nums</code> and an integer <code>target</code>, return <em>indices of the two numbers such that they add up to target</em>.</p><p>You may assume that each input would have <strong>exactly one solution</strong>, and you may not use the same element twice.</p>',
    example: '<strong>Input:</strong> nums = [2,7,11,15], target = 9<br><strong>Output:</strong> [0,1]',
    constraints: '<li>2 &lt;= nums.length &lt;= 10<sup>4</sup></li><li>-10<sup>9</sup> &lt;= nums[i] &lt;= 10<sup>9</sup></li>',
    codeTemplates: {
      python: `class Solution:\n    def twoSum(self, nums: List[int], target: int) -> List[int]:\n        # Write your solution here\n        pass`,
      javascript: `function twoSum(nums, target) {\n    // Write your solution here\n}`,
      java: `class Solution {\n    public int[] twoSum(int[] nums, int target) {\n        // Write your solution here\n        return new int[0];\n    }\n}`,
      cpp: `class Solution {\npublic:\n    vector<int> twoSum(vector<int>& nums, int target) {\n        // Write your solution here\n        return {};\n    }\n};`,
    },
  },
  {
    _id: 'q_002', sessionId: 'session_001', phase: 'dsa', order: 2,
    questionText: 'Given the root of a binary tree, determine if it is a valid binary search tree.',
    title: '2. Validate Binary Search Tree',
    category: 'DSA • Section 1', categoryBadge: 'dsa',
    difficulty: 'Medium', points: '100',
    statement: '<p>Given the <code>root</code> of a binary tree, determine if it is a valid binary search tree (BST).</p>',
    example: '<strong>Input:</strong> root = [2,1,3]<br><strong>Output:</strong> true',
    constraints: '<li>1 &lt;= Node count &lt;= 10<sup>4</sup></li>',
    codeTemplates: {
      python: `class Solution:\n    def isValidBST(self, root: Optional[TreeNode]) -> bool:\n        # Write your solution here\n        pass`,
      javascript: `function isValidBST(root) {\n    // Write your solution here\n}`,
      java: `class Solution {\n    public boolean isValidBST(TreeNode root) {\n        // Write your solution here\n        return false;\n    }\n}`,
      cpp: `class Solution {\npublic:\n    bool isValidBST(TreeNode* root) {\n        // Write your solution here\n        return false;\n    }\n};`,
    },
  },
  {
    _id: 'q_003', sessionId: 'session_001', phase: 'dsa', order: 3,
    questionText: 'Design a data structure that follows the constraints of a Least Recently Used (LRU) Cache.',
    title: '3. LRU Cache Implementation',
    category: 'DSA • Section 1', categoryBadge: 'dsa',
    difficulty: 'Hard', points: '150',
    statement: '<p>Design a data structure that follows the constraints of a <strong>Least Recently Used (LRU) Cache</strong>.</p>',
    example: '<strong>Input:</strong> ["LRUCache", "put", "put", "get"] -> [[2], [1, 1], [2, 2], [1]]<br><strong>Output:</strong> [null, null, null, 1]',
    constraints: '<li>1 &lt;= capacity &lt;= 3000</li><li>get and put must run in O(1) time complexity.</li>',
    codeTemplates: {
      python: `class LRUCache:\n    def __init__(self, capacity: int):\n        # Write your solution here\n        pass\n\n    def get(self, key: int) -> int:\n        # Write your solution here\n        pass\n\n    def put(self, key: int, value: int) -> None:\n        # Write your solution here\n        pass`,
      javascript: `class LRUCache {\n    constructor(capacity) {\n        // Write your solution here\n    }\n    get(key) {\n        // Write your solution here\n    }\n    put(key, value) {\n        // Write your solution here\n    }\n}`,
      java: `class LRUCache {\n    public LRUCache(int capacity) {\n        // Write your solution here\n    }\n    public int get(int key) {\n        // Write your solution here\n        return -1;\n    }\n    public void put(int key, int value) {\n        // Write your solution here\n    }\n}`,
      cpp: `class LRUCache {\npublic:\n    LRUCache(int capacity) {\n        // Write your solution here\n    }\n    int get(int key) {\n        // Write your solution here\n        return -1;\n    }\n    void put(int key, int value) {\n        // Write your solution here\n    }\n};`,
    },
  },
  {
    _id: 'q_004', sessionId: 'session_001', phase: 'project', order: 4,
    questionText: 'How would you design a distributed WebSocket messaging cluster that handles 1M concurrent connections during traffic spikes?',
    title: '4. Distributed Message Bus Scaling',
    category: 'System Design • Section 2', categoryBadge: 'project',
    difficulty: 'Hard', points: '150',
    statement: '<p>How would you design a distributed WebSocket messaging cluster that handles 1M concurrent connections during traffic spikes?</p>',
    example: '<strong>Scenario:</strong> Peak traffic spike with node failure. Explain broker pub/sub resilience.',
    constraints: '<li>Sub-100ms message latency globally.</li><li>No dropped connection state.</li>',
    codeTemplates: {
      python: `# Write your solution here`,
      javascript: `// Write your solution here`,
      java: `// Write your solution here`,
      cpp: `// Write your solution here`,
    },
  },
  {
    _id: 'q_005', sessionId: 'session_001', phase: 'project', order: 5,
    questionText: 'Explain consistent hashing and how it avoids massive key re-mapping when database nodes join or leave a cluster.',
    title: '5. Database Sharding Strategy',
    category: 'System Design • Section 2', categoryBadge: 'project',
    difficulty: 'Medium', points: '100',
    statement: '<p>Explain consistent hashing and how it avoids massive key re-mapping when database nodes join or leave a cluster.</p>',
    example: '<strong>Scenario:</strong> Adding 2 database nodes to a 10-node cluster.',
    constraints: '<li>Minimize data migration overhead.</li>',
    codeTemplates: {
      python: `# Write your solution here`,
      javascript: `// Write your solution here`,
      java: `// Write your solution here`,
      cpp: `// Write your solution here`,
    },
  },
  {
    _id: 'q_006', sessionId: 'session_001', phase: 'project', order: 6,
    questionText: 'Describe state-based vs operation-based CRDTs for offline collaborative document editing.',
    title: '6. Conflict-Free Replicated Data (CRDTs)',
    category: 'System Design • Section 2', categoryBadge: 'project',
    difficulty: 'Hard', points: '150',
    statement: '<p>Describe state-based vs operation-based CRDTs for offline collaborative document editing.</p>',
    example: '<strong>Scenario:</strong> Concurrent edits to position offset 14.',
    constraints: '<li>Eventual convergence without central lock.</li>',
    codeTemplates: {
      python: `# Write your solution here`,
      javascript: `// Write your solution here`,
      java: `// Write your solution here`,
      cpp: `// Write your solution here`,
    },
  },
  {
    _id: 'q_007', sessionId: 'session_001', phase: 'culture-fit', order: 7,
    questionText: 'Tell me about a time you disagreed with a senior engineer\'s technical architectural decision. How did you resolve it?',
    title: '7. Conflict Resolution & Team Leadership',
    category: 'Behavioral • Section 3', categoryBadge: 'culture',
    difficulty: 'Standard', points: '100',
    statement: '<p>Tell me about a time you disagreed with a senior engineer\'s technical architectural decision. How did you resolve it?</p>',
    example: '<strong>STAR Method:</strong> Situation, Task, Action, Result.',
    constraints: '<li>Focus on data-driven compromise and professional respect.</li>',
    codeTemplates: {
      python: `# Write your response here`,
      javascript: `// Write your response here`,
      java: `// Write your response here`,
      cpp: `// Write your response here`,
    },
  },
  {
    _id: 'q_008', sessionId: 'session_001', phase: 'culture-fit', order: 8,
    questionText: 'Describe a scenario where a critical deliverable was falling behind schedule. What steps did you take?',
    title: '8. Handling Project Delays & Deadlines',
    category: 'Behavioral • Section 3', categoryBadge: 'culture',
    difficulty: 'Standard', points: '100',
    statement: '<p>Describe a scenario where a critical deliverable was falling behind schedule. What steps did you take?</p>',
    example: '<strong>STAR Method:</strong> Focus on scope negotiation and transparent communication.',
    constraints: '<li>Maintain code quality while unblocking launch.</li>',
    codeTemplates: {
      python: `# Write your response here`,
      javascript: `// Write your response here`,
      java: `// Write your response here`,
      cpp: `// Write your response here`,
    },
  },
  {
    _id: 'q_009', sessionId: 'session_001', phase: 'culture-fit', order: 9,
    questionText: 'Have you ever caused a production outage or high-severity incident? What happened and what did you learn?',
    title: '9. System Failure Post-Mortem',
    category: 'Behavioral • Section 3', categoryBadge: 'culture',
    difficulty: 'Medium', points: '100',
    statement: '<p>Have you ever caused a production outage or high-severity incident? What happened and what did you learn?</p>',
    example: '<strong>Blameless Post-Mortem:</strong> Incident response and preventive automation.',
    constraints: '<li>Emphasize blameless culture and automated safeguards.</li>',
    codeTemplates: {
      python: `# Write your response here`,
      javascript: `// Write your response here`,
      java: `// Write your response here`,
      cpp: `// Write your response here`,
    },
  },
  {
    _id: 'q_010', sessionId: 'session_001', phase: 'culture-fit', order: 10,
    questionText: 'How do you evaluate new technologies before introducing them into an engineering team\'s stack?',
    title: '10. Technical Vision & Continuous Growth',
    category: 'Behavioral • Section 3', categoryBadge: 'culture',
    difficulty: 'Standard', points: '100',
    statement: '<p>How do you evaluate new technologies before introducing them into an engineering team\'s stack?</p>',
    example: '<strong>Evaluation Criteria:</strong> Community support, maintainability, team learning curve, performance.',
    constraints: '<li>Balance innovation with long-term code maintenance.</li>',
    codeTemplates: {
      python: `# Write your response here`,
      javascript: `// Write your response here`,
      java: `// Write your response here`,
      cpp: `// Write your response here`,
    },
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// Reports (One for each mock session)
// ─────────────────────────────────────────────────────────────────────────────
export const mockReports: Report[] = [
  {
    _id: 'report_001',
    sessionId: 'session_001',
    overallScore: 92,
    performanceRating: 'Strong Hire',
    summaryText: 'Excellent technical depth in DSA algorithmic logic (3/3 test cases passed) and clean state architecture. Minor opportunity to sharpen edge case handling during serverless state synchronization discussions.',
    swotSummary: {
      strengths: [
        'Optimal O(N) time complexity solution for BST validation algorithm.',
        'Clear architectural explanation of Redis Pub/Sub message distribution.',
      ],
      weaknesses: [
        'Initial hesitation when describing conflict resolution in CRDTs.',
        'Could provide more specific metric numbers for past team achievements.',
      ],
      opportunities: [
        'Practice STAR behavioral structure for executive leadership questions.',
        'Highlight database sharding tradeoffs upfront during system design.',
      ],
      threats: [
        'Long pause (>6s) before addressing distributed consensus question.',
      ],
    },
    perQuestionBreakdown: [
      {
        questionId: 'q_002',
        phase: 'dsa',
        questionTitle: 'Validate Binary Search Tree',
        score: 100,
        feedback: 'Optimal recursive solution using bounds validation. Python code was clean, well-formatted, and handled empty/single-node edge cases correctly.',
        timeSpentSeconds: 760,
        testCasesPassed: '3/3',
        badgeVariant: 'dsa',
      },
      {
        questionId: 'q_004',
        phase: 'project',
        questionTitle: 'WebSocket Distributed Message Bus',
        score: 85,
        feedback: 'Good understanding of pub/sub Redis patterns. Consider mentioning Kafka or AWS SQS for persistent log retention during broker crashes.',
        timeSpentSeconds: 1090,
        badgeVariant: 'project',
      },
    ],
    integrityFlags: [],
    generatedAt: '2026-10-24T11:20:00Z',
  },
  {
    _id: 'report_002',
    sessionId: 'session_002',
    overallScore: 84,
    performanceRating: 'Hire',
    summaryText: 'Solid system design fundamentals. DSA execution was slightly slow but reached the correct logic eventually.',
    swotSummary: {
      strengths: [
        'Strong database design principles.',
        'Excellent communication during system design phase.',
      ],
      weaknesses: [
        'Algorithm execution speed was below average.',
      ],
      opportunities: [
        'Review dynamic programming patterns to improve speed.',
      ],
      threats: [
        'None identified.',
      ],
    },
    perQuestionBreakdown: [
      {
        questionId: 'q_005',
        phase: 'project',
        questionTitle: 'Database Sharding Strategy',
        score: 90,
        feedback: 'Great explanation of consistent hashing.',
        timeSpentSeconds: 900,
        badgeVariant: 'project',
      },
      {
        questionId: 'q_001',
        phase: 'dsa',
        questionTitle: 'Two Sum Algorithm',
        score: 78,
        feedback: 'Correct brute force solution initially, took some prompting to arrive at the hash map approach.',
        timeSpentSeconds: 1200,
        testCasesPassed: '3/3',
        badgeVariant: 'dsa',
      },
    ],
    integrityFlags: [],
    generatedAt: '2026-10-21T15:05:00Z',
  },
  {
    _id: 'report_003',
    sessionId: 'session_003',
    overallScore: 88,
    performanceRating: 'Hire',
    summaryText: 'Great frontend knowledge and behavioral answers. Need to brush up on specific framework internals.',
    swotSummary: {
      strengths: [
        'Clear behavioral answers using the STAR method.',
      ],
      weaknesses: [
        'Struggled slightly with framework-specific rendering questions.',
      ],
      opportunities: [
        'Deep dive into React concurrent features.',
      ],
      threats: [
        'None identified.',
      ],
    },
    perQuestionBreakdown: [
      {
        questionId: 'q_007',
        phase: 'culture-fit',
        questionTitle: 'Conflict Resolution & Team Leadership',
        score: 95,
        feedback: 'Excellent use of STAR method to articulate a complex conflict.',
        timeSpentSeconds: 600,
        badgeVariant: 'culture',
      },
      {
        questionId: 'q_006',
        phase: 'project',
        questionTitle: 'Conflict-Free Replicated Data (CRDTs)',
        score: 82,
        feedback: 'Good high-level understanding but missed some nuance on state-based CRDTs.',
        timeSpentSeconds: 1100,
        badgeVariant: 'project',
      },
    ],
    integrityFlags: [],
    generatedAt: '2026-10-18T11:50:00Z',
  }
];

// ─────────────────────────────────────────────────────────────────────────────
// Bookmarks
// ─────────────────────────────────────────────────────────────────────────────
export const mockBookmarks: Bookmark[] = [
  {
    _id: 'bm_001',
    userId: 'user_001',
    questionId: 'q_003',
    questionTitle: 'LRU Cache Implementation',
    phase: 'dsa',
    difficulty: 'Medium',
    createdAt: '2026-10-24T11:30:00Z',
  },
  {
    _id: 'bm_002',
    userId: 'user_001',
    questionId: 'q_004',
    questionTitle: 'WebSocket scaling architecture',
    phase: 'project',
    difficulty: 'Hard',
    createdAt: '2026-10-21T15:10:00Z',
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// Dashboard Progress Data
// ─────────────────────────────────────────────────────────────────────────────
export const mockProgress: DashboardProgress = {
  sessions: [
    { score: 65, label: 'Session 1' },
    { score: 72, label: 'Session 2' },
    { score: 80, label: 'Session 3' },
    { score: 88, label: 'Session 4' },
    { score: 92, label: 'Session 5' },
  ],
  averageScore: 86,
  streakDays: 12,
  improvementPct: 14,
};

// ─────────────────────────────────────────────────────────────────────────────
// AI Recommendation
// ─────────────────────────────────────────────────────────────────────────────
export const mockAiRecommendation: AiRecommendation = {
  title: 'Focus on Distributed Systems & Edge Cases',
  body: 'Based on your recent mock interviews for Full-Stack Developer roles, your system design scores dipped when discussing state persistence across edge nodes.',
  estimatedMins: 20,
};

// ─────────────────────────────────────────────────────────────────────────────
// Initial Chat Messages (Report Chatbot)
// ─────────────────────────────────────────────────────────────────────────────
export const mockChatInitial: ChatMessage[] = [
  {
    role: 'ai',
    content: 'Great performance! Would you like me to explain how to improve your answer on distributed CRDT conflict resolution?',
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// Activity heatmap seed data
// ─────────────────────────────────────────────────────────────────────────────
export const mockActivityData: Record<string, number> = {
  '2026-01-03': 1, '2026-01-04': 2, '2026-01-07': 3, '2026-01-10': 4, '2026-01-11': 5,
  '2026-01-15': 1, '2026-01-18': 2, '2026-01-19': 3, '2026-01-22': 4, '2026-01-25': 5,
  '2026-02-01': 1, '2026-02-03': 2, '2026-02-05': 3, '2026-02-07': 4, '2026-02-10': 5,
  '2026-02-14': 1, '2026-02-16': 2, '2026-02-19': 3, '2026-02-22': 4, '2026-02-24': 5,
  '2026-03-02': 1, '2026-03-03': 2, '2026-03-05': 3, '2026-03-08': 4, '2026-03-10': 5,
  '2026-03-14': 1, '2026-03-16': 2, '2026-03-18': 3, '2026-03-21': 4, '2026-03-23': 5,
  '2026-04-01': 1, '2026-04-04': 2, '2026-04-07': 3, '2026-04-09': 4, '2026-04-12': 5,
  '2026-04-15': 1, '2026-04-17': 2, '2026-04-20': 3, '2026-04-22': 4, '2026-04-25': 5,
  '2026-05-02': 1, '2026-05-04': 2, '2026-05-06': 3, '2026-05-09': 4, '2026-05-11': 5,
  '2026-05-14': 1, '2026-05-16': 2, '2026-05-18': 3, '2026-05-21': 4, '2026-05-25': 5,
  '2026-06-01': 1, '2026-06-03': 2, '2026-06-05': 3, '2026-06-07': 4, '2026-06-10': 5,
  '2026-07-01': 1, '2026-07-03': 2, '2026-07-07': 3, '2026-07-08': 4, '2026-07-09': 5,
  '2026-07-12': 1, '2026-07-14': 2, '2026-07-15': 3, '2026-07-16': 4, '2026-07-17': 5,
  '2026-07-18': 1, '2026-07-19': 2, '2026-07-20': 3, '2026-07-21': 4, '2026-07-22': 5,
  '2026-07-23': 1, '2026-07-24': 2, '2026-07-25': 3,
};

// Difficulty card options for Test Setup
export const difficultyOptions = [
  { value: 'easy' as const, label: 'Standard', sublabel: 'Mid-level bar', color: '#34d399' },
  { value: 'medium' as const, label: 'Tier 1 Tech', sublabel: 'Stripe / Linear bar', color: '#bef443' },
  { value: 'hard' as const, label: 'FAANG Hard', sublabel: 'Senior / Staff bar', color: '#f472b6' },
];

export const roleOptions: string[] = [
  'Frontend Developer', 'Backend Developer', 'Full-Stack Developer',
  'Software Engineer', 'Data Analyst', 'Data Scientist',
  'ML/AI Engineer', 'DevOps Engineer', 'Mobile Developer',
  'QA/SDET', 'Cybersecurity',
];
