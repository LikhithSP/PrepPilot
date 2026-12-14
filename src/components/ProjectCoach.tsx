import React, { useState, useRef, useEffect } from 'react';
import { groqService, getGroqApiKey } from '../services/groq';
import { db, type Profile, type ProjectQARecord } from '../services/supabase';
import {
  ArrowLeft,
  GitBranch,
  Upload,
  FileText,
  Mic,
  MicOff,
  Volume2,
  Send,
  Loader,
  Sparkles,
  CheckCircle2,
  Award,
  RotateCcw,
} from 'lucide-react';

interface ProjectCoachProps {
  profile: Profile | null;
  onBackToDashboard: () => void;
  onOpenSettings: () => void;
}

interface AnalyzedProject {
  projectName: string;
  techStack: string[];
  summary: string;
  questions: string[];
  sourceLabel: string;
}

async function fetchGithubProjectContext(url: string): Promise<{ label: string; text: string }> {
  const match = url.trim().match(/github\.com\/([^/\s]+)\/([^/\s#?]+)/i);
  if (!match) {
    throw new Error('Please enter a valid GitHub repository URL like https://github.com/owner/repo');
  }

  const owner = match[1];
  const repo = match[2].replace(/\.git$/i, '');

  const repoRes = await fetch(`https://api.github.com/repos/${owner}/${repo}`);
  if (!repoRes.ok) {
    if (repoRes.status === 404) {
      throw new Error('Repository not found or is private. For private repos, upload a README/notes .md or .txt file below.');
    }
    throw new Error(`GitHub API error (${repoRes.status}). Try uploading a .txt or .md file instead.`);
  }
  const repoJson = await repoRes.json();

  let readmeText = '';
  for (const branch of [repoJson.default_branch || 'main', 'main', 'master']) {
    try {
      const r = await fetch(`https://raw.githubusercontent.com/${owner}/${repo}/${branch}/README.md`);
      if (r.ok) {
        readmeText = await r.text();
        break;
      }
    } catch {
      // try next branch
    }
  }

  let pkgText = '';
  try {
    const pkgRes = await fetch(
      `https://raw.githubusercontent.com/${owner}/${repo}/${repoJson.default_branch || 'main'}/package.json`
    );
    if (pkgRes.ok) {
      pkgText = await pkgRes.text();
    }
  } catch {
    // optional
  }

  let filesList = '';
  try {
    const treeRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/contents`);
    if (treeRes.ok) {
      const items = await treeRes.json();
      if (Array.isArray(items)) {
        filesList = items.map((i: any) => `${i.type}: ${i.name}`).join(', ');
      }
    }
  } catch {
    // optional
  }

  const combined = [
    `Repository: ${repoJson.full_name}`,
    `Description: ${repoJson.description || 'N/A'}`,
    `Primary Language: ${repoJson.language || 'N/A'}`,
    filesList ? `Top-level Files: ${filesList}` : '',
    pkgText ? `package.json:\n${pkgText.slice(0, 2000)}` : '',
    readmeText ? `README.md:\n${readmeText.slice(0, 7000)}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  return { label: `${owner}/${repo}`, text: combined };
}

export const ProjectCoach: React.FC<ProjectCoachProps> = ({
  profile,
  onBackToDashboard,
  onOpenSettings,
}) => {
  const [githubUrl, setGithubUrl] = useState('');
  const [notesText, setNotesText] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [project, setProject] = useState<AnalyzedProject | null>(null);
  const [qIdx, setQIdx] = useState(0);
  const [answerText, setAnswerText] = useState('');
  const [isGrading, setIsGrading] = useState(false);
  const [qaRecords, setQaRecords] = useState<ProjectQARecord[]>([]);
  const [sessionDone, setSessionDone] = useState(false);

  // Voice input / output
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = false;
      rec.lang = navigator.language || 'en-US';
      rec.onresult = (event: any) => {
        let chunk = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            chunk += event.results[i][0].transcript + ' ';
          }
        }
        if (chunk) {
          setAnswerText((prev) => (prev + ' ' + chunk).replace(/\s+/g, ' ').trim());
        }
      };
      rec.onend = () => setIsListening(false);
      recognitionRef.current = rec;
    }

    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, []);

  const toggleMic = () => {
    if (!recognitionRef.current) {
      setErrorMsg('Voice input requires Chrome or Edge. You can type your explanation anytime.');
      return;
    }
    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch {
        setIsListening(false);
      }
    }
  };

  const speakQuestion = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    window.speechSynthesis.speak(utt);
  };

  const startFromContent = async (rawContent: string, sourceLabel: string) => {
    if (!getGroqApiKey()) {
      setErrorMsg('Please enter your Groq API Key in Settings first.');
      onOpenSettings();
      return;
    }
    setIsAnalyzing(true);
    setErrorMsg(null);
    try {
      const res = await groqService.analyzeProjectInput(rawContent, sourceLabel);
      setProject({ ...res, sourceLabel });
      setQIdx(0);
      setQaRecords([]);
      setAnswerText('');
      setSessionDone(false);
    } catch (err: any) {
      setErrorMsg(err.message || 'Could not analyze project.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleGithubSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!githubUrl.trim()) return;
    if (!getGroqApiKey()) {
      setErrorMsg('Please enter your Groq API Key in Settings first.');
      onOpenSettings();
      return;
    }
    setIsAnalyzing(true);
    setErrorMsg(null);
    try {
      const ctx = await fetchGithubProjectContext(githubUrl);
      await startFromContent(ctx.text, ctx.label);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to fetch GitHub repository.');
      setIsAnalyzing(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      if (!text.trim()) {
        setErrorMsg('Uploaded file appears to be empty.');
        return;
      }
      await startFromContent(text, file.name);
    } catch {
      setErrorMsg('Failed to read file.');
    }
  };

  const handleSubmitAnswer = async () => {
    if (!project || !answerText.trim()) return;
    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
    }

    setIsGrading(true);
    setErrorMsg(null);
    const currentQuestion = project.questions[qIdx];

    try {
      const graded = await groqService.evaluateProjectAnswer(
        project.projectName,
        project.summary,
        currentQuestion,
        answerText.trim()
      );

      const nextRecords: ProjectQARecord[] = [
        ...qaRecords,
        {
          question: currentQuestion,
          answer: answerText.trim(),
          marks: graded.marks,
          feedback: `Strengths: ${graded.strengths} | Gaps: ${graded.gaps}`,
          better_answer: graded.betterAnswer,
        },
      ];
      setQaRecords(nextRecords);
      setAnswerText('');

      if (qIdx + 1 >= project.questions.length) {
        const totalMarks = nextRecords.reduce((acc, r) => acc + r.marks, 0);
        const overall = Math.round((totalMarks / (nextRecords.length * 10)) * 100);
        await db.saveProjectSession({
          project_name: project.projectName,
          source_label: project.sourceLabel,
          overall_score: overall,
          qa_items: nextRecords,
        });
        setSessionDone(true);
      } else {
        setQIdx(qIdx + 1);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to grade your explanation.');
    } finally {
      setIsGrading(false);
    }
  };

  const resetCoach = () => {
    setProject(null);
    setQaRecords([]);
    setAnswerText('');
    setSessionDone(false);
    setErrorMsg(null);
  };

  // STEP 1: Project Input Screen
  if (!project) {
    const resumeProjects = profile?.extracted_projects || [];
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-6 animate-fade-in">
        <div className="flex items-center justify-between">
          <button
            onClick={onBackToDashboard}
            className="flex items-center gap-1.5 text-xs font-medium text-theme-secondary hover:text-theme-primary cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </button>
        </div>

        <div className="space-y-1.5">
          <h2 className="text-2xl font-normal text-theme-primary">
            Learn to Talk About Your Projects
          </h2>
          <p className="text-sm text-theme-secondary">
            Paste a public GitHub link or upload a <code>.txt</code> / <code>.md</code> file about your project. The AI will ask real interviewer questions and mark your explanations out of 10.
          </p>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-google-red">
            {errorMsg}
          </div>
        )}

        {/* Quick pick from resume projects */}
        {resumeProjects.length > 0 && (
          <div className="google-card p-5 space-y-3">
            <span className="text-xs font-medium text-theme-tertiary uppercase tracking-wider block">
              From Your Resume
            </span>
            <div className="flex flex-wrap gap-2">
              {resumeProjects.map((p, i) => (
                <button
                  key={i}
                  disabled={isAnalyzing}
                  onClick={() =>
                    startFromContent(
                      `Project: ${p.name}\nTech: ${p.technologies.join(', ')}\nDescription: ${p.description}`,
                      p.name
                    )
                  }
                  className="px-3.5 py-2 rounded-xl bg-theme-surface-alt border border-theme hover:border-google-blue text-xs font-medium text-theme-primary cursor-pointer transition-colors"
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Option A: GitHub Repo URL */}
        <form onSubmit={handleGithubSubmit} className="google-card p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-medium text-theme-primary">
            <GitBranch className="w-4 h-4 text-google-blue" />
            <span>Paste GitHub Repository URL</span>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="url"
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
              placeholder="https://github.com/username/project-repo"
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-theme-surface-alt border border-theme text-xs sm:text-sm text-theme-primary focus:outline-none focus:border-google-blue"
            />
            <button
              type="submit"
              disabled={isAnalyzing || !githubUrl.trim()}
              className="btn-google-primary text-xs py-2.5 px-5 shrink-0"
            >
              {isAnalyzing ? <Loader className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>{isAnalyzing ? 'Reading Repo...' : 'Analyze Repo'}</span>
            </button>
          </div>
        </form>

        {/* Option B: Upload .txt / .md or paste description */}
        <div className="google-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-medium text-theme-primary">
              <FileText className="w-4 h-4 text-google-green" />
              <span>Upload .txt / .md or Paste Notes</span>
            </div>
            <label className="btn-google-tonal text-xs py-1.5 px-3.5 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>Upload File</span>
              <input
                type="file"
                accept=".txt,.md"
                onChange={handleFileUpload}
                disabled={isAnalyzing}
                className="sr-only"
              />
            </label>
          </div>

          <textarea
            rows={5}
            value={notesText}
            onChange={(e) => setNotesText(e.target.value)}
            placeholder="Or paste your project README, architecture notes, tech stack, and challenges you solved..."
            className="w-full p-3.5 rounded-xl bg-theme-surface-alt border border-theme text-xs sm:text-sm text-theme-primary focus:outline-none focus:border-google-blue resize-none"
          />

          <button
            onClick={() => startFromContent(notesText, 'Project Notes')}
            disabled={isAnalyzing || !notesText.trim()}
            className="btn-google-primary text-xs py-2.5 px-5"
          >
            {isAnalyzing ? <Loader className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            <span>{isAnalyzing ? 'Analyzing Project...' : 'Start Project Q&A'}</span>
          </button>
        </div>
      </div>
    );
  }

  // STEP 3: Final Scorecard
  if (sessionDone) {
    const totalMarks = qaRecords.reduce((acc, r) => acc + r.marks, 0);
    const maxMarks = qaRecords.length * 10;
    const pct = Math.round((totalMarks / maxMarks) * 100);

    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6 animate-fade-in">
        <div className="flex items-center justify-between">
          <button
            onClick={onBackToDashboard}
            className="flex items-center gap-1.5 text-xs font-medium text-theme-secondary hover:text-theme-primary cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </button>
          <button onClick={resetCoach} className="btn-google-tonal text-xs py-2 px-4">
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Practice Another Project</span>
          </button>
        </div>

        <div className="google-card p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              <Award className="w-3.5 h-3.5" />
              <span>Project Pitch Graded</span>
            </span>
            <h2 className="text-2xl font-normal text-theme-primary">{project.projectName}</h2>
            <p className="text-xs text-theme-secondary">{project.summary}</p>
          </div>
          <div className="p-5 rounded-2xl bg-theme-surface-alt border border-theme text-center min-w-[130px]">
            <span className="text-xs text-theme-tertiary block">Total Marks</span>
            <span className="text-3xl font-normal text-theme-primary">
              {totalMarks}/{maxMarks}
            </span>
            <span className="text-xs font-mono text-google-blue block mt-0.5">{pct}%</span>
          </div>
        </div>

        <div className="space-y-4">
          {qaRecords.map((item, idx) => (
            <div key={idx} className="google-card p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <h4 className="text-sm font-medium text-theme-primary">
                  Q{idx + 1}. {item.question}
                </h4>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-blue-50 dark:bg-blue-950/50 text-google-blue shrink-0">
                  {item.marks}/10
                </span>
              </div>

              <div className="p-3 rounded-xl bg-theme-surface-alt border border-theme text-xs text-theme-secondary">
                <strong className="text-theme-primary block mb-1">Your Answer:</strong>
                {item.answer}
              </div>

              <p className="text-xs text-theme-secondary leading-relaxed">{item.feedback}</p>

              <div className="p-3 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/50 text-xs text-theme-primary">
                <strong className="text-emerald-700 dark:text-emerald-300 block mb-1">
                  How to Say It Even Better:
                </strong>
                {item.better_answer}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // STEP 2: Interactive Q&A Coaching Loop
  const currentQuestion = project.questions[qIdx];
  const latestRecord = qaRecords.length > 0 ? qaRecords[qaRecords.length - 1] : null;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-5 animate-fade-in">
      <div className="flex items-center justify-between pb-3 border-b border-theme">
        <button
          onClick={resetCoach}
          className="flex items-center gap-1.5 text-xs font-medium text-theme-secondary hover:text-theme-primary cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Change Project</span>
        </button>
        <span className="text-xs font-mono text-theme-secondary">
          Question {qIdx + 1} of {project.questions.length}
        </span>
      </div>

      {/* Project Summary Card */}
      <div className="google-card p-4 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-medium text-theme-primary">{project.projectName}</h3>
          <span className="text-[11px] font-mono text-theme-tertiary">{project.sourceLabel}</span>
        </div>
        <p className="text-xs text-theme-secondary">{project.summary}</p>
        {project.techStack.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {project.techStack.map((t) => (
              <span
                key={t}
                className="text-[11px] px-2 py-0.5 rounded-md bg-theme-surface-alt border border-theme text-theme-secondary"
              >
                {t}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Previous Question Feedback Toast */}
      {latestRecord && (
        <div className="google-card p-4 border-l-4 border-l-google-blue space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-theme-primary flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-google-green" />
              Previous Answer Marked: <strong>{latestRecord.marks}/10</strong>
            </span>
          </div>
          <p className="text-xs text-theme-secondary">{latestRecord.feedback}</p>
          <p className="text-xs text-google-blue">
            <strong>Better pitch:</strong> {latestRecord.better_answer}
          </p>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-google-red">
          {errorMsg}
        </div>
      )}

      {/* Active Question & Answer Input */}
      <div className="google-card p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <span className="text-xs font-medium text-google-blue">Interviewer Question #{qIdx + 1}</span>
            <h4 className="text-base sm:text-lg font-normal text-theme-primary leading-relaxed">
              {currentQuestion}
            </h4>
          </div>
          <button
            onClick={() => speakQuestion(currentQuestion)}
            className="p-2 rounded-full bg-theme-surface-alt border border-theme text-theme-secondary hover:text-theme-primary cursor-pointer shrink-0"
            title="Read question aloud"
          >
            <Volume2 className="w-4 h-4" />
          </button>
        </div>

        <textarea
          rows={5}
          value={answerText}
          onChange={(e) => setAnswerText(e.target.value)}
          placeholder="Explain your answer clearly using your voice mic or by typing here..."
          className="w-full p-3.5 rounded-xl bg-theme-surface-alt border border-theme text-sm text-theme-primary focus:outline-none focus:border-google-blue resize-none"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={toggleMic}
            className={`btn-google-outlined text-xs py-2 px-4 ${
              isListening ? 'border-google-red text-google-red' : ''
            }`}
          >
            {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            <span>{isListening ? 'Stop Mic' : 'Answer by Voice'}</span>
          </button>

          <button
            onClick={handleSubmitAnswer}
            disabled={isGrading || !answerText.trim()}
            className="btn-google-primary text-xs py-2.5 px-5"
          >
            {isGrading ? <Loader className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            <span>{isGrading ? 'Grading...' : qIdx + 1 === project.questions.length ? 'Submit & View Score' : 'Submit Answer'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
