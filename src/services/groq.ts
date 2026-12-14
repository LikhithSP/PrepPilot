import type {
  Profile,
  InterviewQuestion,
  InterviewStyle,
  DepthLevel,
  ProjectItem,
  FocusAreaItem,
  ConversationTurn,
  ExperienceItem,
  AchievementItem,
  RoundCriteriaScore,
  ResumeMistakeItem,
} from './supabase';
import { OA_FALLBACK_BANK, type OACategory, type OAMcqQuestion } from '../data/oaFallbackBank';
import type { CodingDifficulty, CodingLanguage, LeetCodeProblem } from '../data/leetcodeProblems';

export const getGroqApiKey = (): string => {
  const localKey = localStorage.getItem('groq_api_key');
  if (localKey) return localKey;
  return (import.meta.env.VITE_GROQ_API_KEY as string) || '';
};

export const setGroqApiKey = (key: string): void => {
  if (key.trim()) {
    localStorage.setItem('groq_api_key', key.trim());
  } else {
    localStorage.removeItem('groq_api_key');
  }
};

interface GroqMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export type GroqOperation =
  | 'resume_parse'
  | 'question_generation'
  | 'conversational_turn'
  | 'answer_evaluation'
  | 'final_report'
  | 'oa_generation'
  | 'coding_problem'
  | 'coding_evaluation'
  | 'project_analysis'
  | 'project_evaluation'
  | 'chat';

export interface GroqCallMetric {
  operation: GroqOperation;
  model: string;
  durationMs: number;
  timestamp: string;
}

const GROQ_METRIC_LIMIT = 50;
const groqMetricsHistory: GroqCallMetric[] = [];

export const getLastGroqMetric = (): GroqCallMetric | null =>
  groqMetricsHistory.length > 0 ? groqMetricsHistory[groqMetricsHistory.length - 1] : null;

export const getGroqMetricsHistory = (): GroqCallMetric[] => [...groqMetricsHistory];

const GROQ_PRIMARY_MODELS = [
  'openai/gpt-oss-120b',
  'qwen/qwen3.8-27b',
  'openai/gpt-oss-20b',
  'groq/compound',
  'groq/compound-mini',
];

// Helper to call Groq Cloud OpenAI-compatible Chat Completions with model fallback
async function callGroqChat(
  messages: GroqMessage[],
  jsonMode: boolean = false,
  preferredModel?: string,
  operation: GroqOperation = 'chat',
  maxTokens: number = 2048
): Promise<string> {
  const apiKey = getGroqApiKey();
  if (!apiKey) {
    throw new Error('Groq API Key is missing. Please enter your Groq API key in Settings.');
  }

  const modelsToTry = preferredModel
    ? [preferredModel, ...GROQ_PRIMARY_MODELS.filter((m) => m !== preferredModel)]
    : GROQ_PRIMARY_MODELS;

  let lastError: any = null;

  for (const model of modelsToTry) {
    const attemptStart = performance.now();
    try {
      const payload: any = {
        model: model,
        messages: messages,
        temperature: 0.7,
        max_tokens: maxTokens,
      };

      if (jsonMode) {
        payload.response_format = { type: 'json_object' };
      }

      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        let errorDetail = '';
        try {
          const errJson = await response.json();
          errorDetail = errJson?.error?.message || response.statusText;
        } catch {
          errorDetail = response.statusText;
        }
        throw new Error(`Groq API Error (${response.status}) on ${model}: ${errorDetail}`);
      }

      const data = await response.json();
      const reply = data.choices?.[0]?.message?.content || '';
      if (reply) {
        const metric: GroqCallMetric = {
          operation,
          model,
          durationMs: Math.round(performance.now() - attemptStart),
          timestamp: new Date().toISOString(),
        };
        groqMetricsHistory.push(metric);
        if (groqMetricsHistory.length > GROQ_METRIC_LIMIT) {
          groqMetricsHistory.shift();
        }
        console.info('[PrepPilot][Groq]', metric);
        return reply;
      }
    } catch (err: any) {
      console.warn(`Attempt with Groq model ${model} failed:`, err.message);
      lastError = err;
    }
  }

  throw lastError || new Error('Failed to get response from Groq models.');
}

export interface GeneratedQuestionItem {
  question: string;
  depthLevel: DepthLevel;
  category?: 'dsa' | 'project' | 'tech_stack' | 'architecture' | 'behavioral';
}

export const groqService = {
  /**
   * Deep resume parser that extracts:
   * 1. Top skills & technologies
   * 2. Detailed project breakdowns (name, stack, architecture, potential questions)
   * 3. High-priority targeted focus areas & critical gaps (DSA, Tech Stack, Architecture, Project depth)
   */
  deepParseResume: async (
    resumeText: string
  ): Promise<{
    candidateName: string;
    skills: string[];
    experienceLevel: string;
    targetRole: string;
    focusAreas: string[];
    detailedFocusAreas: FocusAreaItem[];
    extractedProjects: ProjectItem[];
    extractedExperience: ExperienceItem[];
    extractedAchievements: AchievementItem[];
    resumeMistakes: ResumeMistakeItem[];
    resumeTips: string[];
  }> => {
    const systemPrompt = `You are an elite Tech Hiring Committee Screener and Principal Staff Engineer at a tier-1 technology company.
Perform a thorough, deep analysis of the provided resume text.

Scrutinize every line, project, past experience, and skill to extract:
0. Candidate Full Name ("candidateName"): Extract the candidate's full name from the header of the resume (e.g., "Likhith S P", "Priya Sharma").
1. Technical and domain skills (distinct technologies, languages, tools, databases).
2. Candidate Experience Level: strictly "Junior" (0-2y), "Mid-Level" (2-5y), "Senior" (5-8y), or "Lead" (8+y).
3. Target Role.
4. Extracted Projects: Every distinct project mentioned. For each:
   - "name": project title
   - "technologies": array of tech used
   - "description": summary of what it does
   - "potentialQuestions": 2 sharp architectural/probing interview questions an interviewer should ask.
5. Extracted Work Experience & Internships: Every past job/internship/role. For each:
   - "company": company / organization name
   - "role": job title
   - "duration": timeframe (e.g. 2023 - 2024)
   - "description": overview of responsibilities
   - "keyContributions": array of specific achievements, metrics, or technical systems built.
6. Extracted Achievements & Accolades: Honors, hackathons, academic awards, publications, certifications, or open-source impact. For each:
   - "title": achievement title
   - "description": brief summary of the accomplishment.
7. High-Priority Focus Areas & Technical Gaps:
   Provide 4 to 6 critical improvement areas. Categorize them into "DSA", "Tech Stack", "Architecture", "Project Gaps", or "Communication".
   Point out exact reasons why the candidate needs improvement in this area and concrete recommended prep.
8. Resume Critique & Mistakes Analysis:
   Analyze flaws, omissions, or anti-patterns in this resume that cause candidate rejections in top-tier tech screening:
   - "resumeMistakes": Array of objects:
     - "issue": clear identification of the mistake (e.g., "Missing quantifiable impact metrics in Project Alpha", "Overly dense skill list without context", "Passive bullet phrasing")
     - "impact": why this hurts the candidate in ATS or recruiter review
     - "suggestion": concrete before/after recommendation to fix it
     - "category": "formatting" | "impact_metrics" | "content" | "technical_depth"
   - "resumeTips": 3 to 5 high-leverage bullet tips to elevate this specific resume to PrepPilot hiring standards.

Return ONLY a JSON object matching this schema:
{
  "candidateName": "Alex Mercer",
  "skills": ["React", "TypeScript", "Node.js", "PostgreSQL", "Docker", "Redis"],
  "experienceLevel": "Junior | Mid-Level | Senior | Lead",
  "targetRole": "Full Stack Engineer",
  "focusAreas": ["DSA: Binary Trees & Graph traversals", "System Architecture: Caching & Partitioning", "Project Deep Dive: Database indexing in Project X"],
  "detailedFocusAreas": [
    {
      "topic": "Data Structures & Algorithms (Trees, Graphs, DP)",
      "category": "DSA",
      "reason": "Resume mentions strong web dev but lacks evidence of algorithmic optimization or complexity analysis.",
      "recommendedPrep": "Practice medium graph BFS/DFS and dynamic programming patterns on LeetCode."
    }
  ],
  "extractedProjects": [
    {
      "name": "Project Alpha",
      "technologies": ["React", "Node.js", "MongoDB"],
      "description": "Real-time analytics dashboard",
      "potentialQuestions": [
        "How did you manage real-time WebSocket connection state across scaled server instances?",
        "Why did you choose MongoDB over a relational database, and how do you handle schema changes?"
      ]
    }
  ],
  "extractedExperience": [
    {
      "company": "Tech Corp",
      "role": "Software Engineering Intern",
      "duration": "June 2023 - Dec 2023",
      "description": "Engineered microservices and API gateways",
      "keyContributions": ["Reduced latency by 28%", "Implemented JWT auth pipeline"]
    }
  ],
  "extractedAchievements": [
    {
      "title": "Hackathon Winner - Smart India Hackathon",
      "description": "Ranked 1st among 500+ teams building an AI triage pipeline."
    }
  ],
  "resumeMistakes": [
    {
      "issue": "Lack of quantitative business metrics in project bullets",
      "impact": "Recruiters cannot gauge engineering scale or real-world user adoption.",
      "suggestion": "Rewrite bullets using the XYZ formula: 'Accomplished [X], as measured by [Y], by doing [Z]'.",
      "category": "impact_metrics"
    }
  ],
  "resumeTips": [
    "Highlight latency, throughput, or memory optimization numbers in your experience section.",
    "Add direct GitHub repository links for your core full stack projects."
  ]
}`;

    const raw = await callGroqChat(
      [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `Resume Content:\n${resumeText.slice(0, 8000)}` },
      ],
      true,
      undefined,
      'resume_parse'
    );

    try {
      const parsed = JSON.parse(raw);
      return {
        candidateName: typeof parsed.candidateName === 'string' ? parsed.candidateName.trim() : '',
        skills: Array.isArray(parsed.skills) ? parsed.skills : [],
        experienceLevel: parsed.experienceLevel || 'Mid-Level',
        targetRole: parsed.targetRole || 'Software Engineer',
        focusAreas: Array.isArray(parsed.focusAreas) ? parsed.focusAreas : [],
        detailedFocusAreas: Array.isArray(parsed.detailedFocusAreas) ? parsed.detailedFocusAreas : [],
        extractedProjects: Array.isArray(parsed.extractedProjects) ? parsed.extractedProjects : [],
        extractedExperience: Array.isArray(parsed.extractedExperience) ? parsed.extractedExperience : [],
        extractedAchievements: Array.isArray(parsed.extractedAchievements) ? parsed.extractedAchievements : [],
        resumeMistakes: Array.isArray(parsed.resumeMistakes) ? parsed.resumeMistakes : [],
        resumeTips: Array.isArray(parsed.resumeTips) ? parsed.resumeTips : [],
      };
    } catch (e) {
      console.error('Failed to parse deep resume JSON:', raw);
      throw new Error('Failed to analyze resume details. Please verify your resume text.');
    }
  },

  /**
   * Generates tailored interview questions with comprehensive syllabus coverage:
   * 1. Data Structures & Algorithms (DSA)
   * 2. Deep Dive into Candidate's Resume Projects
   * 3. Core Tech Stack Internals & Nuances
   * 4. Scalable Architecture & System Design
   */
  generateQuestions: async (
    profile: Profile,
    role: string,
    experienceLevel: string,
    style: InterviewStyle = 'technical',
    count: number = 5
  ): Promise<GeneratedQuestionItem[]> => {
    const projectsList = (profile.extracted_projects || [])
      .map((p) => `- Project: "${p.name}" (Tech: ${p.technologies.join(', ')}) - ${p.description}`)
      .join('\n');

    const experienceList = (profile.extracted_experience || [])
      .map((e) => `- Role at "${e.company}" as "${e.role}" (${e.duration || ''}): ${e.description}. Key contributions: ${e.keyContributions?.join('; ')}`)
      .join('\n');

    const achievementsList = (profile.extracted_achievements || [])
      .map((a) => `- Achievement: "${a.title}" - ${a.description}`)
      .join('\n');

    let roundGuidance = '';
    if (style === 'technical') {
      roundGuidance = `
CRITICAL TECHNICAL ROUND SYLLABUS:
You MUST cover the following pillars across the generated questions:
1. Past Work Experience & Engineering Impact: Probe their actual role/internship experiences from their resume (${experienceList || 'past technical roles'}). Ask about technical challenges faced in production, performance bottlenecks resolved, or team engineering standards.
2. Candidate Resume Projects Deep Dive: Pick a specific project (${projectsList || 'recent full stack projects'}) and drill down into architectural decisions, database choices, error handling, or API design.
3. Candidate Achievements & Technical Accolades: If candidate has notable achievements (${achievementsList || 'awards, hackathons, or standout metrics'}), ask how they tackled that challenge and what technical insight they gained.
4. DSA & Algorithmic Problem Solving: Ask practical coding logic, data structure design, time/space complexity (O(N), trees, graphs, caching, arrays/hashes).
5. Core Tech Stack In-Depth: Pick 2-3 specific technologies from their skills (${profile.skills.slice(0, 6).join(', ')}) and test deep internals (e.g., event loop, memory leaks, indexing, concurrency, DOM diffing).
6. System Architecture & Scalability: Design question or edge-case handling (e.g., rate limiting, caching strategies, horizontal scaling).
`;
    } else if (style === 'gd') {
      roundGuidance = `
GROUP DISCUSSION (GD) ROUND SYLLABUS:
Generate 1 single compelling, contemporary Group Discussion topic commonly asked in modern corporate campus & tech company hiring drives.
Topics can span:
- Artificial Intelligence & Automation: Threat to software jobs or booster of developer productivity?
- Remote Work vs Return to Office: Impact on company innovation and employee well-being.
- Data Privacy vs AI Innovation: Should generative models train on public user data without consent?
- Electric Vehicles & Sustainable Tech: Are green technologies genuinely sustainable today?
- Social Media Algorithms: Freedom of speech vs content moderation and societal polarization.
- Moonlighting in Tech: Ethical violation or legitimate employee freedom?

The question should be formatted clearly as:
"Group Discussion Topic: [Topic Title]. Your Task: In your 5-minute talk, deliver a structured presentation covering: (1) An engaging Introduction defining the core issue, (2) Arguments and examples FOR / supporting the topic, (3) Arguments and counter-examples AGAINST the topic, and (4) A balanced, forward-looking Conclusion."
`;
    } else if (style === 'managerial') {
      roundGuidance = `
MANAGERIAL ROUND SYLLABUS:
You MUST cover:
1. Work Experience & Leadership Impact: Deeply review the candidate's actual work experience (${experienceList || 'past teams and companies'}). Inquire how they handled scope creep, missed deadlines, cross-functional conflicts with designers or product managers, and code review mentoring.
2. Achievements, Recognition & Ownership: Reference candidate achievements (${achievementsList || 'major milestones'}) and ask what drove their success, how they collaborated, and what trade-offs were made.
3. Project Delivery & System Trade-offs: Pick their projects (${projectsList}) and ask how they balanced delivery speed vs technical debt.
`;
    } else if (style === 'leadership') {
      roundGuidance = `
LEADERSHIP & OWNERSHIP ROUND SYLLABUS:
You MUST cover:
1. Strategic Decision Making & Ownership: How the candidate drives ambiguity to clarity, owns end-to-end engineering outcomes, and makes high-stakes technical/product calls.
2. Influence Without Authority & Mentoring: Resolving cross-team disagreements, elevating engineering culture, and growing junior peers.
3. Crisis Management & Post-Mortems: Handling production outages, tight launches, and learning from failures (${experienceList || 'past roles'} / ${projectsList || 'projects'}).
`;
    } else {
      roundGuidance = `
HR & CULTURAL ROUND SYLLABUS:
Focus on company culture fit, career aspirations, workplace motivation, overcoming adversity in work experience, and behavioral STAR scenarios.
`;
    }

    const systemPrompt = `You are a Principal Hiring Leader at a top tech company conducting a mock hiring round for "${role}" (${experienceLevel} level).
Round Type: ${style.toUpperCase()} ROUND.

${roundGuidance}

Generate exactly ${count} realistic, conversational questions distributed across depth levels (low, medium, high).
Return ONLY a JSON object matching this schema:
{
  "questions": [
    {
      "question": "Question text here...",
      "depthLevel": "low" | "medium" | "high",
      "category": "dsa" | "project" | "tech_stack" | "architecture" | "behavioral"
    }
  ]
}`;

    const raw = await callGroqChat(
      [
        { role: 'system', content: systemPrompt },
        {
          role: 'user',
          content: `Generate ${count} ${style} questions for ${role} (${experienceLevel}).
Candidate skills: ${profile.skills.join(', ')}.
Candidate Experience:
${experienceList || 'None specified'}
Candidate Achievements:
${achievementsList || 'None specified'}
Candidate Projects:
${projectsList || 'None specified'}`,
        },
      ],
      true,
      undefined,
      'question_generation'
    );

    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.questions)) {
        return parsed.questions.map((q: any) => ({
          question: q.question || String(q),
          depthLevel: (['low', 'medium', 'high'].includes(q.depthLevel) ? q.depthLevel : 'medium') as DepthLevel,
          category: q.category || 'tech_stack',
        }));
      }
      return [];
    } catch (e) {
      console.error('Failed to parse question generation JSON:', raw);
      throw new Error('Failed to generate interview questions.');
    }
  },

  /**
   * Natural Conversational Turn Generator (Real Human Interviewer Experience):
   * Analyzes candidate's live speech or silence.
   * If candidate pauses/struggles -> says "Take your time, no rush! Consider..."
   * If candidate goes off-topic -> provides a gentle, encouraging hint to bring them back.
   * If candidate gives strong answer -> offers a natural 1-sentence acknowledgment and naturally probes deeper into DSA, project architecture, or trade-offs.
   */
  generateConversationalTurn: async (
    conversationHistory: ConversationTurn[],
    candidateSpokenText: string,
    interviewTopic: string,
    role: string,
    interviewStyle: InterviewStyle = 'technical',
    isCandidateHesitating: boolean = false
  ): Promise<{
    spokenResponse: string;
    category: 'encouragement' | 'hint' | 'question' | 'transition';
    suggestedHint?: string;
  }> => {
    const historyText = conversationHistory
      .slice(-6)
      .map((turn) => `${turn.speaker === 'ai' ? 'Interviewer' : 'Candidate'}: ${turn.text}`)
      .join('\n');

    const systemPrompt = `You are a real, empathetic, yet highly technical Lead Interviewer at a tech company interviewing a candidate for a ${role} position (${interviewStyle} round).
You talk like an authentic human hiring manager—warm, professional, attentive, and natural.

CRITICAL BEHAVIOR GUIDELINES:
1. IF THE CANDIDATE IS HESITATING OR TOOK A PAUSE (isCandidateHesitating is true, or candidate said "uhm", "let me think"):
   - Reassure them naturally: "Take your time, no rush at all!" or "Feel free to talk through your thought process out loud."
   - Give them a small, friendly clue or starting point to get going.

2. IF THE CANDIDATE IS GOING OFF-TOPIC OR WANDERING:
   - Gently guide them back without embarrassing them: "That's an interesting background point! Bringing it back to the core question of how you'd structure [topic], what would your approach be?"

3. IF THE CANDIDATE GAVE AN ANSWER:
   - Acknowledge their point in 1 conversational sentence (e.g. "That makes sense regarding how you separated the services.").
   - Flow naturally into the next question or drill down deeper: "Now, if we scale that to 100,000 concurrent users, what bottlenecks do you foresee?" or "How would you implement the underlying algorithm for that?"

Keep spoken response concise (25-45 words max) so the candidate has room to speak. NEVER sound like a robotic checklist.

Return ONLY a JSON object:
{
  "spokenResponse": "Take your time! If it helps, think about how you'd store the node references in memory.",
  "category": "encouragement | hint | question | transition",
  "suggestedHint": "Optional short hint bullet"
}`;

    const promptMessage = `Recent conversation:
${historyText}

Current Candidate Statement: "${candidateSpokenText || '(Candidate paused or is thinking)'}"
isCandidateHesitating: ${isCandidateHesitating}
Current Topic: ${interviewTopic}

Respond naturally as the human interviewer:`;

    const raw = await callGroqChat(
      [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: promptMessage },
      ],
      true,
      'openai/gpt-oss-120b',
      'conversational_turn'
    );

    try {
      const parsed = JSON.parse(raw);
      return {
        spokenResponse: parsed.spokenResponse || "Take your time, I'm listening. Walk me through your thoughts.",
        category: parsed.category || 'question',
        suggestedHint: parsed.suggestedHint,
      };
    } catch {
      return {
        spokenResponse: "Take your time, no rush! Whenever you're ready, tell me how you'd approach this.",
        category: 'encouragement',
      };
    }
  },

  /**
   * Evaluates individual candidate responses for a question.
   */
  evaluateAnswer: async (
    question: string,
    answer: string,
    role: string,
    style: InterviewStyle = 'technical',
    depthLevel: DepthLevel = 'medium'
  ): Promise<{
    score: number;
    strengths: string;
    weaknesses: string;
    betterAnswer: string;
  }> => {
    const systemPrompt = `You are a Principal Engineer and hiring committee lead assessing a candidate's answer for a ${role} position during a ${style} interview round (${depthLevel} depth level).

Evaluate on:
1. Technical depth and accuracy (DSA, code mechanics, architectural trade-offs).
2. Structure and clarity of spoken communication.
3. Practical problem-solving and handling edge cases.

Return ONLY a JSON object:
{
  "score": 85,
  "strengths": "Detailed breakdown of the time complexity O(N log N) and practical caching.",
  "weaknesses": "Did not address edge case of network timeouts or deadlock prevention.",
  "betterAnswer": "Exemplary 3-4 sentence response."
}`;

    const raw = await callGroqChat(
      [
        { role: 'system', content: systemPrompt },
        {
          role: 'user',
          content: `Question: "${question}"\nCandidate Answer: "${answer || 'No answer provided'}"`,
        },
      ],
      true,
      undefined,
      'answer_evaluation'
    );

    try {
      const parsed = JSON.parse(raw);
      return {
        score: Math.min(100, Math.max(0, Number(parsed.score) || 75)),
        strengths: parsed.strengths || 'Solid foundational understanding.',
        weaknesses: parsed.weaknesses || 'Could elaborate with deeper architectural trade-offs.',
        betterAnswer: parsed.betterAnswer || 'Recommended model response demonstrating mastery.',
      };
    } catch {
      return {
        score: 75,
        strengths: 'Communicated main points clearly.',
        weaknesses: 'Elaborate on edge cases and complexity analysis.',
        betterAnswer: 'Provide a structured STAR-method or complexity-focused explanation.',
      };
    }
  },

  /**
   * Final Comprehensive Hiring Committee Evaluation Report.
   */
  generateFinalReport: async (
    questions: InterviewQuestion[],
    conversationTurns: ConversationTurn[],
    role: string,
    experienceLevel: string,
    style: InterviewStyle = 'technical'
  ): Promise<{
    overallScore: number;
    technicalScore: number;
    communicationScore: number;
    problemSolvingScore: number;
    roundCriteria: RoundCriteriaScore[];
    passed: boolean;
    generalFeedback: string;
  }> => {
    let transcript = '';

    if (conversationTurns && conversationTurns.length > 0) {
      transcript = conversationTurns
        .map((t) => `${t.speaker === 'ai' ? 'Interviewer' : 'Candidate'}: ${t.text}`)
        .join('\n');
    } else {
      transcript = questions
        .map(
          (q, idx) => `
Q${idx + 1} [${q.depth_level || 'medium'}]: ${q.question_text}
Candidate: ${q.user_answer || '(No answer)'}
Score: ${q.score ?? 70}/100
Feedback: ${q.strengths || ''} | ${q.weaknesses || ''}`
        )
        .join('\n');
    }

    let roundCriteriaInstructions = '';
    if (style === 'technical') {
      roundCriteriaInstructions = `
THIS IS A TECHNICAL ROUND EVALUATION ONLY:
Do NOT focus on general HR policies. Your entire evaluation must revolve strictly around TECHNICAL COMPETENCE for ${role}:
Produce 4 specific criteria scores (0-100):
1. "DSA & Algorithmic Problem Solving": Runtime complexity, code design, data structure selection.
2. "Core Tech Stack & Framework Internals": In-depth understanding of candidate's stated libraries/technologies.
3. "System Architecture & Scalability": Scalable patterns, caching, concurrency, database design.
4. "Resume Projects & Practical Experience": Depth of implementation in their past projects and work experience.
`;
    } else if (style === 'gd') {
      roundCriteriaInstructions = `
THIS IS A GROUP DISCUSSION (GD) ROUND EVALUATION ONLY:
The candidate was given a contemporary GD topic and asked to speak for 5 minutes covering:
(1) Introduction defining the problem,
(2) Points FOR the topic with concrete examples,
(3) Points AGAINST the topic with counter-arguments,
(4) A balanced Conclusion.

Evaluate purely based on COMMUNICATION, TOPIC KNOWLEDGE, CRITICAL THINKING, and 5-MINUTE STRUCTURED DELIVERY.
Produce 4 specific criteria scores (0-100):
1. "Communication & Spoken Articulation": Fluency, confidence, vocal clarity, tone, conciseness.
2. "Topic Knowledge & Depth of Content": Understanding of facts, contemporary issues, statistics, and real-world examples.
3. "Analytical Thinking & Bilateral Argumentation": Quality of points FOR and points AGAINST the topic, logical coherence.
4. "Structured 5-Minute Delivery & Conclusion": Completeness of Introduction, Body arguments, time utilization, and crisp Conclusion.
`;
    } else if (style === 'managerial') {
      roundCriteriaInstructions = `
THIS IS A MANAGERIAL ROUND EVALUATION ONLY:
Do NOT focus on coding syntax or syntax questions. Your entire evaluation must revolve strictly around MANAGERIAL & LEADERSHIP COMPETENCE:
Produce 4 specific criteria scores (0-100):
1. "Engineering Ownership & Accountability": Handling delivery, missed deadlines, scope creep.
2. "Cross-Functional Collaboration & Conflict": Resolving disagreements with product managers, QA, or peers.
3. "Technical Trade-offs & Architecture Decision Making": Balancing speed vs technical debt.
4. "Mentorship & Team Impact": Code reviews, elevating team standards, leadership.
`;
    } else if (style === 'leadership') {
      roundCriteriaInstructions = `
THIS IS A LEADERSHIP ROUND EVALUATION ONLY:
Evaluate strictly around ENGINEERING LEADERSHIP, OWNERSHIP, AND INFLUENCE:
Produce 4 specific criteria scores (0-100):
1. "Strategic Vision & Ambiguity Navigation": Driving unclear problems to structured execution.
2. "Ownership & High-Stakes Execution": Accountability under pressure, outage/deadline handling.
3. "Influence & Stakeholder Alignment": Aligning cross-functional teams without formal authority.
4. "Coaching & Culture Impact": Elevating peers, blameless post-mortems, engineering bar.
`;
    } else {
      roundCriteriaInstructions = `
THIS IS AN HR & CULTURAL ROUND EVALUATION ONLY:
Do NOT focus on deep technical code architecture. Your entire evaluation must revolve strictly around HR & CULTURAL READINESS:
Produce 4 specific criteria scores (0-100):
1. "Cultural Fit & Company Values": Integrity, team spirit, workplace mindset.
2. "Communication Articulation & Professionalism": Clarity, structured expression, active listening.
3. "Career Vision & Motivation": Genuine interest in the company and role, ambition.
4. "Behavioral Adaptability & Stress Handling": STAR scenario responses, overcoming adversity.
`;
    }

    const systemPrompt = `You are the Lead Hiring Director evaluating a student's mock company interview for ${role} (${experienceLevel} level, ${style.toUpperCase()} ROUND).
${roundCriteriaInstructions}

IMPORTANT: The summary, feedback, strengths, and areas for improvement MUST ONLY discuss criteria relevant to this ${style} round.

Return ONLY a JSON object matching this schema:
{
  "overallScore": 84,
  "technicalScore": 86,
  "communicationScore": 80,
  "problemSolvingScore": 85,
  "roundCriteria": [
    {
      "name": "Criteria Name",
      "score": 85,
      "description": "Short 1-sentence assessment of their performance in this specific area."
    }
  ],
  "passed": true,
  "generalFeedback": "${style.toUpperCase()} Round Executive Summary:\\n...\\n\\nKey Strengths in this Round:\\n- ...\\n\\nCritical Areas for Improvement in this Round:\\n- ...\\n\\nTargeted Preparation Tips:\\n- ..."
}`;

    const raw = await callGroqChat(
      [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `Interview Transcript (${style} round):\n${transcript}` },
      ],
      true,
      undefined,
      'final_report'
    );

    try {
      const parsed = JSON.parse(raw);
      const overall = Math.min(100, Math.max(0, Number(parsed.overallScore) || 75));
      const tech = Math.min(100, Math.max(0, Number(parsed.technicalScore) || overall));
      const comm = Math.min(100, Math.max(0, Number(parsed.communicationScore) || overall));
      const prob = Math.min(100, Math.max(0, Number(parsed.problemSolvingScore) || overall));
      const passed = typeof parsed.passed === 'boolean' ? parsed.passed : overall >= 70;
      const criteria: RoundCriteriaScore[] = Array.isArray(parsed.roundCriteria)
        ? parsed.roundCriteria
        : [];

      return {
        overallScore: overall,
        technicalScore: tech,
        communicationScore: comm,
        problemSolvingScore: prob,
        roundCriteria: criteria,
        passed: passed,
        generalFeedback: parsed.generalFeedback || `${style} round evaluation completed.`,
      };
    } catch {
      return {
        overallScore: 78,
        technicalScore: 80,
        communicationScore: 76,
        problemSolvingScore: 78,
        roundCriteria: [
          { name: 'Core Round Competency', score: 78, description: 'Demonstrated solid understanding of round requirements.' },
          { name: 'Problem Solving & Clarity', score: 80, description: 'Addressed prompts directly with structured reasoning.' }
        ],
        passed: true,
        generalFeedback:
          `Candidate performed well in this ${style} round. Focus on deepening real-world trade-offs in future sessions.`,
      };
    }
  },

  /**
   * Generates a 40-question Online Assessment (OA) across Aptitude (Quant, Logical, Verbal)
   * and CS Fundamentals (OOPS, DBMS, OS, Computer Networks) in 4 parallel batches.
   */
  generateOAMcqs: async (): Promise<OAMcqQuestion[]> => {
    const batchSpecs: { label: string; distribution: string; allowed: OACategory[] }[] = [
      {
        label: 'Quant & Logical A',
        distribution: '6 "Quantitative Aptitude" (percentages, time-work, speed-distance, probability, profit-loss, averages) and 4 "Logical Reasoning" (number series, syllogisms, coding-decoding, direction/blood relations)',
        allowed: ['Quantitative Aptitude', 'Logical Reasoning'],
      },
      {
        label: 'Verbal & Aptitude B',
        distribution: '6 "Verbal Ability" (synonyms, antonyms, grammar correction, sentence completion, idioms) and 2 "Logical Reasoning" and 2 "Quantitative Aptitude"',
        allowed: ['Verbal Ability', 'Logical Reasoning', 'Quantitative Aptitude'],
      },
      {
        label: 'OOPS & DBMS',
        distribution: '5 "OOPS" (polymorphism, inheritance, SOLID, virtual functions, interfaces vs abstract classes) and 5 "DBMS" (normalization, ACID, B+ tree indexing, SQL joins/HAVING, isolation levels)',
        allowed: ['OOPS', 'DBMS'],
      },
      {
        label: 'OS & Computer Networks',
        distribution: '5 "OS" (deadlocks, paging/thrashing, CPU scheduling, semaphores, TLB/virtual memory) and 5 "Computer Networks" (OSI/TCP-IP, TCP 3-way handshake, HTTP status codes, DNS, ARP/subnetting)',
        allowed: ['OS', 'Computer Networks'],
      },
    ];

    const fetchBatch = async (
      spec: { label: string; distribution: string; allowed: OACategory[] },
      batchIdx: number
    ): Promise<OAMcqQuestion[]> => {
      try {
        const raw = await callGroqChat(
          [
            {
              role: 'system',
              content: `You generate accurate, unambiguous software engineering Online Assessment (OA) multiple-choice questions.
Return ONLY valid JSON:
{
  "questions": [
    {
      "category": "${spec.allowed.join(' | ')}",
      "question": "Clear concise question",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctIndex": 0,
      "explanation": "Brief 1-sentence explanation"
    }
  ]
}`,
            },
            {
              role: 'user',
              content: `Generate exactly 10 unique multiple-choice questions with distribution: ${spec.distribution}. Each must have exactly 4 options and a valid correctIndex (0-3).`,
            },
          ],
          true,
          undefined,
          'oa_generation',
          4096
        );

        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed.questions)) return [];

        return parsed.questions
          .filter(
            (q: any) =>
              q &&
              typeof q.question === 'string' &&
              Array.isArray(q.options) &&
              q.options.length === 4 &&
              typeof q.correctIndex === 'number' &&
              q.correctIndex >= 0 &&
              q.correctIndex <= 3
          )
          .slice(0, 10)
          .map((q: any, idx: number): OAMcqQuestion => {
            const cat = spec.allowed.includes(q.category) ? q.category : spec.allowed[0];
            return {
              id: `oa-ai-${batchIdx}-${idx}-${crypto.randomUUID().slice(0, 6)}`,
              category: cat,
              question: q.question.trim(),
              options: [
                String(q.options[0]),
                String(q.options[1]),
                String(q.options[2]),
                String(q.options[3]),
              ],
              correctIndex: q.correctIndex,
              explanation: typeof q.explanation === 'string' ? q.explanation : 'Review core concept.',
            };
          });
      } catch (err) {
        console.warn(`OA batch "${spec.label}" failed, will fill from fallback bank:`, err);
        return [];
      }
    };

    const batchResults = await Promise.all(batchSpecs.map((spec, idx) => fetchBatch(spec, idx)));
    const combined: OAMcqQuestion[] = [];
    const seen = new Set<string>();

    for (const batch of batchResults) {
      for (const q of batch) {
        const key = q.question.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          combined.push(q);
        }
      }
    }

    for (const fallbackQ of OA_FALLBACK_BANK) {
      if (combined.length >= 40) break;
      const key = fallbackQ.question.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        combined.push(fallbackQ);
      }
    }

    return combined.slice(0, 40);
  },

  /**
   * Generates a fresh LeetCode-style coding problem for the chosen difficulty.
   */
  generateCodingProblem: async (difficulty: CodingDifficulty): Promise<LeetCodeProblem> => {
    const raw = await callGroqChat(
      [
        {
          role: 'system',
          content: `You are an expert DSA problem setter creating authentic LeetCode-style coding problems.
Return ONLY valid JSON matching this schema:
{
  "title": "Problem Title",
  "tags": ["Array", "Hash Table"],
  "description": "Clear problem statement with input/output expectations.",
  "examples": [
    { "input": "nums = [1,2,3]", "output": "6", "explanation": "Optional brief explanation" }
  ],
  "constraints": ["1 <= nums.length <= 10^5"],
  "functionName": "solve",
  "starterCode": {
    "javascript": "function solve(...) {\\n  \\n}",
    "typescript": "function solve(...): ... {\\n  \\n}",
    "python": "class Solution:\\n    def solve(self, ...):\\n        pass",
    "java": "class Solution {\\n    public ... solve(...) {\\n        \\n    }\\n}",
    "cpp": "class Solution {\\npublic:\\n    ... solve(...) {\\n        \\n    }\\n};"
  }
}`,
        },
        {
          role: 'user',
          content: `Create 1 original or classic ${difficulty}-level LeetCode algorithmic coding problem suitable for a 30-minute technical interview.`,
        },
      ],
      true,
      undefined,
      'coding_problem',
      3072
    );

    const parsed = JSON.parse(raw);
    const fn = typeof parsed.functionName === 'string' && parsed.functionName ? parsed.functionName : 'solve';
    return {
      id: `ai-${Date.now()}`,
      leetcodeNumber: Math.floor(100 + Math.random() * 1900),
      title: parsed.title || `${difficulty} Coding Challenge`,
      difficulty,
      tags: Array.isArray(parsed.tags) ? parsed.tags : ['Algorithms'],
      description: parsed.description || 'Solve the problem efficiently.',
      examples: Array.isArray(parsed.examples) ? parsed.examples : [],
      constraints: Array.isArray(parsed.constraints) ? parsed.constraints : [],
      functionName: fn,
      starterCode: {
        javascript: parsed.starterCode?.javascript || `function ${fn}() {\n  \n}`,
        typescript: parsed.starterCode?.typescript || `function ${fn}(): any {\n  \n}`,
        python: parsed.starterCode?.python || `class Solution:\n    def ${fn}(self):\n        pass`,
        java: parsed.starterCode?.java || `class Solution {\n    public void ${fn}() {\n    }\n}`,
        cpp: parsed.starterCode?.cpp || `class Solution {\npublic:\n    void ${fn}() {\n    }\n};`,
      },
    };
  },

  /**
   * Evaluates a user's code submission against problem requirements & examples.
   */
  evaluateCodingSolution: async (
    problem: LeetCodeProblem,
    language: CodingLanguage,
    code: string,
    localRunSummary?: string
  ): Promise<{
    passed: boolean;
    score: number;
    timeComplexity: string;
    spaceComplexity: string;
    testOutcomes: { caseName: string; passed: boolean; details: string }[];
    feedback: string;
    optimalApproach: string;
  }> => {
    const raw = await callGroqChat(
      [
        {
          role: 'system',
          content: `You are a Principal Software Engineer grading a live technical coding interview submission.
Analyze syntax, correctness against examples and edge cases, time complexity, and space complexity.
Return ONLY valid JSON:
{
  "passed": true,
  "score": 88,
  "timeComplexity": "O(n)",
  "spaceComplexity": "O(n)",
  "testOutcomes": [
    { "caseName": "Example 1", "passed": true, "details": "Returns expected output [0, 1]" }
  ],
  "feedback": "Concise review of correctness, edge cases, and code clarity.",
  "optimalApproach": "Brief explanation of the optimal algorithm and complexity."
}`,
        },
        {
          role: 'user',
          content: `Problem: ${problem.title} (${problem.difficulty})
Description: ${problem.description}
Examples: ${JSON.stringify(problem.examples)}
Constraints: ${problem.constraints.join('; ')}
Language: ${language}
${localRunSummary ? `In-browser JS test runner output:\n${localRunSummary}\n` : ''}
Candidate Code:
\`\`\`${language}
${code}
\`\`\``,
        },
      ],
      true,
      undefined,
      'coding_evaluation',
      2500
    );

    const parsed = JSON.parse(raw);
    return {
      passed: Boolean(parsed.passed),
      score: Math.min(100, Math.max(0, Number(parsed.score) || 0)),
      timeComplexity: parsed.timeComplexity || 'Unknown',
      spaceComplexity: parsed.spaceComplexity || 'Unknown',
      testOutcomes: Array.isArray(parsed.testOutcomes) ? parsed.testOutcomes : [],
      feedback: parsed.feedback || 'Code evaluated.',
      optimalApproach: parsed.optimalApproach || 'Consider hash map, two pointers, or DP optimizations.',
    };
  },

  /**
   * Analyzes a GitHub repo summary / README / txt / md project description
   * and produces a concise brief + 5 tailored interviewer questions.
   */
  analyzeProjectInput: async (
    projectContent: string,
    sourceLabel: string
  ): Promise<{
    projectName: string;
    techStack: string[];
    summary: string;
    questions: string[];
  }> => {
    const raw = await callGroqChat(
      [
        {
          role: 'system',
          content: `You are a Senior Engineering Interviewer preparing to interview a candidate on one of their software projects.
Read the project documentation/repo context and extract:
1. Project name
2. Core tech stack
3. Concise 2-3 sentence summary of what the project does & its architecture
4. Exactly 5 realistic, progressively deeper interview questions to help the candidate practice explaining and defending this project:
   - Q1: Elevator pitch & overall architecture
   - Q2: Key technical design or database/API choice
   - Q3: Deep dive into a core feature or algorithm in the project
   - Q4: Hardest bug, edge case, or performance bottleneck
   - Q5: Scalability, testing, or future improvements

Return ONLY valid JSON:
{
  "projectName": "Project Name",
  "techStack": ["React", "Node.js"],
  "summary": "2-3 sentence overview",
  "questions": ["Q1...", "Q2...", "Q3...", "Q4...", "Q5..."]
}`,
        },
        {
          role: 'user',
          content: `Source: ${sourceLabel}\n\nProject Material:\n${projectContent.slice(0, 10000)}`,
        },
      ],
      true,
      undefined,
      'project_analysis',
      2048
    );

    const parsed = JSON.parse(raw);
    return {
      projectName: parsed.projectName || sourceLabel || 'Your Project',
      techStack: Array.isArray(parsed.techStack) ? parsed.techStack : [],
      summary: parsed.summary || 'Project analyzed and ready for Q&A practice.',
      questions:
        Array.isArray(parsed.questions) && parsed.questions.length > 0
          ? parsed.questions.slice(0, 5)
          : [
              'Give me a 60-second overview of this project and the problem it solves.',
              'Walk me through the architecture and why you chose this tech stack.',
              'What was the trickiest technical challenge or bug you solved here?',
              'How did you handle edge cases, errors, or data persistence?',
              'If traffic grew 100x tomorrow, what would break first and how would you scale it?',
            ],
    };
  },

  /**
   * Grades a candidate's explanation of their project and coaches them on how to say it better.
   */
  evaluateProjectAnswer: async (
    projectName: string,
    projectSummary: string,
    question: string,
    answer: string
  ): Promise<{
    marks: number;
    strengths: string;
    gaps: string;
    betterAnswer: string;
  }> => {
    const raw = await callGroqChat(
      [
        {
          role: 'system',
          content: `You are an interview coach grading how well a candidate explains their own project.
Score their answer from 0 to 10 (integer) based on clarity, technical specificity, ownership ("I built..." vs vague claims), and trade-off reasoning.
Return ONLY valid JSON:
{
  "marks": 8,
  "strengths": "What they explained clearly",
  "gaps": "Specific technical detail, metric, or trade-off they missed",
  "betterAnswer": "A crisp 3-4 sentence model spoken answer they can learn from"
}`,
        },
        {
          role: 'user',
          content: `Project: ${projectName}
Context: ${projectSummary}
Interviewer Question: ${question}
Candidate Answer: ${answer || '(No answer provided)'}`,
        },
      ],
      true,
      undefined,
      'project_evaluation',
      1500
    );

    const parsed = JSON.parse(raw);
    return {
      marks: Math.min(10, Math.max(0, Math.round(Number(parsed.marks) || 0))),
      strengths: parsed.strengths || 'Clear high-level explanation.',
      gaps: parsed.gaps || 'Add concrete architecture details, metrics, and trade-offs.',
      betterAnswer: parsed.betterAnswer || 'Structure your answer around problem, architecture choice, implementation detail, and measurable outcome.',
    };
  },
};
