import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import EmptyState from '../components/EmptyState';
import Loader from '../components/Loader';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

const tabs = [
  ['Activity', 'activity'],
  ['Quiz Results', 'quizzes'],
  ['Flashcards', 'flashcards']
];

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: 'easeOut' } }
};

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, updateStoredUser } = useAuth();

  const [profile, setProfile] = useState(null);
  const [dashboard, setDashboard] = useState(null);
  const [activeTab, setActiveTab] = useState('activity');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const [me, dashboardData] = await Promise.all([
          api.get('/users/me'),
          api.get('/dashboard')
        ]);

        setProfile(me);
        updateStoredUser(me);
        setDashboard(dashboardData);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const totals = dashboard?.totals || {};
  const dashboardSubjects = dashboard?.subjects || [];
  const totalQuizzes = Number(totals.quizzes || 0);
  const totalFlashcards = Number(totals.flashcards || 0);
  const streak = getStudyStreak(profile?.id || user?.id || user?.email);
  const joined = profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString() : 'Learning active';

  const subjectProgress = useMemo(() => {
    return dashboardSubjects.map((subject, index) => {
      const color = subject.color || autoSubjectColor(index);
      const notesCount = Number(subject.notesCount || 0);
      const flashCorrect = Number(subject.flashcardsKnown || 0);
      const flashReview = Number(subject.flashcardsReview || 0);
      const flashTotal = Number(subject.flashcardsReviewed || 0);
      const quizTotal = Number(subject.quizzesCount || 0);
      const submittedQuizzes = Number(subject.submittedQuizzes || 0);
      const quizCorrect = Number(subject.quizCorrect || 0);
      const quizWrong = Number(subject.quizWrong || 0);
      const quizAnswered = quizCorrect + quizWrong;
      const quizAccuracy = percentage(quizCorrect, quizAnswered);
      const flashAccuracy = percentage(flashCorrect, flashTotal);
      const noteActivity = Math.min(100, notesCount * 18);
      const progress = Number(subject.progress || 0);
      const activity = notesCount + quizTotal + flashTotal + Number(subject.summariesCount || 0);

      return {
        ...subject,
        color,
        notes: [],
        notesCount,
        quizzesAttempted: quizTotal,
        flashcardsReviewed: flashTotal,
        flashCorrect,
        flashReview,
        flashWrong: flashReview,
        mcqCorrect: 0,
        mcqWrong: 0,
        mcqTotal: 0,
        tfCorrect: 0,
        tfWrong: 0,
        tfTotal: 0,
        trueCount: 0,
        falseCount: 0,
        correctAnswers: quizCorrect,
        wrongAnswers: quizWrong,
        quizAccuracy,
        flashAccuracy,
        noteActivity,
        progress,
        activity
      };
    });
  }, [dashboardSubjects]);

  const recentNotes = (dashboard?.recentNotes || []).slice(0, 3);

  if (loading) return <Loader label="Loading dashboard..." />;

  return (
    <div className="student-dashboard activity-dashboard">
      {error && <div className="alert error">{error}</div>}

      <nav className="student-dashboard-tabs" aria-label="Dashboard sections">
        {tabs.map(([label, id]) => (
          <button
            type="button"
            key={id}
            className={activeTab === id ? 'active' : ''}
            onClick={() => setActiveTab(id)}
          >
            {label}
          </button>
        ))}
      </nav>

      {activeTab === 'activity' && (
        <motion.div className="student-tab-view activity-tab" initial="hidden" animate="show" variants={fadeUp}>
          <StudentHero name={profile?.name || user?.name || 'Student'} streak={streak} joined={joined} />
          <ActivityStatCards
            subjects={Number(totals.subjects || 0)}
            notes={Number(totals.notes || 0)}
            quizzes={totalQuizzes || subjectProgress.reduce((sum, item) => sum + item.quizzesAttempted, 0)}
            flashcards={totalFlashcards || subjectProgress.reduce((sum, item) => sum + item.flashcardsReviewed, 0)}
          />
          <RecentNotes notes={recentNotes} navigate={navigate} />
          <CourseProgressCards subjects={subjectProgress} navigate={navigate} />
          <WeeklyReportChart subjects={subjectProgress} weekly={dashboard?.weekly || []} />
        </motion.div>
      )}

      {activeTab === 'quizzes' && (
        <motion.div className="student-tab-view" initial="hidden" animate="show" variants={fadeUp}>
          <section className="student-dashboard-section">
            <SectionTitle title="Quiz Results" />
            {subjectProgress.length ? (
              <div className="dashboard-analytics-grid">
                {subjectProgress.map((subject) => (
                  <QuizAnalyticsCard key={subject.id} subject={subject} />
                ))}
              </div>
            ) : (
              <EmptyState title="No quiz results yet" message="Generate and submit quizzes to see analytics here." />
            )}
          </section>
        </motion.div>
      )}

      {activeTab === 'flashcards' && (
        <motion.div className="student-tab-view" initial="hidden" animate="show" variants={fadeUp}>
          <section className="student-dashboard-section">
            <SectionTitle title="Flashcards" />
            {subjectProgress.length ? (
              <div className="dashboard-analytics-grid">
                {subjectProgress.map((subject) => (
                  <FlashcardAnalyticsCard key={subject.id} subject={subject} navigate={navigate} />
                ))}
              </div>
            ) : (
              <EmptyState title="No flashcard results yet" message="Generate flashcards to start tracking revision." />
            )}
          </section>
        </motion.div>
      )}
    </div>
  );
}

function StudentHero({ name, streak, joined }) {
  return (
    <section className="student-hero clean-hero">
      <div>
        <span className="student-pill">Welcome back,</span>
        <h1>{name}</h1>
        <p>Your personal AI study control center is ready.</p>
      </div>
      <div className="hero-study-card">
        <span>Study Streak</span>
        <strong>{streak} Days</strong>
        <small>Joined {joined}</small>
      </div>
    </section>
  );
}

function ActivityStatCards({ subjects, notes, quizzes, flashcards }) {
  const cards = [
    [subjects, 'Subjects', 'Learning spaces', 'teal'],
    [notes, 'Notes', 'Study files', 'cyan'],
    [quizzes, 'Quizzes', 'Practice sessions', 'indigo'],
    [flashcards, 'Flashcards', 'Revision cards', 'emerald']
  ];

  return (
    <section className="activity-stat-grid" aria-label="Learning activity totals">
      {cards.map(([value, label, subtitle, tone]) => (
        <motion.article key={label} className={`ai-stat-card tone-${tone}`} whileHover={{ y: -6 }}>
          <i aria-hidden="true" />
          <strong>{value || 0}</strong>
          <span>{label}</span>
          <small>{subtitle}</small>
        </motion.article>
      ))}
    </section>
  );
}

function RecentNotes({ notes, navigate }) {
  return (
    <section className="student-dashboard-section">
      <SectionTitle title="Recent Notes" />
      {notes.length ? (
        <div className="recent-notes-grid refined-notes">
          {notes.map((note) => (
            <article className="student-note-card" key={note.id}>
              <div className="note-file-chip" style={{ background: note.subjectColor || '#14B8A6' }}>
                {(note.fileType || 'file').slice(0, 3).toUpperCase()}
              </div>
              <div>
                <h3>{note.title}</h3>
                <p>{note.subjectName} / {note.createdAt ? new Date(note.createdAt).toLocaleDateString() : 'Recently'}</p>
              </div>
              <div className="note-actions-clean">
                <button type="button" onClick={() => navigate(`/notes/${note.id}`)}>View</button>
                <button type="button" onClick={() => navigate(`/chat/${note.subjectId}`)}>Chat</button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState title="No recent notes" message="Upload notes to see your newest learning material here." actionLabel="Upload Notes" onAction={() => navigate('/upload')} />
      )}
    </section>
  );
}

function CourseProgressCards({ subjects, navigate }) {
  return (
    <section className="student-dashboard-section">
      <SectionTitle title="Course Progress" />
      {subjects.length ? (
        <div className="course-progress-grid">
          {subjects.map((subject) => (
            <motion.article
              className="course-progress-card"
              key={subject.id}
              style={{ '--subject-color': subject.color, '--progress': `${subject.progress}%` }}
              whileHover={{ y: -5 }}
              onClick={() => navigate(`/subjects/${subject.id}`)}
            >
              <div className="course-ring">
                <span>{subject.progress}%</span>
              </div>
              <h3>{subject.name}</h3>
              <div className="course-count-row">
                <div>
                  <span>Notes</span>
                  <strong>{subject.notesCount}</strong>
                </div>
                <div>
                  <span>Quizzes</span>
                  <strong>{subject.quizzesAttempted}</strong>
                </div>
                <div>
                  <span>Flashcards</span>
                  <strong>{subject.flashcardsReviewed}</strong>
                </div>
              </div>
              <div className="course-sparkline" aria-label="Subject progress graph">
                {getCourseSparkline(subject).map((value, index) => (
                  <i key={`${subject.id}-spark-${index}`} style={{ height: `${value}%` }} />
                ))}
              </div>
            </motion.article>
          ))}
        </div>
      ) : (
        <EmptyState title="No courses yet" message="Add subjects and upload notes to build course progress." actionLabel="Add Subject" onAction={() => navigate('/subjects')} />
      )}
    </section>
  );
}

function WeeklyReportChart({ subjects, weekly = [] }) {
  const days = weekly.length ? weekly : getWeeklyProgressDays(subjects);
  const max = Math.max(10, Math.ceil(Math.max(...days.map((day) => day.score), 1) / 10) * 10);
  const gridLines = Array.from({ length: 6 }, (_, index) => Math.round((max / 5) * (5 - index)));

  return (
    <section className="student-dashboard-section weekly-report-panel">
      <SectionTitle title="Weekly Report" />
      {subjects.length ? (
        <div className="weekly-score-chart">
          <div className="weekly-y-axis">
            {gridLines.map((line) => <span key={line}>{line}</span>)}
          </div>
          <div className="weekly-plot">
            <div className="weekly-grid-lines">
              {gridLines.map((line) => <i key={line} />)}
            </div>
            <div className="weekly-bars">
              {days.map((day, index) => (
                <div className="weekly-score-bar-group" key={day.key}>
                  <motion.div
                    className="weekly-score-bar"
                    title={`${day.label}: ${day.score}`}
                    initial={{ height: 0 }}
                    animate={{ height: `${Math.max(day.score ? 6 : 0, (day.score / max) * 100)}%` }}
                    transition={{ duration: 0.55, delay: index * 0.04 }}
                  />
                  <span>{index + 1}</span>
                </div>
              ))}
            </div>
          </div>
          <strong className="weekly-chart-caption">Progress score across 7 days</strong>
        </div>
      ) : (
        <EmptyState title="No weekly activity yet" message="Activity appears after subjects, notes, quizzes, or flashcards exist." />
      )}
    </section>
  );
}

function QuizAnalyticsCard({ subject }) {
  const lastAttempt = subject.lastQuizAt || subject.updatedAt || subject.notes?.[0]?.createdAt;

  return (
    <article className="analytics-card quiz-analytics-card" style={{ '--subject-color': subject.color }}>
      <div className="analytics-card-head">
        <div>
          <h3>{subject.name}</h3>
          <p>Quiz performance overview</p>
        </div>
        <div className="quiz-card-ring" style={{ '--score': `${subject.quizAccuracy}%` }}>
          <strong>{subject.quizAccuracy}%</strong>
        </div>
      </div>

      <div className="quiz-stat-matrix">
        <div><span>Total Quizzes</span><strong>{subject.quizzesAttempted}</strong></div>
        <div><span>MCQs</span><strong>{subject.mcqTotal}</strong></div>
        <div><span>True/False</span><strong>{subject.tfTotal}</strong></div>
        <div><span>Last Attempt</span><strong>{lastAttempt ? relativeDate(lastAttempt) : 'No attempts'}</strong></div>
      </div>

      <div className="quiz-main-chart">
        <div className="quiz-donut" style={{ '--correct': `${subject.quizAccuracy}%` }}>
          <span>{subject.correctAnswers}</span>
          <small>Correct</small>
        </div>
        <div className="quiz-chart-copy">
          <h4>Correct vs Wrong</h4>
          <div className="quiz-legend-row">
            <span><i /> Correct</span>
            <span><i className="wrong" /> Wrong</span>
          </div>
        </div>
      </div>
    </article>
  );
}

function getCourseSparkline(subject) {
  const base = Math.max(8, subject.progress);
  return [
    subject.notesCount * 18,
    subject.quizzesAttempted * 22,
    subject.flashcardsReviewed * 16,
    subject.noteActivity,
    subject.quizAccuracy,
    subject.flashAccuracy,
    base
  ].map((value, index) => Math.max(10, Math.min(100, Number(value || 0) + index * 2)));
}

function relativeDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Recent';

  const diffDays = Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return '1 day ago';
  return `${diffDays} days ago`;
}

function FlashcardAnalyticsCard({ subject }) {
  const correctPercent = percentage(subject.flashCorrect, subject.flashcardsReviewed);

  return (
    <article className="analytics-card flash-analytics-card" style={{ '--subject-color': subject.color }}>
      <div className="analytics-card-head">
        <div>
          <h3>{subject.name}</h3>
        </div>
        <strong>{correctPercent}%</strong>
      </div>
      <div className="flash-analytics-lines">
        <ResultLine label="Total solved" value={subject.flashcardsReviewed} max={Math.max(1, subject.flashcardsReviewed)} color="#3B82F6" />
        <ResultLine label="Correct" value={subject.flashCorrect} max={Math.max(1, subject.flashcardsReviewed)} color="#14B8A6" />
        <ResultLine label="Wrong" value={subject.flashWrong} max={Math.max(1, subject.flashcardsReviewed)} color="#EF4444" />
        <ResultLine label="Review" value={subject.flashReview} max={Math.max(1, subject.flashcardsReviewed)} color="#F97316" />
      </div>
    </article>
  );
}

function Bar({ label, value, percent, color }) {
  return (
    <div>
      <strong>{value}</strong>
      <i style={{ height: `${Math.max(4, percent)}%`, background: color }} />
      <span>{label}</span>
      <small>{percent}%</small>
    </div>
  );
}

function HBar({ label, value, color }) {
  const width = Math.min(100, Math.max(8, Number(value || 0) * 18));

  return (
    <div className="hbar-row">
      <span>{label}</span>
      <i><b style={{ width: `${width}%`, background: color }} /></i>
      <strong>{value || 0}</strong>
    </div>
  );
}

function ResultLine({ label, value, max, color }) {
  const width = Math.min(100, (Number(value || 0) / Math.max(1, max)) * 100);

  return (
    <div className="result-line">
      <span>{label}</span>
      <i><b style={{ width: `${width}%`, background: color }} /></i>
      <strong>{value || 0}</strong>
    </div>
  );
}

function SectionTitle({ eyebrow, title }) {
  return (
    <div className="student-section-heading">
      {eyebrow && <span>{eyebrow}</span>}
      <h2>{title}</h2>
    </div>
  );
}

function getStudyStreak(userId) {
  const key = `mate_ai_streak_${userId || 'guest'}`;
  const today = new Date();
  const saved = JSON.parse(localStorage.getItem(key) || 'null');

  if (!saved) {
    localStorage.setItem(key, JSON.stringify({ lastLogin: today.toISOString(), streak: 1 }));
    return 1;
  }

  const last = new Date(saved.lastLogin);
  const diffHours = Math.floor((today - last) / (1000 * 60 * 60));

  if (diffHours < 24) return saved.streak || 1;

  if (diffHours >= 24 && diffHours < 48) {
    const next = (saved.streak || 0) + 1;
    localStorage.setItem(key, JSON.stringify({ lastLogin: today.toISOString(), streak: next }));
    return next;
  }

  localStorage.setItem(key, JSON.stringify({ lastLogin: today.toISOString(), streak: 1 }));
  return 1;
}

function autoSubjectColor(index) {
  const palette = ['#14B8A6', '#3B82F6', '#8B5CF6', '#F97316', '#EF4444', '#22C55E', '#06B6D4', '#A855F7'];
  return palette[index % palette.length];
}

function percentage(value, total) {
  return total ? Math.round((Number(value || 0) / total) * 100) : 0;
}

function averageOf(values) {
  const real = values.filter((value) => Number.isFinite(value));
  return real.length ? real.reduce((sum, value) => sum + value, 0) / real.length : 0;
}

function totalIfAny(...values) {
  return values.reduce((sum, value) => sum + Number(value || 0), 0);
}

function getWeeklyProgressDays(subjects) {
  const today = new Date();
  const days = Array.from({ length: 7 }, (_, offset) => {
    const date = new Date(today);
    date.setDate(today.getDate() - (6 - offset));
    date.setHours(0, 0, 0, 0);

    return {
      key: date.toISOString(),
      date,
      label: date.toLocaleDateString(undefined, { weekday: 'short' }),
      score: 0
    };
  });

  subjects.forEach((subject) => {
    subject.notes.forEach((note) => {
      if (!note.createdAt) return;

      const noteDate = new Date(note.createdAt);
      noteDate.setHours(0, 0, 0, 0);

      const day = days.find((item) => item.date.getTime() === noteDate.getTime());
      if (day) {
        day.score += Math.max(1, Math.round(subject.progress / Math.max(1, subject.notesCount)));
      }
    });
  });

  const totalActivity = days.reduce((sum, day) => sum + day.score, 0);
  if (!totalActivity) {
    const todayScore = Math.round(averageOf(subjects.map((subject) => subject.progress)));
    days[days.length - 1].score = todayScore;
  }

  return days.map((day) => ({ ...day, score: Math.min(100, day.score) }));
}
