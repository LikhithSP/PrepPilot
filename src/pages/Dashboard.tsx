import React, { useState, useEffect } from 'react';
import type {
  Profile,
  Interview,
  InterviewStyle,
  OAAssessmentResult,
  CodingAttemptResult,
  ProjectSessionResult,
} from '../services/supabase';
import { db } from '../services/supabase';
import { groqService, getGroqApiKey, setGroqApiKey } from '../services/groq';
import { parsePdf } from '../utils/pdfParser';
import interviewHeroImg from '../assets/interview-illustration.png';
import {
  Upload,
  Code2,
  ClipboardCheck,
  Users,
  Briefcase,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  Loader,
  Key,
  Sparkles,
  History,
  RefreshCw,
  Mic,
} from 'lucide-react';

interface DashboardProps {
  profile?: Profile | null;
  onProfileUpdated?: (profile: Profile) => void;
  onStartOA: () => void;
  onStartCoding: () => void;
  onStartProjectCoach: () => void;
  onStartVoiceInterview: (interviewId: string) => void;
  onViewEvaluation: (interviewId: string) => void;
  onOpenSettings: () => void;
}

type HomeTab = 'practice' | 'resume' | 'history';

const SKILL_BUCKETS: { label: string; dotClass: string; match: RegExp }[] = [
  {
    label: 'Languages & CS Core',
    dotClass: 'bg-blue-500',
    match: /^(python|javascript|typescript|java|c\+\+|c#|go|rust|sql|kotlin|swift|data structures|dsa|oop|oops|dbms|operating systems|os|computer networks|cn)$/i,
  },
  {
    label: 'Frontend & Frameworks',
    dotClass: 'bg-sky-500',
    match: /^(react|react\.js|next\.js|nextjs|vue|angular|vite|tailwind|tailwind css|html|html5|css|css3|sass|redux)$/i,
  },
  {
    label: 'Backend & Databases',
    dotClass: 'bg-emerald-500',
    match: /^(fastapi|node\.js|nodejs|express|express\.js|django|flask|spring|rest|rest apis|graphql|postgresql|postgres|mysql|mongodb|supabase|redis|bullmq|pinecone|qdrant|vector databases)$/i,
  },
  {
    label: 'AI, Cloud & DevOps',
    dotClass: 'bg-violet-500',
    match: /^(llm|llms|llm apis|rag|ragas|langchain|langgraph|mcp|embeddings|llmops|prompt engineering|ai agents|pytorch|tensorflow|docker|kubernetes|k8s|aws|gcp|azure|ibm cloud|github actions|ci\/cd|git|pytest|jest|postman)$/i,
  },
];

function groupSkills(skills: string[]): { label: string; dotClass: string; items: string[] }[] {
  const buckets = SKILL_BUCKETS.map((b) => ({ label: b.label, dotClass: b.dotClass, items: [] as string[] }));
  const other: string[] = [];

  for (const skill of skills) {
    const trimmed = skill.trim();
    if (!trimmed) continue;
    const found = SKILL_BUCKETS.findIndex((b) => b.match.test(trimmed));
    if (found !== -1) {
      buckets[found].items.push(trimmed);
    } else {
      other.push(trimmed);
    }
  }

  const nonEmpty = buckets.filter((b) => b.items.length > 0);
  if (other.length > 0) {
    nonEmpty.push({ label: 'Tools & Other', dotClass: 'bg-amber-500', items: other });
  }
  return nonEmpty;
}

function extractNameFallback(resumeText?: string): string {
  if (!resumeText) return '';
  const firstLine = resumeText.split(/\r?\n/).map((l) => l.trim()).find(Boolean) || '';
  const headSegment = firstLine.split(/\s{2,}|\||•|·|,/)[0].trim();
  const words = headSegment
    .replace(/[^a-zA-Z.\s-]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (words.length === 0 || words.length > 4) return '';
  const joined = words.join(' ');
  if (/^(resume|curriculum vitae|cv|profile|summary|contact)$/i.test(joined)) return '';

  // Normalize ALL-CAPS names to Title Case while preserving mixed-case names
  if (joined === joined.toUpperCase()) {
    return words.map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
  }
  return joined;
}

function getCandidateDisplayName(profile: Profile): string {
  const rawName = (profile.name || '').trim();
  if (rawName && !/^(candidate|student candidate)$/i.test(rawName)) {
    return rawName;
  }
  return extractNameFallback(profile.resume_text) || 'there';
}

export const Dashboard: React.FC<DashboardProps> = ({
  profile,
  onProfileUpdated,
  onStartOA,
  onStartCoding,
  onStartProjectCoach,
  onStartVoiceInterview,
  onViewEvaluation,
  onOpenSettings,
}) => {
  const [activeTab, setActiveTab] = useState<HomeTab>('practice');
  const [localProfile, setLocalProfile] = useState<Profile | null>(profile ?? null);
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [oaResults, setOaResults] = useState<OAAssessmentResult[]>([]);
  const [codingResults, setCodingResults] = useState<CodingAttemptResult[]>([]);
  const [projectSessions, setProjectSessions] = useState<ProjectSessionResult[]>([]);

  // Resume Upload / Onboarding State
  const [apiKeyInput, setApiKeyInput] = useState(() => getGroqApiKey());
  const [isParsingResume, setIsParsingResume] = useState(false);
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [showUpdateResume, setShowUpdateResume] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [launchingStyle, setLaunchingStyle] = useState<InterviewStyle | null>(null);

  const activeProfile = profile !== undefined ? profile : localProfile;

  useEffect(() => {
    if (profile !== undefined) {
      setLocalProfile(profile);
    } else {
      db.getProfile().then(setLocalProfile).catch(console.error);
    }
    loadHistory();
  }, [profile]);

  const loadHistory = async () => {
    try {
      const [ivs, oas, codings, projs] = await Promise.all([
        db.getInterviews(),
        db.getOAResults(),
        db.getCodingResults(),
        db.getProjectSessions(),
      ]);
      setInterviews(ivs);
      setOaResults(oas);
      setCodingResults(codings);
      setProjectSessions(projs);
    } catch (e) {
      console.error(e);
    }
  };

  const ensureApiKey = (): boolean => {
    if (apiKeyInput.trim() && !getGroqApiKey()) {
      setGroqApiKey(apiKeyInput.trim());
    }
    if (!getGroqApiKey()) {
      setErrorMsg('Please enter your Groq API Key first so PrepPilot AI can read your resume.');
      return false;
    }
    return true;
  };

  const processResumeText = async (text: string) => {
    if (!ensureApiKey()) return;
    setIsParsingResume(true);
    setErrorMsg(null);
    try {
      const parsed = await groqService.deepParseResume(text);
      const extractedName = parsed.candidateName || extractNameFallback(text) || 'Candidate';
      const saved = await db.saveProfile({
        name: extractedName,
        resume_text: text,
        skills: parsed.skills || [],
        target_role: parsed.targetRole || 'Software Engineer',
        experience_level: parsed.experienceLevel || 'Mid-Level',
        focus_areas: parsed.focusAreas || [],
        detailed_focus_areas: parsed.detailedFocusAreas || [],
        extracted_projects: parsed.extractedProjects || [],
        extracted_experience: parsed.extractedExperience || [],
        extracted_achievements: parsed.extractedAchievements || [],
        resume_mistakes: parsed.resumeMistakes || [],
        resume_tips: parsed.resumeTips || [],
      });
      setLocalProfile(saved);
      if (typeof onProfileUpdated === 'function') {
        onProfileUpdated(saved);
      }
      setShowUpdateResume(false);
      setShowPasteBox(false);
      setPasteText('');
    } catch (err: any) {
      setErrorMsg(err.message || 'Could not analyze resume. Please check your Groq API key and try again.');
    } finally {
      setIsParsingResume(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ensureApiKey()) return;
    try {
      const text = file.type === 'application/pdf' ? await parsePdf(file) : await file.text();
      await processResumeText(text);
    } catch (err: any) {
      setErrorMsg(err.message || 'Error reading file.');
    }
  };

  const handleLaunchVoiceRound = async (style: InterviewStyle) => {
    if (!activeProfile) return;
    if (!getGroqApiKey()) {
      setErrorMsg('Please add your Groq API Key in Settings first.');
      onOpenSettings();
      return;
    }

    setLaunchingStyle(style);
    setErrorMsg(null);
    try {
      const duration = style === 'gd' ? 5 : 15;
      const iv = await db.createInterview({
        profile_id: activeProfile.id,
        role: activeProfile.target_role || 'Software Engineer',
        experience_level: activeProfile.experience_level || 'Mid-Level',
        interview_style: style,
        interview_mode: 'conversational',
        duration_minutes: duration,
      });

      const generated = await groqService.generateQuestions(
        activeProfile,
        activeProfile.target_role || 'Software Engineer',
        activeProfile.experience_level || 'Mid-Level',
        style,
        style === 'gd' ? 1 : 5
      );

      await db.addInterviewQuestions(
        generated.map((q) => ({
          interview_id: iv.id,
          question_text: q.question,
          depth_level: q.depthLevel,
          user_answer: null,
          score: null,
          strengths: null,
          weaknesses: null,
          better_answer: null,
        }))
      );

      onStartVoiceInterview(iv.id);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to start voice interview.');
    } finally {
      setLaunchingStyle(null);
    }
  };

  // =========================================================================
  // STEP 1: CLEAN GREETING & RESUME UPLOAD (WHEN NO PROFILE EXISTS YET)
  // =========================================================================
  if (!activeProfile || showUpdateResume) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-6 animate-fade-in">
        <div className="text-center space-y-2.5">
          <h1 className="text-3xl sm:text-4xl font-normal text-theme-primary tracking-tight">
            {showUpdateResume ? 'Update Your Resume' : 'Let’s set up your interview prep'}
          </h1>
          <p className="text-sm text-theme-secondary max-w-lg mx-auto">
            Upload your resume once. PrepPilot AI extracts your skills, projects, and experience to personalize your Online Assessment, Coding, Voice Rounds, and Project Pitch practice.
          </p>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-600 dark:text-red-400 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="google-card p-6 sm:p-8 space-y-5 relative overflow-hidden">
          {/* Inline Groq Key Input if not configured yet */}
          {!getGroqApiKey() && (
            <div className="p-4 rounded-xl bg-theme-surface-alt border border-theme space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label className="font-medium text-theme-primary flex items-center gap-1.5">
                  <Key className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  <span>Groq API Key</span>
                </label>
                <a
                  href="https://console.groq.com/keys"
                  target="_blank"
                  rel="noreferrer"
                  className="text-blue-600 dark:text-blue-400 hover:underline"
                >
                  Get free key →
                </a>
              </div>
              <input
                type="password"
                value={apiKeyInput}
                onChange={(e) => {
                  setApiKeyInput(e.target.value);
                  setGroqApiKey(e.target.value);
                }}
                placeholder="Paste your gsk_... key here"
                className="w-full px-3 py-2 rounded-lg bg-theme-surface border border-theme text-xs font-mono text-theme-primary focus:outline-none focus:border-blue-500"
              />
            </div>
          )}

          {/* Upload Dropzone with Editorial Notebook-Style SVG */}
          <label className="group relative flex flex-col items-center justify-center px-6 py-9 border-2 border-dashed border-theme rounded-2xl bg-theme-surface-alt/50 hover:bg-blue-50/40 dark:hover:bg-blue-950/20 hover:border-blue-500/70 transition-all cursor-pointer text-center overflow-hidden">
            <input
              type="file"
              accept=".pdf,.txt,.md"
              onChange={handleFileUpload}
              disabled={isParsingResume}
              className="sr-only"
            />

            {/* Decorative Corner Sketch Accents around Upload Zone */}
            <svg
              aria-hidden="true"
              viewBox="0 0 64 64"
              className="hidden sm:block absolute left-4 top-4 w-11 h-11 opacity-30 dark:opacity-25 text-neutral-500 dark:text-slate-400 group-hover:opacity-60 transition-opacity -rotate-12 pointer-events-none"
              fill="none"
            >
              <rect x="14" y="10" width="36" height="44" rx="4" stroke="currentColor" strokeWidth="2" />
              <path d="M22 22h20M22 30h16M22 38h12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <path d="M40 10v10h10" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
            </svg>

            <svg
              aria-hidden="true"
              viewBox="0 0 64 64"
              className="hidden sm:block absolute right-4 bottom-4 w-12 h-12 opacity-30 dark:opacity-25 text-neutral-500 dark:text-slate-400 group-hover:opacity-60 transition-opacity rotate-12 pointer-events-none"
              fill="none"
            >
              <rect x="10" y="14" width="16" height="10" rx="2" stroke="currentColor" strokeWidth="2" />
              <rect x="38" y="14" width="16" height="10" rx="2" stroke="currentColor" strokeWidth="2" />
              <rect x="24" y="40" width="16" height="10" rx="2" stroke="currentColor" strokeWidth="2" />
              <path d="M18 24v8h28v-8M32 32v8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>

            {isParsingResume ? (
              <>
                <Loader className="w-9 h-9 text-blue-600 dark:text-blue-400 animate-spin mb-3" />
                <span className="text-sm font-medium text-theme-primary">
                  Reading your resume & collecting details...
                </span>
                <span className="text-xs text-theme-tertiary mt-1">
                  Extracting skills, projects, experience & resume feedback
                </span>
              </>
            ) : (
              <>
                {/* Editorial Notebook & Pencil Sticker SVG (inspired by notebook.webp) */}
                <div className="relative mb-3 transition-transform duration-200 group-hover:-translate-y-1">
                  <svg
                    viewBox="0 0 180 124"
                    className="w-36 h-24 sm:w-40 sm:h-28 drop-shadow-md"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    {/* Yellow Bookmark Tab */}
                    <path
                      d="M143 24 L158 31 L153 49 L139 42 Z"
                      fill="#FBBF24"
                      stroke="#1E293B"
                      strokeWidth="2"
                      strokeLinejoin="round"
                    />
                    {/* Notebook Dark Cover Base */}
                    <path
                      d="M14 48 C14 44 17 41 21 40 L78 24 C84 22 89 25 91 29 C94 25 99 22 105 24 L145 14 C149 13 153 16 154 20 L166 76 C167 80 164 84 160 85 L103 102 C97 104 92 101 90 97 C88 101 83 104 77 102 L26 88 C22 87 19 84 18 80 Z"
                      fill="#1E293B"
                      stroke="#0F172A"
                      strokeWidth="2.2"
                      strokeLinejoin="round"
                    />
                    {/* Left Page */}
                    <path
                      d="M23 44 L78 28 C84 27 89 31 90 36 L89 94 C87 90 82 88 76 89 L26 76 Z"
                      fill="#FFFDF7"
                      stroke="#1E293B"
                      strokeWidth="2"
                      strokeLinejoin="round"
                    />
                    {/* Right Page */}
                    <path
                      d="M90 36 C92 31 97 27 103 28 L143 18 L156 76 L102 92 C96 93 91 91 89 94 Z"
                      fill="#FFFDF7"
                      stroke="#1E293B"
                      strokeWidth="2"
                      strokeLinejoin="round"
                    />
                    {/* Left Page Resume Lines */}
                    <path
                      d="M35 48 L66 40 M37 56 L72 47 M39 64 L68 56 M41 72 L64 66"
                      stroke="#475569"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    {/* Right Page Diagram & Notes */}
                    <path
                      d="M101 37 L134 29 M103 44 L128 38"
                      stroke="#475569"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    <rect
                      x="104"
                      y="52"
                      width="14"
                      height="9"
                      rx="1.5"
                      transform="rotate(-14 104 52)"
                      fill="#DBEAFE"
                      stroke="#1E293B"
                      strokeWidth="1.6"
                    />
                    <rect
                      x="126"
                      y="47"
                      width="14"
                      height="9"
                      rx="1.5"
                      transform="rotate(-14 126 47)"
                      fill="#FEF3C7"
                      stroke="#1E293B"
                      strokeWidth="1.6"
                    />
                    <rect
                      x="118"
                      y="67"
                      width="16"
                      height="9"
                      rx="1.5"
                      transform="rotate(-14 118 67)"
                      fill="#DCFCE7"
                      stroke="#1E293B"
                      strokeWidth="1.6"
                    />
                    <path
                      d="M113 59 L123 68 M133 54 L126 67"
                      stroke="#1E293B"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                    {/* Pencil Across Spine */}
                    <g transform="rotate(-31 85 60)">
                      <rect x="76" y="14" width="11" height="68" rx="2" fill="#334155" stroke="#0F172A" strokeWidth="1.8" />
                      <rect x="76" y="14" width="11" height="8" rx="1.5" fill="#F87171" stroke="#0F172A" strokeWidth="1.8" />
                      <rect x="76" y="21" width="11" height="4" fill="#CBD5E1" stroke="#0F172A" strokeWidth="1.5" />
                      <polygon points="76,82 87,82 81.5,95" fill="#FDE68A" stroke="#0F172A" strokeWidth="1.8" strokeLinejoin="round" />
                      <polygon points="79.5,90 83.5,90 81.5,95" fill="#0F172A" />
                    </g>
                    {/* Floating Upload Arrow Badge */}
                    <circle cx="152" cy="96" r="16" fill="#2563EB" stroke="#FFFFFF" strokeWidth="2.5" />
                    <path
                      d="M152 103 V90 M147 95 L152 90 L157 95"
                      stroke="#FFFFFF"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
                <span className="text-sm font-medium text-theme-primary flex items-center gap-1.5">
                  <Upload className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span>Upload Resume (PDF, TXT, or MD)</span>
                </span>
                <span className="text-xs text-theme-tertiary mt-1">
                  Click to select a file from your device
                </span>
              </>
            )}
          </label>

          {/* Paste Resume Option */}
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => setShowPasteBox(!showPasteBox)}
              className="w-full py-2 text-xs font-medium text-theme-secondary hover:text-theme-primary rounded-xl border border-theme cursor-pointer"
            >
              {showPasteBox ? 'Hide Paste Box' : 'Or paste resume text instead'}
            </button>

            {showPasteBox && (
              <div className="space-y-3">
                <textarea
                  rows={6}
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  placeholder="Paste your resume text here..."
                  className="w-full p-3.5 rounded-xl bg-theme-surface-alt border border-theme text-xs sm:text-sm text-theme-primary focus:outline-none focus:border-google-blue resize-none"
                />
                <button
                  type="button"
                  disabled={isParsingResume || !pasteText.trim()}
                  onClick={() => processResumeText(pasteText)}
                  className="w-full btn-google-primary py-2.5 text-xs"
                >
                  {isParsingResume ? 'Analyzing...' : 'Continue'}
                </button>
              </div>
            )}
          </div>

          {showUpdateResume && (
            <button
              type="button"
              onClick={() => setShowUpdateResume(false)}
              className="w-full text-xs text-theme-tertiary hover:text-theme-primary cursor-pointer pt-1"
            >
              Cancel and return to workspace
            </button>
          )}
        </div>
      </div>
    );
  }

  const totalHistoryCount =
    interviews.length + oaResults.length + codingResults.length + projectSessions.length;

  // =========================================================================
  // MAIN CLEAN WORKSPACE
  // =========================================================================
  const projectCount = activeProfile.extracted_projects?.length || 0;
  const candidateName = getCandidateDisplayName(activeProfile);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-6 space-y-5 animate-fade-in">
      {/* Unified Top Bar: Greeting on Left, Tabs + Update Resume on Right */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-theme">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-[26px] font-medium text-theme-primary tracking-tight">
            Hi, {candidateName}
          </h1>
          <p className="text-xs text-theme-secondary flex items-center gap-1.5 flex-wrap">
            <span className="font-medium text-theme-primary">
              {activeProfile.target_role || 'Software Engineer'}
            </span>
            <span className="text-theme-tertiary">·</span>
            <span>{activeProfile.experience_level}</span>
            <span className="text-theme-tertiary">·</span>
            <span>{activeProfile.skills.length} skills</span>
            <span className="text-theme-tertiary">·</span>
            <span>
              {projectCount} {projectCount === 1 ? 'project' : 'projects'}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <nav className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#f1f3f4] dark:bg-[#1a1f29] border border-black/5 dark:border-white/10">
            <button
              onClick={() => setActiveTab('practice')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                activeTab === 'practice'
                  ? 'bg-white dark:bg-[#2a3140] text-neutral-900 dark:text-white shadow-xs font-semibold'
                  : 'text-theme-secondary hover:text-theme-primary'
              }`}
            >
              Practice Rounds
            </button>
            <button
              onClick={() => setActiveTab('resume')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                activeTab === 'resume'
                  ? 'bg-white dark:bg-[#2a3140] text-neutral-900 dark:text-white shadow-xs font-semibold'
                  : 'text-theme-secondary hover:text-theme-primary'
              }`}
            >
              Resume & Critique
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'history'
                  ? 'bg-white dark:bg-[#2a3140] text-neutral-900 dark:text-white shadow-xs font-semibold'
                  : 'text-theme-secondary hover:text-theme-primary'
              }`}
            >
              <span>History</span>
              <span className="text-[11px] font-mono opacity-75">({totalHistoryCount})</span>
            </button>
          </nav>

          <button
            onClick={() => setShowUpdateResume(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-theme bg-theme-surface hover:bg-theme-surface-hover text-xs font-medium text-theme-secondary hover:text-theme-primary transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Update Resume</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-google-red flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 1: PRACTICE ROUNDS (CLEAN 4 ROUNDS + TALK ABOUT PROJECTS)     */}
      {/* ================================================================= */}
      {activeTab === 'practice' && (
        <div className="space-y-5">
          {/* Practice Hero Banner with Illustration */}
          <div className="google-card p-6 sm:px-8 sm:py-6 relative overflow-hidden border border-blue-200/75 dark:border-blue-950/60 bg-[#f8faff]">
            {/* Light mode curved bottom-right sky-blue gradient sweep */}
            <div
              aria-hidden="true"
              className="dark:hidden absolute inset-0 pointer-events-none"
              style={{
                background:
                  'radial-gradient(ellipse 72% 118% at 86% 96%, #b6d4fb 0%, #d4e6fd 36%, #edf4ff 64%, rgba(248,250,255,0) 88%), radial-gradient(ellipse 45% 65% at 92% 8%, rgba(203,225,254,0.65) 0%, rgba(248,250,255,0) 75%)',
              }}
            />
            {/* Dark mode deep navy-to-slate gradient */}
            <div
              aria-hidden="true"
              className="hidden dark:block absolute inset-0 pointer-events-none"
              style={{
                background: 'linear-gradient(135deg, #0b1937 0%, #151c2c 50%, #181f2b 100%)',
              }}
            />
            <div className="hidden dark:block absolute top-0 right-0 -mr-12 -mt-12 w-80 h-80 rounded-full bg-blue-500/10 blur-3xl pointer-events-none" />
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
              <div className="space-y-3 max-w-xl">
                <h2 className="text-2xl sm:text-3xl font-normal text-neutral-900 dark:text-white tracking-tight">
                  Ready for your next mock round?
                </h2>
                <p className="text-xs sm:text-sm text-neutral-600 dark:text-slate-300 leading-relaxed">
                  Progress from the 40-question Online Assessment to live LeetCode coding, voice interviews with real-time AI feedback, or project pitch coaching.
                </p>
                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    onClick={onStartOA}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 text-xs font-semibold transition-all cursor-pointer shadow-xs"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Start Round 1 (OA)</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={onStartProjectCoach}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-white/15 bg-white/60 dark:bg-white/5 text-xs font-medium text-neutral-800 dark:text-white/90 hover:bg-neutral-100 dark:hover:bg-white/10 transition-all cursor-pointer"
                  >
                    <span>Practice Project Pitch</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="shrink-0 flex items-center justify-center lg:justify-end">
                <img
                  src={interviewHeroImg}
                  alt="PrepPilot AI Mock Interview"
                  className="w-full max-w-[230px] sm:max-w-[260px] md:max-w-[290px] h-auto object-contain select-none pointer-events-none drop-shadow-sm"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Round 1: Online Assessment */}
            <div className="google-card p-6 flex flex-col justify-between space-y-5 relative overflow-hidden">
              {/* Background Notepad SVG */}
              <svg
                aria-hidden="true"
                viewBox="0 0 120 120"
                className="pointer-events-none select-none absolute right-5 top-14 w-24 h-24 text-neutral-900 dark:text-white opacity-[0.09] dark:opacity-[0.11] rotate-6"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <rect x="24" y="18" width="72" height="86" rx="10" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="3.5" />
                <path d="M40 11v14M60 11v14M80 11v14" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                <path d="M38 46h44M38 62h44M38 78h26" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
                <circle cx="76" cy="78" r="4" fill="currentColor" />
              </svg>

              <div className="space-y-2 relative z-10">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-theme-tertiary">
                    Round 1 • First Screening
                  </span>
                  <div className="w-8 h-8 rounded-xl bg-theme-surface-alt border border-theme text-theme-secondary flex items-center justify-center">
                    <ClipboardCheck className="w-4 h-4" />
                  </div>
                </div>
                <div className="pr-24 sm:pr-28 space-y-1.5">
                  <h2 className="text-lg font-medium text-theme-primary">
                    Online Assessment (40 MCQs)
                  </h2>
                  <p className="text-xs text-theme-secondary leading-relaxed">
                    Timed 40-question MCQ test covering Quantitative Aptitude, Logical Reasoning, Verbal Ability, and CS Fundamentals (OOPS, DBMS, OS, Computer Networks).
                  </p>
                </div>
              </div>
              <button
                onClick={onStartOA}
                className="relative z-10 w-full px-4 py-2.5 rounded-xl text-xs font-medium flex items-center justify-between bg-neutral-200/80 hover:bg-neutral-300/85 text-neutral-900 border border-neutral-300/90 hover:border-neutral-400 dark:bg-white/[0.09] dark:hover:bg-white/[0.15] dark:text-white dark:border-white/15 dark:hover:border-white/25 shadow-2xs transition-all cursor-pointer group"
              >
                <span>Start 40-MCQ Assessment</span>
                <ArrowRight className="w-3.5 h-3.5 text-neutral-700 dark:text-neutral-300 group-hover:text-neutral-950 dark:group-hover:text-white transition-all group-hover:translate-x-0.5" />
              </button>
            </div>

            {/* Round 2: Technical Coding */}
            <div className="google-card p-6 flex flex-col justify-between space-y-5 relative overflow-hidden">
              {/* Background Pen SVG */}
              <svg
                aria-hidden="true"
                viewBox="0 0 120 120"
                className="pointer-events-none select-none absolute right-5 top-14 w-24 h-24 text-neutral-900 dark:text-white opacity-[0.09] dark:opacity-[0.11] -rotate-6"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M82 18a9 9 0 0 1 12.7 0l7.3 7.3a9 9 0 0 1 0 12.7L46 94l-24 6 6-24L82 18Z"
                  fill="currentColor"
                  fillOpacity="0.18"
                  stroke="currentColor"
                  strokeWidth="3.5"
                  strokeLinejoin="round"
                />
                <path d="M71 29l20 20M31 73l16 16" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
                <path d="M58 100h42" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeOpacity="0.6" />
              </svg>

              <div className="space-y-2 relative z-10">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-theme-tertiary">
                    Round 2 • Coding IDE
                  </span>
                  <div className="w-8 h-8 rounded-xl bg-theme-surface-alt border border-theme text-theme-secondary flex items-center justify-center">
                    <Code2 className="w-4 h-4" />
                  </div>
                </div>
                <div className="pr-24 sm:pr-28 space-y-1.5">
                  <h2 className="text-lg font-medium text-theme-primary">
                    Technical Coding Round
                  </h2>
                  <p className="text-xs text-theme-secondary leading-relaxed">
                    Pick Easy, Medium, or Hard to get a random LeetCode problem and code directly in the integrated editor (JS, TS, Python, Java, C++) with test execution & AI grading.
                  </p>
                </div>
              </div>
              <button
                onClick={onStartCoding}
                className="relative z-10 w-full px-4 py-2.5 rounded-xl text-xs font-medium flex items-center justify-between bg-neutral-200/80 hover:bg-neutral-300/85 text-neutral-900 border border-neutral-300/90 hover:border-neutral-400 dark:bg-white/[0.09] dark:hover:bg-white/[0.15] dark:text-white dark:border-white/15 dark:hover:border-white/25 shadow-2xs transition-all cursor-pointer group"
              >
                <span>Open Coding Environment</span>
                <ArrowRight className="w-3.5 h-3.5 text-neutral-700 dark:text-neutral-300 group-hover:text-neutral-950 dark:group-hover:text-white transition-all group-hover:translate-x-0.5" />
              </button>
            </div>

            {/* Round 3: Managerial, Leadership & GD Voice */}
            <div className="google-card p-6 flex flex-col justify-between space-y-5 relative overflow-hidden">
              {/* Background People SVG */}
              <svg
                aria-hidden="true"
                viewBox="0 0 120 120"
                className="pointer-events-none select-none absolute right-5 top-14 w-24 h-24 text-neutral-900 dark:text-white opacity-[0.09] dark:opacity-[0.11]"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <circle cx="60" cy="40" r="12" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="3.5" />
                <path d="M36 92c0-12 10.7-21 24-21s24 9 24 21" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
                <circle cx="29" cy="49" r="9" stroke="currentColor" strokeWidth="3" strokeOpacity="0.75" />
                <path d="M12 90c0-9 7.6-16 17-16" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeOpacity="0.75" />
                <circle cx="91" cy="49" r="9" stroke="currentColor" strokeWidth="3" strokeOpacity="0.75" />
                <path d="M108 90c0-9-7.6-16-17-16" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeOpacity="0.75" />
              </svg>

              <div className="space-y-2 relative z-10">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-theme-tertiary">
                    Round 3 • Voice AI
                  </span>
                  <div className="w-8 h-8 rounded-xl bg-theme-surface-alt border border-theme text-theme-secondary flex items-center justify-center">
                    <Users className="w-4 h-4" />
                  </div>
                </div>
                <div className="pr-24 sm:pr-28 space-y-1.5">
                  <h2 className="text-lg font-medium text-theme-primary">
                    Managerial, Leadership & GD
                  </h2>
                  <p className="text-xs text-theme-secondary leading-relaxed">
                    Speak naturally with the AI interviewer on ownership, architecture trade-offs, and leadership — or deliver a 5-minute uninterrupted Group Discussion talk.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 relative z-10">
                <button
                  disabled={launchingStyle !== null}
                  onClick={() => handleLaunchVoiceRound('managerial')}
                  className="px-2.5 py-2.5 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 bg-neutral-200/80 hover:bg-neutral-300/85 text-neutral-900 border border-neutral-300/90 hover:border-neutral-400 dark:bg-white/[0.09] dark:hover:bg-white/[0.15] dark:text-white dark:border-white/15 dark:hover:border-white/25 shadow-2xs transition-all cursor-pointer disabled:opacity-50"
                >
                  {launchingStyle === 'managerial' ? (
                    <Loader className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <>
                      <Mic className="w-3 h-3 text-neutral-700 dark:text-neutral-300 shrink-0" />
                      <span>Managerial</span>
                    </>
                  )}
                </button>
                <button
                  disabled={launchingStyle !== null}
                  onClick={() => handleLaunchVoiceRound('leadership')}
                  className="px-2.5 py-2.5 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 bg-neutral-200/80 hover:bg-neutral-300/85 text-neutral-900 border border-neutral-300/90 hover:border-neutral-400 dark:bg-white/[0.09] dark:hover:bg-white/[0.15] dark:text-white dark:border-white/15 dark:hover:border-white/25 shadow-2xs transition-all cursor-pointer disabled:opacity-50"
                >
                  {launchingStyle === 'leadership' ? (
                    <Loader className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <>
                      <Mic className="w-3 h-3 text-neutral-700 dark:text-neutral-300 shrink-0" />
                      <span>Leadership</span>
                    </>
                  )}
                </button>
                <button
                  disabled={launchingStyle !== null}
                  onClick={() => handleLaunchVoiceRound('gd')}
                  className="px-2.5 py-2.5 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 bg-neutral-200/80 hover:bg-neutral-300/85 text-neutral-900 border border-neutral-300/90 hover:border-neutral-400 dark:bg-white/[0.09] dark:hover:bg-white/[0.15] dark:text-white dark:border-white/15 dark:hover:border-white/25 shadow-2xs transition-all cursor-pointer disabled:opacity-50"
                >
                  {launchingStyle === 'gd' ? (
                    <Loader className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <>
                      <Mic className="w-3 h-3 text-neutral-700 dark:text-neutral-300 shrink-0" />
                      <span>GD (5m)</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Round 4: HR & Behavioral Voice */}
            <div className="google-card p-6 flex flex-col justify-between space-y-5 relative overflow-hidden">
              {/* Background Job Suitcase SVG */}
              <svg
                aria-hidden="true"
                viewBox="0 0 120 120"
                className="pointer-events-none select-none absolute right-5 top-14 w-24 h-24 text-neutral-900 dark:text-white opacity-[0.09] dark:opacity-[0.11] rotate-6"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <rect x="16" y="36" width="88" height="64" rx="10" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="3.5" />
                <path d="M43 36v-9a7 7 0 0 1 7-7h20a7 7 0 0 1 7 7v9" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
                <path d="M16 62h88" stroke="currentColor" strokeWidth="3.2" />
                <rect x="52" y="56" width="16" height="12" rx="3" fill="currentColor" />
              </svg>

              <div className="space-y-2 relative z-10">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-theme-tertiary">
                    Round 4 • Voice AI
                  </span>
                  <div className="w-8 h-8 rounded-xl bg-theme-surface-alt border border-theme text-theme-secondary flex items-center justify-center">
                    <Briefcase className="w-4 h-4" />
                  </div>
                </div>
                <div className="pr-24 sm:pr-28 space-y-1.5">
                  <h2 className="text-lg font-medium text-theme-primary">
                    HR & Cultural Fit
                  </h2>
                  <p className="text-xs text-theme-secondary leading-relaxed">
                    Conversational voice interview focused on STAR behavioral stories, teamwork, career motivation, and workplace values.
                  </p>
                </div>
              </div>
              <button
                disabled={launchingStyle !== null}
                onClick={() => handleLaunchVoiceRound('hr')}
                className="relative z-10 w-full px-4 py-2.5 rounded-xl text-xs font-medium flex items-center justify-between bg-neutral-200/80 hover:bg-neutral-300/85 text-neutral-900 border border-neutral-300/90 hover:border-neutral-400 dark:bg-white/[0.09] dark:hover:bg-white/[0.15] dark:text-white dark:border-white/15 dark:hover:border-white/25 shadow-2xs transition-all cursor-pointer disabled:opacity-50 group"
              >
                {launchingStyle === 'hr' ? (
                  <Loader className="w-3.5 h-3.5 animate-spin mx-auto" />
                ) : (
                  <>
                    <span>Start HR Voice Round</span>
                    <ArrowRight className="w-3.5 h-3.5 text-neutral-700 dark:text-neutral-300 group-hover:text-neutral-950 dark:group-hover:text-white transition-all group-hover:translate-x-0.5" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: RESUME & CRITIQUE                                          */}
      {/* ================================================================= */}
      {activeTab === 'resume' && (() => {
        const skillGroups = groupSkills(activeProfile.skills || []);
        const projects = activeProfile.extracted_projects || [];
        const experiences = activeProfile.extracted_experience || [];
        const achievements = activeProfile.extracted_achievements || [];
        const mistakes = activeProfile.resume_mistakes || [];
        const tips = activeProfile.resume_tips || [];
        const focusAreas = activeProfile.detailed_focus_areas || [];

        return (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* LEFT COLUMN: SKILLS, PROJECTS, EXPERIENCE */}
            <div className="lg:col-span-7 space-y-5">
              {/* Skills Card (Grouped & Scannable) */}
              <div className="google-card p-6 space-y-4">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-theme">
                  <div>
                    <h3 className="text-base font-medium text-theme-primary">Extracted Skills</h3>
                    <p className="text-xs text-theme-tertiary">
                      Grouped automatically from your resume for technical probing
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-xs font-mono bg-theme-surface-alt border border-theme text-theme-secondary">
                    {activeProfile.skills.length} total
                  </span>
                </div>

                {skillGroups.length > 0 ? (
                  <div className="space-y-4">
                    {skillGroups.map((group) => (
                      <div key={group.label} className="space-y-2">
                        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-theme-tertiary">
                          <span className={`w-2 h-2 rounded-full ${group.dotClass}`} />
                          <span>{group.label}</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {group.items.map((skill, idx) => (
                            <span
                              key={idx}
                              className="px-2.5 py-1 rounded-lg text-xs bg-theme-surface-alt border border-theme text-theme-primary hover:border-theme-hover transition-colors"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-theme-secondary">No skills extracted yet.</p>
                )}
              </div>

              {/* Projects Card */}
              {projects.length > 0 && (
                <div className="google-card p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-theme">
                    <div>
                      <h3 className="text-base font-medium text-theme-primary">
                        Projects from Your Resume
                      </h3>
                      <p className="text-xs text-theme-tertiary">
                        {projects.length} {projects.length === 1 ? 'project' : 'projects'} indexed for deep-dive questions
                      </p>
                    </div>
                    <button
                      onClick={onStartProjectCoach}
                      className="btn-google-tonal text-xs py-1.5 px-3.5"
                    >
                      <span>Practice Pitch</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div
                    className={`grid grid-cols-1 ${
                      projects.length > 1 ? 'md:grid-cols-2' : ''
                    } gap-3.5`}
                  >
                    {projects.map((p, i) => (
                      <div
                        key={i}
                        className="p-4 rounded-xl bg-theme-surface-alt border border-theme space-y-3 flex flex-col justify-between"
                      >
                        <div className="space-y-2">
                          <h4 className="text-sm font-medium text-theme-primary leading-snug">
                            {p.name}
                          </h4>
                          <p className="text-xs text-theme-secondary leading-relaxed">
                            {p.description}
                          </p>
                          {p.technologies && p.technologies.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-0.5">
                              {p.technologies.map((t, ti) => (
                                <span
                                  key={ti}
                                  className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-theme-surface border border-theme text-theme-secondary"
                                >
                                  {t}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        {p.potentialQuestions && p.potentialQuestions.length > 0 && (
                          <div className="p-3 rounded-lg bg-blue-50/50 dark:bg-blue-950/25 border border-blue-200/80 dark:border-blue-900/50 text-xs space-y-1">
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-google-blue block">
                              Likely Interview Question
                            </span>
                            <p className="text-theme-primary italic leading-relaxed">
                              “{p.potentialQuestions[0]}”
                            </p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Experience & Achievements (when present) */}
              {(experiences.length > 0 || achievements.length > 0) && (
                <div className="google-card p-6 space-y-4">
                  <h3 className="text-base font-medium text-theme-primary pb-2 border-b border-theme">
                    Experience & Highlights
                  </h3>

                  {experiences.length > 0 && (
                    <div className="space-y-3">
                      {experiences.map((exp, idx) => (
                        <div
                          key={idx}
                          className="p-3.5 rounded-xl bg-theme-surface-alt border border-theme space-y-1.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-sm font-medium text-theme-primary">
                              {exp.role} • {exp.company}
                            </span>
                            {exp.duration && (
                              <span className="text-[11px] font-mono text-theme-tertiary">
                                {exp.duration}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-theme-secondary">{exp.description}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {achievements.length > 0 && (
                    <div className="space-y-2 pt-1">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-theme-tertiary block">
                        Achievements
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {achievements.map((ach, idx) => (
                          <div
                            key={idx}
                            className="p-3 rounded-xl bg-theme-surface-alt border border-theme text-xs space-y-0.5"
                          >
                            <div className="font-medium text-theme-primary">{ach.title}</div>
                            <div className="text-theme-secondary">{ach.description}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* RIGHT COLUMN: CRITIQUE & ACTIONABLE TIPS */}
            <div className="lg:col-span-5 space-y-5">
              {/* Things to Improve */}
              <div className="google-card p-6 space-y-4">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-theme">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-google-yellow flex items-center justify-center">
                      <Lightbulb className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-medium text-theme-primary">Things to Improve</h3>
                      <p className="text-[11px] text-theme-tertiary">ATS & recruiter screening check</p>
                    </div>
                  </div>
                  {activeProfile.resume_text && (
                    <button
                      disabled={isParsingResume}
                      onClick={() => processResumeText(activeProfile.resume_text)}
                      className="text-xs text-google-blue hover:underline cursor-pointer flex items-center gap-1 disabled:opacity-50"
                      title="Re-run AI critique on your current resume"
                    >
                      {isParsingResume ? (
                        <Loader className="w-3 h-3 animate-spin" />
                      ) : (
                        <RefreshCw className="w-3 h-3" />
                      )}
                      <span>Refresh</span>
                    </button>
                  )}
                </div>

                {mistakes.length > 0 ? (
                  <div className="space-y-3">
                    {mistakes.map((m, i) => (
                      <div
                        key={i}
                        className="p-3.5 rounded-xl bg-theme-surface-alt border border-theme space-y-2 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60">
                            {m.category.replace('_', ' ')}
                          </span>
                        </div>
                        <div className="font-medium text-theme-primary leading-snug">{m.issue}</div>
                        {m.impact && (
                          <div className="text-theme-tertiary leading-relaxed">{m.impact}</div>
                        )}
                        <div className="p-2.5 rounded-lg bg-emerald-50/60 dark:bg-emerald-950/25 border border-emerald-200/70 dark:border-emerald-900/50 text-theme-primary leading-relaxed">
                          <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                            Fix:{' '}
                          </span>
                          {m.suggestion}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/70 dark:border-emerald-900/40 flex items-start gap-2.5 text-xs">
                    <CheckCircle2 className="w-4 h-4 text-google-green shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <div className="font-medium text-theme-primary">
                        Clean structure — no critical issues flagged
                      </div>
                      <p className="text-theme-secondary">
                        Click Refresh above anytime to re-screen your resume with the latest AI review.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Actionable Tips & Prep Focus */}
              <div className="google-card p-6 space-y-4">
                <div className="flex items-center gap-2 pb-3 border-b border-theme">
                  <div className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-google-green flex items-center justify-center">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-theme-primary">
                      Actionable Tips & Prep Focus
                    </h3>
                    <p className="text-[11px] text-theme-tertiary">
                      High-leverage improvements for upcoming rounds
                    </p>
                  </div>
                </div>

                {tips.length > 0 || focusAreas.length > 0 ? (
                  <div className="space-y-3">
                    {tips.length > 0 && (
                      <ul className="space-y-2.5">
                        {tips.map((tip, i) => (
                          <li
                            key={i}
                            className="p-3 rounded-xl bg-theme-surface-alt border border-theme text-xs text-theme-secondary leading-relaxed flex items-start gap-2.5"
                          >
                            <span className="w-5 h-5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-google-green font-mono text-[11px] flex items-center justify-center shrink-0">
                              {i + 1}
                            </span>
                            <span className="text-theme-primary">{tip}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {focusAreas.length > 0 && (
                      <div className="space-y-2 pt-1">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-theme-tertiary block">
                          Recommended Focus Areas
                        </span>
                        {focusAreas.slice(0, 3).map((fa, idx) => (
                          <div
                            key={idx}
                            className="p-3 rounded-xl bg-theme-surface-alt border border-theme text-xs space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-medium text-theme-primary">{fa.topic}</span>
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/50 text-google-blue shrink-0">
                                {fa.category}
                              </span>
                            </div>
                            <p className="text-theme-secondary">{fa.recommendedPrep}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-theme-surface-alt border border-theme text-xs text-theme-secondary space-y-2">
                    <p>
                      No resume tips generated for this profile yet. Refresh your resume analysis to get tailored bullet-point tips and prep focus areas.
                    </p>
                    {activeProfile.resume_text && (
                      <button
                        disabled={isParsingResume}
                        onClick={() => processResumeText(activeProfile.resume_text)}
                        className="btn-google-tonal text-xs py-1.5 px-3"
                      >
                        {isParsingResume ? 'Refreshing...' : 'Generate Resume Tips'}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* ================================================================= */}
      {/* TAB 3: UNIFIED HISTORY                                            */}
      {/* ================================================================= */}
      {activeTab === 'history' && (
        <div className="space-y-6">
          {totalHistoryCount === 0 ? (
            <div className="google-card p-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto">
                <History className="w-5 h-5" />
              </div>
              <h3 className="text-base font-medium text-theme-primary">No attempts recorded yet</h3>
              <p className="text-xs text-theme-secondary max-w-sm mx-auto">
                Complete an Online Assessment, Coding problem, Voice interview, or Project Pitch session to see your scores here.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Online Assessments */}
              {oaResults.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-theme-tertiary">
                      Online Assessments ({oaResults.length})
                    </h4>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {oaResults.map((oa) => {
                      const passed = oa.score_percent >= 60;
                      const mins = Math.max(1, Math.round(oa.duration_seconds / 60));
                      return (
                        <div key={oa.id} className="google-card p-5 flex flex-col justify-between space-y-4">
                          <div className="space-y-3">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                                Round 1 • Online Assessment
                              </span>
                              <div className="flex items-center gap-2">
                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold border ${
                                    passed
                                      ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                                      : 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                                  }`}
                                >
                                  {oa.score_percent}%
                                </span>
                                <div className="w-7 h-7 rounded-full bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                                  <ClipboardCheck className="w-3.5 h-3.5" />
                                </div>
                              </div>
                            </div>

                            <div>
                              <h5 className="text-base font-medium text-theme-primary">
                                40-MCQ Aptitude & CS Test
                              </h5>
                              <p className="text-xs text-theme-tertiary mt-0.5">
                                {oa.correct_count}/{oa.total_questions} correct · {mins} min ·{' '}
                                {new Date(oa.created_at).toLocaleDateString()}
                              </p>
                            </div>

                            <div className="w-full h-1.5 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-blue-600 dark:bg-blue-400"
                                style={{ width: `${oa.score_percent}%` }}
                              />
                            </div>
                          </div>

                          {oa.category_breakdown && oa.category_breakdown.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-2 border-t border-theme">
                              {oa.category_breakdown.slice(0, 4).map((cat) => (
                                <span
                                  key={cat.category}
                                  className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-theme-surface-alt border border-theme text-theme-secondary"
                                >
                                  {cat.category.split(' ')[0]} {cat.correct}/{cat.total}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Technical Coding Submissions */}
              {codingResults.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-theme-tertiary">
                    Technical Coding ({codingResults.length})
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {codingResults.map((c) => (
                      <div key={c.id} className="google-card p-5 flex flex-col justify-between space-y-3">
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                              Round 2 • {c.difficulty} · {c.language}
                            </span>
                            <div className="flex items-center gap-2">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold border ${
                                  c.passed
                                    ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                                    : 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                                }`}
                              >
                                {c.score}/100
                              </span>
                              <div className="w-7 h-7 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                                <Code2 className="w-3.5 h-3.5" />
                              </div>
                            </div>
                          </div>

                          <div>
                            <h5 className="text-base font-medium text-theme-primary">{c.problem_title}</h5>
                            <p className="text-xs text-theme-tertiary mt-0.5 font-mono">
                              {c.time_complexity} · {c.space_complexity} ·{' '}
                              {new Date(c.created_at).toLocaleDateString()}
                            </p>
                          </div>

                          {c.feedback && (
                            <p className="text-xs text-theme-secondary line-clamp-2 leading-relaxed">
                              {c.feedback}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Project Pitch Sessions */}
              {projectSessions.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-theme-tertiary">
                    Project Pitch Sessions ({projectSessions.length})
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {projectSessions.map((p) => (
                      <div key={p.id} className="google-card p-5 flex flex-col justify-between space-y-3">
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                              Project Pitch
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                                {p.overall_score}%
                              </span>
                              <div className="w-7 h-7 rounded-full bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                                <Sparkles className="w-3.5 h-3.5" />
                              </div>
                            </div>
                          </div>

                          <div>
                            <h5 className="text-base font-medium text-theme-primary">{p.project_name}</h5>
                            <p className="text-xs text-theme-tertiary mt-0.5">
                              {p.source_label} · {p.qa_items.length} questions ·{' '}
                              {new Date(p.created_at).toLocaleDateString()}
                            </p>
                          </div>

                          <div className="w-full h-1.5 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-blue-600 dark:bg-blue-400"
                              style={{ width: `${p.overall_score}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Voice Interviews */}
              {interviews.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-theme-tertiary">
                    Voice Interviews ({interviews.length})
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {interviews.map((iv) => (
                      <div
                        key={iv.id}
                        onClick={() => onViewEvaluation(iv.id)}
                        className="google-card p-5 flex flex-col justify-between space-y-4 cursor-pointer group"
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                              {(iv.interview_style || 'Voice').toUpperCase()} Round
                            </span>
                            <div className="flex items-center gap-2">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold border ${
                                  (iv.overall_score ?? 0) >= 70
                                    ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                                    : 'bg-theme-surface-alt text-theme-secondary border-theme'
                                }`}
                              >
                                {iv.overall_score !== null ? `${iv.overall_score}%` : 'In Progress'}
                              </span>
                              <div className="w-7 h-7 rounded-full bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                                <Mic className="w-3.5 h-3.5" />
                              </div>
                            </div>
                          </div>

                          <div>
                            <h5 className="text-base font-medium text-theme-primary">{iv.role}</h5>
                            <p className="text-xs text-theme-tertiary mt-0.5">
                              {iv.experience_level} · {iv.duration_minutes || 15} min ·{' '}
                              {new Date(iv.created_at).toLocaleDateString()}
                            </p>
                          </div>
                        </div>

                        <div className="pt-2.5 border-t border-theme flex items-center justify-between text-xs font-medium text-blue-600 dark:text-blue-400">
                          <span>View Evaluation Report</span>
                          <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
