const { GoogleGenerativeAI } = require('@google/generative-ai');
const apiKey = process.env.GEMINI_API_KEY;
const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;
const model = genAI ? genAI.getGenerativeModel({
  model: 'gemini-3.5-flash',
  generationConfig: { responseMimeType: 'application/json' },
}) : null;

/**
 * Parses raw text extracted from a resume into structured JSON (projects, skills, experience) using Gemini AI
 */
exports.parseResumeText = async (rawText) => {
  if (!model) {
    return {
      projects: [],
      skills: ['JavaScript', 'Node.js'],
      experience: [],
    };
  }

  const truncatedText = (rawText || '').substring(0, 10000);

  const prompt = `You are a resume parser. Extract structured details from the following resume text and return ONLY a JSON object.

Exact JSON structure required:
{
  "projects": [{ "title": "...", "description": "...", "technologies": [] }],
  "skills": ["..."],
  "experience": [{ "role": "...", "company": "...", "duration": "...", "description": "..." }]
}

Resume Text:
${truncatedText}`;

  const result = await model.generateContent(prompt);
  const responseText = result.response.text();

  try {
    const cleanJson = responseText.replace(/^```json\s*|\s*```$/g, '').trim();
    const parsed = JSON.parse(cleanJson);
    if (parsed && typeof parsed === 'object') return parsed;
    throw new Error('Unexpected AI response shape');
  } catch {
    return { projects: [], skills: [], experience: [], rawText: truncatedText };
  }
};

/**
 * Generates structured interview questions (DSA, project, culture-fit) and infers difficulty from company name
 */
exports.generateQuestions = async (resumeParsedData, role, targetCompany) => {
  if (!model) {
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

  // # Build a compact resume summary (skills + project titles + role/company pairs).
  // # Sending the full parsed object bloats the prompt and slows generation; quality
  // # is unaffected because question generation only needs this surface-level context.
  const buildResumeSummary = (data = {}) => {
    const skills = Array.isArray(data.skills) ? data.skills.slice(0, 15) : [];
    const projects = (Array.isArray(data.projects) ? data.projects : [])
      .map((p) => {
        if (typeof p === 'string') return p;
        return p && p.title ? p.title : '';
      })
      .filter(Boolean)
      .slice(0, 8);
    const experience = (Array.isArray(data.experience) ? data.experience : [])
      .map((e) => {
        if (typeof e === 'string') return e;
        return e && (e.role || e.company) ? `${e.role || ''} @ ${e.company || ''}`.trim() : '';
      })
      .filter(Boolean)
      .slice(0, 6);
    return JSON.stringify({ skills, projects, experience });
  };

  const resumeSummary = buildResumeSummary(resumeParsedData);

  // # Single prompt infers company difficulty (easy/medium/hard) AND generates questions to minimize latency and API quota usage
  const prompt = `You are an expert technical interviewer preparing a custom interview session.
Target Role: ${role}
Target Company: ${targetCompany}
Candidate Resume Summary: ${resumeSummary}

Tasks:
1. Infer difficulty level ('easy', 'medium', or 'hard') based on target company standards.
2. Generate ~10 questions matching these exact counts:
   - 2-3 DSA / Coding questions (phase: "dsa")
   - 3-4 Project-specific questions grounded in candidate resume (phase: "project")
   - 2-3 Culture-fit questions (phase: "culture-fit")
3. For EVERY DSA question, include 2-4 test cases as stdin/stdout pairs. The "input"
   value is everything the candidate program reads from standard input (values on separate
   lines). The "expectedOutput" value is the exact text a correct solution must print to
   standard output. Keep the programs simple: read input, compute, print the output.

Return ONLY a valid JSON object matching this exact schema:
{
  "difficulty": "easy" | "medium" | "hard",
  "questions": [
    {
      "phase": "dsa" | "project" | "culture-fit",
      "questionText": "Question string",
      "rubric": "1-2 sentences on what a strong answer covers",
      "testCases": [
        { "input": "sample input for the candidate program", "expectedOutput": "exact expected output" }
      ]
    }
  ]
}
Only DSA questions need the "testCases" key; omit it for project and culture-fit questions.`;

  const result = await model.generateContent(prompt);
  const responseText = result.response.text();
  const cleanJson = responseText.replace(/^```json\s*|\s*```$/g, '').trim();
  return JSON.parse(cleanJson);
};

/**
 * Grades a single phase's questions, answers, and Judge0 results (for DSA only)
 */
exports.gradePhase = async (phase, questions, answers) => {
  if (!model) {
    return {
      phase,
      questions: questions.map((q) => {
        const ans = answers.find((a) => a.questionId.toString() === q._id.toString());
        const passedCount = ans?.judge0Result?.passed ?? 0;
        return {
          questionId: q._id.toString(),
          score: ans ? 85 : 0,
          feedback: ans ? `Mock feedback for question: ${q.questionText.substring(0, 30)}...` : 'No answer provided.',
          testCasesPassed: phase === 'dsa' ? passedCount : null,
        };
      }),
    };
  }

  const questionAnswerPairs = questions.map((q) => {
    const ans = answers.find((a) => a.questionId.toString() === q._id.toString());
    const item = {
      questionId: q._id.toString(),
      questionText: q.questionText,
      rubric: q.rubric || '',
      submittedText: ans ? ans.submittedText : '',
    };
    if (phase === 'dsa' && ans && ans.judge0Result) {
      item.judge0Result = {
        passed: ans.judge0Result.passed,
        total: ans.judge0Result.total,
        status: ans.judge0Result.status,
      };
    }
    return item;
  });

  const prompt = `You are an expert technical interviewer grading candidate answers for the "${phase}" phase of an interview.
You are given a list of questions, their grading rubrics, the candidate's submitted answers, and (for DSA coding questions) the Judge0 execution results.

Your task is to grade each question on a scale of 0 to 100 based on its rubric and answer quality.
If no answer was provided for a question, set the score to 0 and indicate that no answer was provided in the feedback.
For the "dsa" phase, you MUST also output the number of test cases passed.

Return ONLY a valid JSON object matching this exact schema:
{
  "phase": "${phase}",
  "questions": [
    {
      "questionId": "string",
      "score": number,
      "feedback": "string",
      "testCasesPassed": number or null
    }
  ]
}

Input Data:
${JSON.stringify(questionAnswerPairs, null, 2)}`;

  const result = await model.generateContent(prompt);
  const responseText = result.response.text();
  const cleanJson = responseText.replace(/^```json\s*|\s*```$/g, '').trim();
  return JSON.parse(cleanJson);
};

/**
 * Generates SWOT analysis, performance rating, and summary text using the phase grades
 */
exports.generateSwotSummary = async (role, targetCompany, phaseGradesWithQuestions) => {
  if (!model) {
    return {
      performanceRating: 'Strong Hire',
      summaryText: 'Candidate demonstrated strong problem solving skills and architectural understanding.',
      swotSummary: {
        strengths: ['Strong programming logic', 'Good architectural choices'],
        weaknesses: ['Minor syntax issues', 'Lacked clear time constraints awareness'],
        opportunities: ['Improve testing coverage', 'Explain tradeoffs upfront'],
        threats: ['Struggled with concurrency questions'],
      },
    };
  }

  const prompt = `You are a senior technical evaluator. Based on the candidate's performance across three phases (DSA, Project-Specific, Culture-Fit) for the target role: "${role}" at target company: "${targetCompany}", generate a SWOT analysis, a performance rating, and an overall summary text.

Phase Grades Data:
${JSON.stringify(phaseGradesWithQuestions, null, 2)}

Provide:
1. "performanceRating": A short rating string (e.g. "Strong Hire", "Hire", "No Hire", etc.)
2. "summaryText": A 2-3 sentence overview summarizing their overall performance.
3. "swotSummary": An object with strengths (array of strings), weaknesses (array of strings), opportunities (array of strings), threats (array of strings).

Return ONLY a valid JSON object matching this exact schema:
{
  "performanceRating": "string",
  "summaryText": "string",
  "swotSummary": {
    "strengths": ["string"],
    "weaknesses": ["string"],
    "opportunities": ["string"],
    "threats": ["string"]
  }
}`;

  const result = await model.generateContent(prompt);
  const responseText = result.response.text();
  const cleanJson = responseText.replace(/^```json\s*|\s*```$/g, '').trim();
  return JSON.parse(cleanJson);
};

/**
 * Chat bot follow up for a specific question, answer, and its AI feedback
 */
exports.chatFollowUp = async (questionText, submittedAnswer, aiFeedback, userMessage) => {
  if (!model) {
    return {
      reply: `Mock reply to: "${userMessage}". Since you got feedback: "${aiFeedback}", try to focus on improving performance.`
    };
  }

  // # Targeted prompt includes only specific question details to minimize input tokens/cost
  const prompt = `You are an expert technical interviewer conducting a post-interview debrief.
A candidate is asking a follow-up question about a specific interview question and the feedback they received.

Context:
- Interview Question: "${questionText}"
- Candidate's Answer: "${submittedAnswer}"
- Evaluator's Feedback: "${aiFeedback}"

Candidate's Message:
"${userMessage}"

Provide a constructive, professional, and helpful response addressing the candidate's query. Suggest how they can improve or explain why their answer got the feedback it did.

Formatting rules for your reply (the "reply" value):
- Structure long answers with clear markdown headings (## and ###) and short paragraphs.
- Use bullet or numbered lists for steps, trade-offs, or key takeaways.
- Wrap any code snippets in fenced code blocks with a language tag, e.g. \`\`\`python.
- Use markdown tables when comparing scenarios (e.g. approach comparison).
- Use bold text for the most important phrase of each section only.
- Keep paragraphs short (max 2-3 sentences each) and insert blank lines between blocks.
- Never emit raw JSON or code fences around the whole reply.

Return ONLY a valid JSON object matching this exact schema:
{
  "reply": "Your markdown-formatted response string"
}`;

  const result = await model.generateContent(prompt);
  const responseText = result.response.text();
  const cleanJson = responseText.replace(/^```json\s*|\s*```$/g, '').trim();
  return JSON.parse(cleanJson);
};


