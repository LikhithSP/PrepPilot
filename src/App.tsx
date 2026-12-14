import { useState, useEffect } from 'react';
import { Dashboard } from './components/Dashboard';
import { MockInterview } from './components/MockInterview';
import { Evaluation } from './components/Evaluation';
import { OnlineAssessment } from './components/OnlineAssessment';
import { TechnicalCodingRound } from './components/TechnicalCodingRound';
import { ProjectCoach } from './components/ProjectCoach';
import { SettingsModal } from './components/SettingsModal';
import { db, type Profile } from './services/supabase';
import { Settings, Sun, Moon, Compass } from 'lucide-react';

type Page = 'dashboard' | 'oa' | 'coding' | 'projects' | 'interview' | 'evaluation';
type Theme = 'light' | 'dark';

function App() {
  const [page, setPage] = useState<Page>('dashboard');
  const [profile, setProfile] = useState<Profile | null>(null);
  const [activeInterviewId, setActiveInterviewId] = useState<string | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [theme, setTheme] = useState<Theme>('light');

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') as Theme | null;
    if (savedTheme) {
      setTheme(savedTheme);
      document.documentElement.classList.toggle('dark', savedTheme === 'dark');
    }
    db.getProfile().then(setProfile).catch(console.error);
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    document.documentElement.classList.toggle('dark', newTheme === 'dark');
    localStorage.setItem('theme', newTheme);
  };

  const startInterview = (id: string) => {
    setActiveInterviewId(id);
    setPage('interview');
  };

  const viewEvaluation = (id: string) => {
    setActiveInterviewId(id);
    setPage('evaluation');
  };

  const completeInterview = (id: string) => {
    setActiveInterviewId(id);
    setPage('evaluation');
  };

  const pageLabel =
    page === 'oa'
      ? 'Online Assessment'
      : page === 'coding'
      ? 'Technical Coding'
      : page === 'projects'
      ? 'Project Coach'
      : page === 'interview'
      ? 'Voice Interview'
      : page === 'evaluation'
      ? 'Evaluation Report'
      : 'Interview Studio';

  return (
    <div className="min-h-screen bg-theme-background text-theme-primary">
      {/* Floating Capsule Glass Header */}
      <header className="sticky top-0 z-40 px-4 sm:px-6 pt-3 pb-1 pointer-events-none">
        <div className="pointer-events-auto max-w-6xl mx-auto px-3 sm:px-4 h-13 rounded-full bg-white/85 dark:bg-[#131720]/85 backdrop-blur-xl border border-black/8 dark:border-white/10 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.08)] dark:shadow-[0_8px_24px_-4px_rgba(0,0,0,0.5)] flex items-center justify-between transition-all">
          <div
            onClick={() => setPage('dashboard')}
            className="flex items-center gap-2.5 cursor-pointer select-none pl-1"
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 via-blue-500 to-indigo-500 flex items-center justify-center text-white shadow-sm shadow-blue-500/25">
              <Compass className="w-4 h-4 text-white" />
            </div>
            <span className="text-base sm:text-lg font-medium text-theme-primary tracking-tight font-google">
              PrepPilot
            </span>
            <span className="hidden sm:inline-block h-4 w-px bg-theme-border mx-0.5" />
            <span className="hidden sm:inline-block text-xs font-medium text-theme-tertiary">
              {pageLabel}
            </span>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-full bg-neutral-100/80 dark:bg-white/5 border border-black/5 dark:border-white/10">
            <button
              onClick={toggleTheme}
              className="w-8 h-8 rounded-full flex items-center justify-center text-theme-secondary hover:text-theme-primary hover:bg-white dark:hover:bg-white/10 transition-all cursor-pointer"
              title={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
            >
              {theme === 'light' ? (
                <Moon className="w-4 h-4 stroke-[1.8]" />
              ) : (
                <Sun className="w-4 h-4 stroke-[1.8]" />
              )}
            </button>

            <button
              onClick={() => setIsSettingsOpen(true)}
              className="flex items-center gap-1.5 px-3 h-8 rounded-full text-xs font-medium text-theme-secondary hover:text-theme-primary hover:bg-white dark:hover:bg-white/10 transition-all cursor-pointer"
              title="Settings & API Key"
            >
              <Settings className="w-3.5 h-3.5 stroke-[1.8]" />
              <span className="hidden sm:inline">Settings</span>
            </button>
          </div>
        </div>
      </header>

      <main className="animate-fade-in pb-16">
        {page === 'dashboard' && (
          <Dashboard
            profile={profile}
            onProfileUpdated={setProfile}
            onStartOA={() => setPage('oa')}
            onStartCoding={() => setPage('coding')}
            onStartProjectCoach={() => setPage('projects')}
            onStartVoiceInterview={startInterview}
            onViewEvaluation={viewEvaluation}
            onOpenSettings={() => setIsSettingsOpen(true)}
          />
        )}
        {page === 'oa' && (
          <OnlineAssessment
            onBackToDashboard={() => setPage('dashboard')}
            onOpenSettings={() => setIsSettingsOpen(true)}
          />
        )}
        {page === 'coding' && (
          <TechnicalCodingRound
            onBackToDashboard={() => setPage('dashboard')}
            onOpenSettings={() => setIsSettingsOpen(true)}
          />
        )}
        {page === 'projects' && (
          <ProjectCoach
            profile={profile}
            onBackToDashboard={() => setPage('dashboard')}
            onOpenSettings={() => setIsSettingsOpen(true)}
          />
        )}
        {page === 'interview' && activeInterviewId && (
          <MockInterview
            interviewId={activeInterviewId}
            onInterviewComplete={completeInterview}
            onBackToDashboard={() => setPage('dashboard')}
          />
        )}
        {page === 'evaluation' && activeInterviewId && (
          <Evaluation
            interviewId={activeInterviewId}
            onBackToDashboard={() => setPage('dashboard')}
          />
        )}
      </main>

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />
    </div>
  );
}

export default App;
