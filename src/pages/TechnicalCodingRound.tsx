import React, { useState } from 'react';
import {
  pickRandomProblem,
  type CodingDifficulty,
  type CodingLanguage,
  type LeetCodeProblem,
} from '../data/leetcodeProblems';
import { groqService, getGroqApiKey } from '../services/groq';
import { db } from '../services/supabase';
import {
  ArrowLeft,
  Shuffle,
  Sparkles,
  Play,
  Send,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Loader,
  Code2,
  Clock,
} from 'lucide-react';

interface TechnicalCodingRoundProps {
  onBackToDashboard: () => void;
  onOpenSettings: () => void;
}

const LANGUAGES: { id: CodingLanguage; label: string }[] = [
  { id: 'javascript', label: 'JavaScript' },
  { id: 'typescript', label: 'TypeScript' },
  { id: 'python', label: 'Python' },
  { id: 'java', label: 'Java' },
  { id: 'cpp', label: 'C++' },
];

interface EvalResult {
  passed: boolean;
  score: number;
  timeComplexity: string;
  spaceComplexity: string;
  testOutcomes: { caseName: string; passed: boolean; details: string }[];
  feedback: string;
  optimalApproach: string;
}

export const TechnicalCodingRound: React.FC<TechnicalCodingRoundProps> = ({
  onBackToDashboard,
  onOpenSettings,
}) => {
  const [difficulty, setDifficulty] = useState<CodingDifficulty>('Medium');
  const [problem, setProblem] = useState<LeetCodeProblem>(() => pickRandomProblem('Medium'));
  const [language, setLanguage] = useState<CodingLanguage>('javascript');
  const [code, setCode] = useState<string>(() => problem.starterCode.javascript);

  const [isGeneratingProblem, setIsGeneratingProblem] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [runOutput, setRunOutput] = useState<{
    mode: 'local_js' | 'ai_dry_run';
    summary: string;
    cases: { label: string; passed: boolean; details: string }[];
  } | null>(null);

  const [evalResult, setEvalResult] = useState<EvalResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const switchProblem = (nextProblem: LeetCodeProblem, nextLang: CodingLanguage = language) => {
    setProblem(nextProblem);
    setCode(nextProblem.starterCode[nextLang]);
    setRunOutput(null);
    setEvalResult(null);
    setErrorMsg(null);
  };

  const handleDifficultyChange = (nextDiff: CodingDifficulty) => {
    setDifficulty(nextDiff);
    switchProblem(pickRandomProblem(nextDiff, problem.id), language);
  };

  const handlePickRandom = () => {
    switchProblem(pickRandomProblem(difficulty, problem.id), language);
  };

  const handleGenerateAiProblem = async () => {
    if (!getGroqApiKey()) {
      setErrorMsg('Add a Groq API Key in Settings to generate new AI problems (or use Random Problem above).');
      onOpenSettings();
      return;
    }
    setIsGeneratingProblem(true);
    setErrorMsg(null);
    try {
      const fresh = await groqService.generateCodingProblem(difficulty);
      switchProblem(fresh, language);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to generate AI problem.');
    } finally {
      setIsGeneratingProblem(false);
    }
  };

  const handleLanguageChange = (nextLang: CodingLanguage) => {
    setLanguage(nextLang);
    setCode(problem.starterCode[nextLang]);
    setRunOutput(null);
  };

  const handleCodeKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const updated = code.substring(0, start) + '  ' + code.substring(end);
      setCode(updated);
      requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + 2;
      });
    }
  };

  const runLocalJsTests = (): {
    summary: string;
    cases: { label: string; passed: boolean; details: string }[];
  } | null => {
    if (language !== 'javascript' || !problem.jsTestCases || problem.jsTestCases.length === 0) {
      return null;
    }

    const cases: { label: string; passed: boolean; details: string }[] = [];
    try {
      const runner = new Function(
        '__fnArgs',
        `"use strict";\n${code}\nreturn ${problem.functionName}(...__fnArgs);`
      );

      for (const tc of problem.jsTestCases) {
        try {
          const clonedArgs = JSON.parse(JSON.stringify(tc.args));
          const actual = runner(clonedArgs);
          const passed = JSON.stringify(actual) === JSON.stringify(tc.expected);
          cases.push({
            label: tc.label,
            passed,
            details: passed
              ? `Output: ${JSON.stringify(actual)}`
              : `Expected ${JSON.stringify(tc.expected)}, got ${JSON.stringify(actual)}`,
          });
        } catch (err: any) {
          cases.push({
            label: tc.label,
            passed: false,
            details: `Runtime Error: ${err?.message || String(err)}`,
          });
        }
      }
    } catch (syntaxErr: any) {
      cases.push({
        label: 'Compilation / Syntax',
        passed: false,
        details: syntaxErr?.message || String(syntaxErr),
      });
    }

    const passedCount = cases.filter((c) => c.passed).length;
    return {
      summary: `${passedCount}/${cases.length} test cases passed in JavaScript runner.\n${cases
        .map((c) => `- ${c.label}: ${c.passed ? 'PASS' : 'FAIL'} (${c.details})`)
        .join('\n')}`,
      cases,
    };
  };

  const handleRunTests = async () => {
    setErrorMsg(null);
    setIsRunning(true);
    try {
      const localRes = runLocalJsTests();
      if (localRes) {
        setRunOutput({ mode: 'local_js', ...localRes });
        return;
      }

      if (!getGroqApiKey()) {
        setErrorMsg('Live in-browser execution works natively for JavaScript. Add a Groq API Key in Settings to dry-run Python/Java/C++/TypeScript.');
        onOpenSettings();
        return;
      }

      const aiRes = await groqService.evaluateCodingSolution(problem, language, code);
      setRunOutput({
        mode: 'ai_dry_run',
        summary: aiRes.feedback,
        cases: aiRes.testOutcomes.map((t) => ({
          label: t.caseName,
          passed: t.passed,
          details: t.details,
        })),
      });
    } catch (err: any) {
      setErrorMsg(err.message || 'Error running tests.');
    } finally {
      setIsRunning(false);
    }
  };

  const handleSubmitSolution = async () => {
    if (!getGroqApiKey()) {
      setErrorMsg('Please configure your Groq API Key in Settings to evaluate and score your code.');
      onOpenSettings();
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      const localRes = runLocalJsTests();
      if (localRes) {
        setRunOutput({ mode: 'local_js', ...localRes });
      }

      const result = await groqService.evaluateCodingSolution(
        problem,
        language,
        code,
        localRes?.summary
      );
      setEvalResult(result);

      await db.saveCodingResult({
        problem_id: problem.id,
        problem_title: `${problem.leetcodeNumber}. ${problem.title}`,
        difficulty: problem.difficulty,
        language,
        score: result.score,
        passed: result.passed,
        time_complexity: result.timeComplexity,
        space_complexity: result.spaceComplexity,
        feedback: result.feedback,
      });
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to evaluate submission.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const diffColor =
    problem.difficulty === 'Easy'
      ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
      : problem.difficulty === 'Medium'
      ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
      : 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800';

  const lineCount = code.split('\n').length;

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 space-y-4 animate-fade-in">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-theme">
        <div className="flex items-center gap-3 flex-wrap">
          <button
            onClick={onBackToDashboard}
            className="flex items-center gap-1 text-xs font-medium text-theme-secondary hover:text-theme-primary cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          <div className="h-4 w-px bg-theme-border" />
          <div className="flex items-center gap-1.5 text-sm font-medium text-theme-primary">
            <Code2 className="w-4 h-4 text-google-blue" />
            <span>Technical Coding Round</span>
          </div>
        </div>

        {/* Difficulty Picker & Problem Randomizer */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 rounded-full bg-neutral-100 dark:bg-[#1a1f29] border border-theme">
            {(['Easy', 'Medium', 'Hard'] as CodingDifficulty[]).map((d) => {
              const activeClass =
                d === 'Easy'
                  ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950 shadow-xs'
                  : d === 'Medium'
                  ? 'bg-amber-500 text-white dark:bg-amber-400 dark:text-slate-950 shadow-xs'
                  : 'bg-red-600 text-white dark:bg-red-500 dark:text-white shadow-xs';
              return (
                <button
                  key={d}
                  onClick={() => handleDifficultyChange(d)}
                  className={`px-3.5 py-1 rounded-full text-xs font-medium transition-all cursor-pointer ${
                    difficulty === d
                      ? activeClass
                      : 'text-neutral-600 dark:text-slate-300 hover:text-neutral-900 dark:hover:text-white'
                  }`}
                >
                  {d}
                </button>
              );
            })}
          </div>

          <button
            onClick={handlePickRandom}
            className="btn-google-outlined text-xs py-1.5 px-3"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>Random Problem</span>
          </button>

          <button
            onClick={handleGenerateAiProblem}
            disabled={isGeneratingProblem}
            className="btn-google-tonal text-xs py-1.5 px-3"
          >
            {isGeneratingProblem ? (
              <Loader className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            <span>AI Problem</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-google-red">
          {errorMsg}
        </div>
      )}

      {/* Split Workspace: Problem Description | Integrated IDE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* LEFT: LeetCode Problem Panel */}
        <div className="lg:col-span-5 google-card p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${diffColor}`}>
                {problem.difficulty}
              </span>
              <span className="text-xs font-mono text-theme-tertiary">
                LeetCode #{problem.leetcodeNumber}
              </span>
            </div>

            <h2 className="text-xl font-medium text-theme-primary">
              {problem.leetcodeNumber}. {problem.title}
            </h2>

            <div className="flex flex-wrap gap-1.5">
              {problem.tags.map((t) => (
                <span
                  key={t}
                  className="text-[11px] px-2 py-0.5 rounded-md bg-theme-surface-alt border border-theme text-theme-secondary"
                >
                  {t}
                </span>
              ))}
            </div>
          </div>

          <div className="text-xs sm:text-sm text-theme-secondary leading-relaxed whitespace-pre-line">
            {problem.description}
          </div>

          {/* Examples */}
          <div className="space-y-2.5">
            {problem.examples.map((ex, i) => (
              <div
                key={i}
                className="p-3 rounded-xl bg-theme-surface-alt border border-theme text-xs font-mono space-y-1"
              >
                <div className="font-semibold text-theme-primary font-sans">Example {i + 1}:</div>
                <div className="text-theme-secondary">
                  <span className="text-theme-tertiary">Input: </span>
                  {ex.input}
                </div>
                <div className="text-theme-secondary">
                  <span className="text-theme-tertiary">Output: </span>
                  {ex.output}
                </div>
                {ex.explanation && (
                  <div className="text-theme-tertiary font-sans pt-0.5">{ex.explanation}</div>
                )}
              </div>
            ))}
          </div>

          {/* Constraints */}
          {problem.constraints.length > 0 && (
            <div className="space-y-1.5 pt-1">
              <h4 className="text-xs font-semibold text-theme-primary uppercase tracking-wider">
                Constraints
              </h4>
              <ul className="list-disc pl-4 text-xs font-mono text-theme-secondary space-y-1">
                {problem.constraints.map((c, idx) => (
                  <li key={idx}>{c}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* RIGHT: Code Editor & Output */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="google-card overflow-hidden flex flex-col">
            {/* Editor Header */}
            <div className="px-4 py-2.5 bg-theme-surface-alt border-b border-theme flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <select
                  value={language}
                  onChange={(e) => handleLanguageChange(e.target.value as CodingLanguage)}
                  className="px-3 py-1.5 rounded-lg bg-theme-surface border border-theme text-xs font-medium text-theme-primary focus:outline-none focus:border-google-blue cursor-pointer"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.label}
                    </option>
                  ))}
                </select>
                <span className="text-[11px] text-theme-tertiary hidden sm:inline">
                  {language === 'javascript' && problem.jsTestCases?.length
                    ? 'Live browser runner ready'
                    : 'AI test runner & grader'}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCode(problem.starterCode[language])}
                  className="p-1.5 rounded-lg text-theme-tertiary hover:text-theme-primary hover:bg-theme-surface-hover cursor-pointer"
                  title="Reset starter code"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  onClick={handleRunTests}
                  disabled={isRunning || isSubmitting}
                  className="btn-google-outlined text-xs py-1.5 px-3.5"
                >
                  {isRunning ? <Loader className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                  <span>Run Tests</span>
                </button>
                <button
                  onClick={handleSubmitSolution}
                  disabled={isRunning || isSubmitting}
                  className="btn-google-primary text-xs py-1.5 px-4"
                >
                  {isSubmitting ? <Loader className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  <span>Submit</span>
                </button>
              </div>
            </div>

            {/* Monospace Code Editor with Line Numbers (Theme-Aware) */}
            <div className="flex bg-[#f8fafc] dark:bg-[#11151d] text-neutral-900 dark:text-[#e6edf3] font-mono text-xs sm:text-sm min-h-[340px] max-h-[420px] overflow-auto">
              <div
                aria-hidden="true"
                className="select-none py-4 px-3 text-right text-neutral-400 dark:text-slate-500 border-r border-neutral-200 dark:border-white/10 bg-[#eef2f6] dark:bg-[#0d1117] leading-6 min-w-[2.75rem]"
              >
                {Array.from({ length: Math.max(12, lineCount) }, (_, i) => (
                  <div key={i}>{i + 1}</div>
                ))}
              </div>
              <textarea
                value={code}
                onChange={(e) => setCode(e.target.value)}
                onKeyDown={handleCodeKeyDown}
                spellCheck={false}
                className="flex-1 p-4 bg-transparent text-neutral-900 dark:text-[#e6edf3] caret-blue-600 dark:caret-blue-400 focus:outline-none resize-none leading-6 min-h-[340px]"
              />
            </div>
          </div>

          {/* Test Runner Output */}
          {runOutput && (
            <div className="google-card p-4 space-y-2.5 animate-fade-in">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-theme-primary">
                  {runOutput.mode === 'local_js' ? 'JavaScript Test Results' : 'AI Dry-Run Test Results'}
                </span>
              </div>
              <div className="space-y-1.5">
                {runOutput.cases.map((c, idx) => (
                  <div
                    key={idx}
                    className={`p-2.5 rounded-lg border text-xs flex items-start gap-2 ${
                      c.passed
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                        : 'bg-red-50/70 dark:bg-red-950/30 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200'
                    }`}
                  >
                    {c.passed ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <span className="font-medium">{c.label}: </span>
                      <span className="font-mono">{c.details}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* AI Grading Report */}
          {evalResult && (
            <div className="google-card p-5 space-y-3 animate-fade-in">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-theme">
                <div className="flex items-center gap-2">
                  {evalResult.passed ? (
                    <CheckCircle2 className="w-5 h-5 text-google-green" />
                  ) : (
                    <XCircle className="w-5 h-5 text-google-red" />
                  )}
                  <h3 className="text-sm font-medium text-theme-primary">
                    {evalResult.passed ? 'Accepted — Strong Solution' : 'Needs Revision'}
                  </h3>
                </div>
                <div className="flex items-center gap-2 text-xs font-mono">
                  <span className="px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/50 text-google-blue font-semibold">
                    Score: {evalResult.score}/100
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-theme-surface-alt border border-theme text-theme-secondary flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {evalResult.timeComplexity} | {evalResult.spaceComplexity}
                  </span>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
                {evalResult.feedback}
              </p>

              <div className="p-3 rounded-xl bg-blue-50/50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/50 text-xs text-theme-primary">
                <strong className="text-google-blue block mb-1">Optimal Approach:</strong>
                {evalResult.optimalApproach}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
