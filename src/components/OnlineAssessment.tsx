import React, { useState, useEffect, useRef } from 'react';
import { groqService, getGroqApiKey } from '../services/groq';
import { db, type OAAssessmentResult, type OACategoryScore } from '../services/supabase';
import { OA_FALLBACK_BANK, type OAMcqQuestion } from '../data/oaFallbackBank';
import {
  ArrowLeft,
  Clock,
  CheckCircle2,
  XCircle,
  Flag,
  ChevronLeft,
  ChevronRight,
  Loader,
  Sparkles,
  RotateCcw,
  Award,
  AlertTriangle,
} from 'lucide-react';

interface OnlineAssessmentProps {
  onBackToDashboard: () => void;
  onOpenSettings: () => void;
}

const EXAM_DURATION_SECONDS = 40 * 60;

export const OnlineAssessment: React.FC<OnlineAssessmentProps> = ({
  onBackToDashboard,
  onOpenSettings,
}) => {
  const [questions, setQuestions] = useState<OAMcqQuestion[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadNote, setLoadNote] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const answersRef = useRef<Record<string, number>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [timeLeft, setTimeLeft] = useState(EXAM_DURATION_SECONDS);
  const [submittedResult, setSubmittedResult] = useState<OAAssessmentResult | null>(null);
  const [showReview, setShowReview] = useState(false);

  const loadQuestions = async () => {
    setIsLoading(true);
    setLoadNote(null);
    setSubmittedResult(null);
    setShowReview(false);
    setAnswers({});
    answersRef.current = {};
    setFlagged({});
    setCurrentIndex(0);
    setTimeLeft(EXAM_DURATION_SECONDS);

    try {
      if (!getGroqApiKey()) {
        setQuestions(OA_FALLBACK_BANK);
        setLoadNote('Using built-in 40-question OA set (add a Groq API key in Settings for fresh AI-generated questions).');
      } else {
        const generated = await groqService.generateOAMcqs();
        setQuestions(generated);
      }
    } catch {
      setQuestions(OA_FALLBACK_BANK);
      setLoadNote('Loaded built-in 40-question OA set.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadQuestions();
  }, []);

  useEffect(() => {
    if (isLoading || submittedResult || questions.length === 0) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isLoading, submittedResult, questions.length]);

  const handleSelectOption = (qId: string, optIndex: number) => {
    if (submittedResult) return;
    setAnswers((prev) => {
      const next = { ...prev, [qId]: optIndex };
      answersRef.current = next;
      return next;
    });
  };

  const toggleFlag = (qId: string) => {
    setFlagged((prev) => ({ ...prev, [qId]: !prev[qId] }));
  };

  const handleSubmit = async () => {
    if (submittedResult || questions.length === 0) return;

    const currentAnswers = answersRef.current;
    const categoryMap = new Map<string, { correct: number; total: number }>();
    let totalCorrect = 0;

    for (const q of questions) {
      const entry = categoryMap.get(q.category) || { correct: 0, total: 0 };
      entry.total += 1;
      if (currentAnswers[q.id] === q.correctIndex) {
        entry.correct += 1;
        totalCorrect += 1;
      }
      categoryMap.set(q.category, entry);
    }

    const breakdown: OACategoryScore[] = Array.from(categoryMap.entries()).map(
      ([category, stats]) => ({
        category,
        correct: stats.correct,
        total: stats.total,
      })
    );

    const elapsedSeconds = Math.max(1, EXAM_DURATION_SECONDS - timeLeft);
    const saved = await db.saveOAResult({
      total_questions: questions.length,
      correct_count: totalCorrect,
      score_percent: Math.round((totalCorrect / questions.length) * 100),
      duration_seconds: elapsedSeconds,
      category_breakdown: breakdown,
    });

    setSubmittedResult(saved);
  };

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${rem.toString().padStart(2, '0')}`;
  };

  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto py-28 px-4 text-center space-y-4">
        <Loader className="w-8 h-8 text-google-blue animate-spin mx-auto" />
        <h2 className="text-xl font-normal text-theme-primary">
          Preparing 40-Question Online Assessment...
        </h2>
        <p className="text-xs text-theme-secondary max-w-md mx-auto">
          Generating Quantitative Aptitude, Logical Reasoning, Verbal Ability, OOPS, DBMS, OS, and Computer Networks questions.
        </p>
      </div>
    );
  }

  // RESULTS SCREEN
  if (submittedResult) {
    const passed = submittedResult.score_percent >= 60;
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6 animate-fade-in">
        <div className="flex items-center justify-between">
          <button
            onClick={onBackToDashboard}
            className="flex items-center gap-1.5 text-xs font-medium text-theme-secondary hover:text-theme-primary cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </button>
          <button
            onClick={loadQuestions}
            className="btn-google-tonal text-xs py-2 px-4"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Retake New 40-MCQ Test</span>
          </button>
        </div>

        {/* Summary Card */}
        <div className="google-card p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                passed
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                  : 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              <span>{passed ? 'Cleared OA Cutoff (60%+)' : 'Below Cutoff — Review Fundamentals'}</span>
            </span>
            <h2 className="text-2xl font-normal text-theme-primary">
              Online Assessment Result
            </h2>
            <p className="text-xs text-theme-secondary">
              You answered <strong>{submittedResult.correct_count}</strong> out of{' '}
              <strong>{submittedResult.total_questions}</strong> correctly in{' '}
              {Math.max(1, Math.round(submittedResult.duration_seconds / 60))} min.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-theme-surface-alt border border-theme text-center min-w-[140px]">
            <span className="text-xs text-theme-tertiary block">Score</span>
            <span className="text-4xl font-normal text-theme-primary">
              {submittedResult.score_percent}%
            </span>
            <span className="text-xs font-mono text-google-blue block mt-1">
              {submittedResult.correct_count} / {submittedResult.total_questions}
            </span>
          </div>
        </div>

        {/* Section Breakdown */}
        <div className="google-card p-6 space-y-4">
          <h3 className="text-sm font-medium text-theme-primary">Topic Breakdown</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {submittedResult.category_breakdown.map((cat) => {
              const pct = Math.round((cat.correct / cat.total) * 100);
              return (
                <div key={cat.category} className="p-4 rounded-xl bg-theme-surface-alt border border-theme space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-theme-primary">{cat.category}</span>
                    <span className="font-mono text-theme-secondary">
                      {cat.correct}/{cat.total} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
                    <div
                      className="h-full bg-blue-600 dark:bg-blue-500 rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Toggle Answer Review */}
        <div className="flex justify-center">
          <button
            onClick={() => setShowReview(!showReview)}
            className="btn-google-outlined text-xs"
          >
            {showReview ? 'Hide Answer Key & Explanations' : 'Review All 40 Questions & Explanations'}
          </button>
        </div>

        {showReview && (
          <div className="space-y-3">
            {questions.map((q, idx) => {
              const userChoice = answers[q.id];
              const isCorrect = userChoice === q.correctIndex;
              return (
                <div key={q.id} className="google-card p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-theme-surface-alt border border-theme text-theme-tertiary">
                        Q{idx + 1} • {q.category}
                      </span>
                      <p className="text-sm font-medium text-theme-primary pt-1">{q.question}</p>
                    </div>
                    {isCorrect ? (
                      <CheckCircle2 className="w-5 h-5 text-google-green shrink-0" />
                    ) : (
                      <XCircle className="w-5 h-5 text-google-red shrink-0" />
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {q.options.map((opt, oi) => {
                      const isRightOpt = oi === q.correctIndex;
                      const isPicked = oi === userChoice;
                      return (
                        <div
                          key={oi}
                          className={`p-2.5 rounded-lg border ${
                            isRightOpt
                              ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                              : isPicked
                              ? 'bg-red-50 dark:bg-red-950/30 border-red-300 dark:border-red-800 text-red-800 dark:text-red-200'
                              : 'bg-theme-surface-alt border-theme text-theme-secondary'
                          }`}
                        >
                          <span className="font-mono mr-1.5">{String.fromCharCode(65 + oi)}.</span>
                          {opt}
                        </div>
                      );
                    })}
                  </div>

                  <p className="text-xs text-theme-secondary bg-theme-surface-alt p-3 rounded-lg border border-theme">
                    <strong className="text-theme-primary">Explanation: </strong>
                    {q.explanation}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  const currentQ = questions[currentIndex];
  const answeredCount = Object.keys(answers).length;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 space-y-5 animate-fade-in">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-theme">
        <div className="flex items-center gap-3">
          <button
            onClick={onBackToDashboard}
            className="flex items-center gap-1 text-xs font-medium text-theme-secondary hover:text-theme-primary cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Exit OA</span>
          </button>
          <div className="h-4 w-px bg-theme-border" />
          <span className="text-sm font-medium text-theme-primary">
            Round 1: Online Assessment ({questions.length} MCQs)
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs font-mono text-theme-secondary">
            Answered {answeredCount}/{questions.length}
          </span>
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-theme-surface-alt border border-theme text-xs font-mono text-theme-primary">
            <Clock className="w-3.5 h-3.5 text-google-blue" />
            <span>{formatTime(timeLeft)}</span>
          </div>
          <button
            onClick={handleSubmit}
            className="btn-google-primary text-xs py-2 px-4"
          >
            Submit Test
          </button>
        </div>
      </div>

      {loadNote && (
        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{loadNote}</span>
          </div>
          {!getGroqApiKey() && (
            <button onClick={onOpenSettings} className="underline font-medium cursor-pointer shrink-0">
              Add API Key
            </button>
          )}
        </div>
      )}

      {/* Main Split: Question Card + 1..40 Navigator */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 google-card p-6 flex flex-col justify-between space-y-6 min-h-[420px]">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 dark:bg-blue-950/50 text-google-blue border border-blue-200 dark:border-blue-900">
                  Question {currentIndex + 1} of {questions.length}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-theme-surface-alt border border-theme text-theme-secondary">
                  {currentQ.category}
                </span>
              </div>

              <button
                onClick={() => toggleFlag(currentQ.id)}
                className={`flex items-center gap-1 text-xs px-2.5 py-1 rounded-full border cursor-pointer transition-colors ${
                  flagged[currentQ.id]
                    ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 text-amber-700 dark:text-amber-300'
                    : 'border-theme text-theme-tertiary hover:text-theme-primary'
                }`}
              >
                <Flag className="w-3.5 h-3.5" />
                <span>{flagged[currentQ.id] ? 'Flagged' : 'Flag'}</span>
              </button>
            </div>

            <h3 className="text-base sm:text-lg font-normal text-theme-primary leading-relaxed">
              {currentQ.question}
            </h3>

            <div className="space-y-2.5 pt-2">
              {currentQ.options.map((opt, oi) => {
                const selected = answers[currentQ.id] === oi;
                return (
                  <button
                    key={oi}
                    onClick={() => handleSelectOption(currentQ.id, oi)}
                    className={`w-full text-left p-3.5 rounded-xl border text-sm transition-all cursor-pointer flex items-start gap-3 ${
                      selected
                        ? 'bg-blue-50/80 dark:bg-blue-950/50 border-google-blue ring-1 ring-google-blue text-theme-primary font-medium'
                        : 'bg-theme-surface-alt/60 border-theme hover:border-theme-hover text-theme-secondary hover:text-theme-primary'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-mono shrink-0 ${
                        selected
                          ? 'bg-blue-600 dark:bg-blue-500 text-white'
                          : 'bg-theme-surface border border-theme text-theme-tertiary'
                      }`}
                    >
                      {String.fromCharCode(65 + oi)}
                    </span>
                    <span className="pt-0.5">{opt}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Prev / Next Footer */}
          <div className="flex items-center justify-between pt-4 border-t border-theme">
            <button
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              disabled={currentIndex === 0}
              className="btn-google-outlined text-xs py-2 px-4 disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            {currentIndex < questions.length - 1 ? (
              <button
                onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
                className="btn-google-primary text-xs py-2 px-5"
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button onClick={handleSubmit} className="btn-google-primary text-xs py-2 px-5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Finish & Score Test</span>
              </button>
            )}
          </div>
        </div>

        {/* Question Palette */}
        <div className="google-card p-5 space-y-4 h-fit">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-medium uppercase tracking-wider text-theme-tertiary">
              Question Palette
            </h4>
            <span className="text-xs font-mono text-theme-secondary">
              {answeredCount}/{questions.length}
            </span>
          </div>

          <div className="grid grid-cols-8 sm:grid-cols-10 lg:grid-cols-5 gap-1.5">
            {questions.map((q, idx) => {
              const isCurrent = idx === currentIndex;
              const isAnswered = answers[q.id] !== undefined;
              const isFlagged = flagged[q.id];
              return (
                <button
                  key={q.id}
                  onClick={() => setCurrentIndex(idx)}
                  className={`h-8 rounded-lg text-xs font-mono transition-all cursor-pointer border ${
                    isCurrent
                      ? 'border-google-blue ring-2 ring-google-blue/30 font-semibold bg-blue-50 dark:bg-blue-950/60 text-google-blue'
                      : isFlagged
                      ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300'
                      : isAnswered
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                      : 'bg-theme-surface-alt border-theme text-theme-tertiary hover:text-theme-primary'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-3 pt-2 border-t border-theme text-[11px] text-theme-tertiary">
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-xs bg-emerald-400/60 inline-block" /> Answered
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-xs bg-amber-400/60 inline-block" /> Flagged
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-xs bg-theme-surface-alt border border-theme inline-block" /> Unvisited
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
