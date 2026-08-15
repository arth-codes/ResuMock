const { GoogleGenerativeAI } = require('@google/generative-ai');

/**
 * Parses raw text extracted from a resume into structured JSON (projects, skills, experience) using Gemini AI
 */
exports.parseResumeText = async (rawText) => {
  const apiKey = process.env.GEMINI_API_KEY;
  
  // Fallback structure if API key is not configured yet during dev/testing
  if (!apiKey) {
    return {
      projects: [],
      skills: ['JavaScript', 'Node.js'],
      experience: [],
    };
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  // # Use gemini-1.5-flash for cost efficiency and fast response times
  const model = genAI.getGenerativeModel({
    model: 'gemini-1.5-flash',
    generationConfig: { responseMimeType: 'application/json' },
  });

  const prompt = `You are a resume parser. Extract structured details from the following resume text and return ONLY a JSON object.

Exact JSON structure required:
{
  "projects": [{ "title": "...", "description": "...", "technologies": [] }],
  "skills": ["..."],
  "experience": [{ "role": "...", "company": "...", "duration": "...", "description": "..." }]
}

Resume Text:
${rawText}`;

  const result = await model.generateContent(prompt);
  const responseText = result.response.text();
  
  // Clean markdown backticks if returned before parsing
  const cleanJson = responseText.replace(/^```json\s*|\s*```$/g, '').trim();
  return JSON.parse(cleanJson);
};

/**
 * Generates structured interview questions (DSA, project, culture-fit) and infers difficulty from company name
 */
exports.generateQuestions = async (resumeParsedData, role, targetCompany) => {
  const apiKey = process.env.GEMINI_API_KEY;

  // Fallback mock questions if Gemini API key is missing during local test runs
  if (!apiKey) {
    return {
      difficulty: 'medium',
      questions: [
        { phase: 'dsa', questionText: 'Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.', rubric: 'Check for O(N) hash map solution and edge cases with empty arrays.' },
        { phase: 'dsa', questionText: 'Reverse a singly linked list in-place.', rubric: 'Evaluates pointer manipulation and null-head checks.' },
        { phase: 'project', questionText: `Based on your resume, describe the architecture of your main project and how it relates to ${role}.`, rubric: 'Evaluates system design reasoning and communication clarity.' },
        { phase: 'project', questionText: 'Walk me through a performance bottleneck you encountered in your projects and how you optimized it.', rubric: 'Evaluates technical depth, profiling tools used, and metrics measured.' },
        { phase: 'project', questionText: 'How did you handle database schema changes or state synchronization in your work?', rubric: 'Evaluates data management and migration practices.' },
        { phase: 'culture-fit', questionText: `Why do you want to join ${targetCompany} as a ${role}?`, rubric: 'Evaluates candidate motivation and alignment with company mission.' },
        { phase: 'culture-fit', questionText: 'Describe a situation where you had a disagreement with a team member on a technical decision.', rubric: 'Evaluates conflict resolution, professional empathy, and teamwork.' }
      ]
    };
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: 'gemini-1.5-flash',
    generationConfig: { responseMimeType: 'application/json' },
  });

  // # Single prompt infers company difficulty (easy/medium/hard) AND generates questions to minimize latency and API quota usage
  const prompt = `You are an expert technical interviewer preparing a custom interview session.
Target Role: ${role}
Target Company: ${targetCompany}
Candidate Resume Data: ${JSON.stringify(resumeParsedData || {})}

Tasks:
1. Infer difficulty level ('easy', 'medium', or 'hard') based on target company standards.
2. Generate ~10 questions matching these exact counts:
   - 2-3 DSA / Coding questions (phase: "dsa")
   - 3-4 Project-specific questions grounded in candidate resume (phase: "project")
   - 2-3 Culture-fit questions (phase: "culture-fit")

Return ONLY a valid JSON object matching this exact schema:
{
  "difficulty": "easy" | "medium" | "hard",
  "questions": [
    {
      "phase": "dsa" | "project" | "culture-fit",
      "questionText": "Question string",
      "rubric": "1-2 sentences on what a strong answer covers"
    }
  ]
}`;

  const result = await model.generateContent(prompt);
  const responseText = result.response.text();
  const cleanJson = responseText.replace(/^```json\s*|\s*```$/g, '').trim();
  return JSON.parse(cleanJson);
};
