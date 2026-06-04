import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import Button from '../components/Button';
import Loader from '../components/Loader';
import { api } from '../services/api';

const questionTypes = [
  { label: 'MCQ', value: 'mcq' },
  { label: 'True/False', value: 'true_false' }
];

const quizTips = ['Choose one note only', 'Maximum 10 questions', 'Select MCQ or True/False', 'Review answers after submit'];

const fadeUp = {
  hidden: { opacity: 0, y: 22 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: 'easeOut' } }
};

const getStudyTextFitClass = (text = '') => {
  const length = String(text).trim().length;
  if (length > 320) return 'text-fit-xs';
  if (length > 220) return 'text-fit-sm';
  if (length > 140) return 'text-fit-md';
  return '';
};

export default function Quiz() {
  const { subjectId } = useParams();

  const [subjects, setSubjects] = useState([]);
  const [notes, setNotes] = useState([]);
  const [activeSubject, setActiveSubject] = useState(subjectId || '');
  const [activeNote, setActiveNote] = useState('');

  const [settings, setSettings] = useState({
    questionCount: 5,
    questionTypes: ['mcq']
  });

  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [index, setIndex] = useState(0);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notesLoading, setNotesLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/subjects')
      .then((data) => {
        setSubjects(data.subjects || []);
        setActiveSubject(subjectId || '');
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [subjectId]);

  useEffect(() => {
    setActiveNote('');
    setNotes([]);

    if (!activeSubject) return;

    setNotesLoading(true);

    api.get(`/notes?subjectId=${activeSubject}`)
      .then((data) => setNotes(data.notes || []))
      .catch(() => setNotes([]))
      .finally(() => setNotesLoading(false));
  }, [activeSubject]);

  const selectedSubject = useMemo(
    () => subjects.find((subject) => subject.id === activeSubject),
    [subjects, activeSubject]
  );

  const generate = async (event) => {
    event.preventDefault();
    setError('');
    setResult(null);

    if (!activeSubject) return setError('Please choose a subject first.');
    if (!activeNote) return setError('Please choose a note from this subject.');
    if (!settings.questionTypes.length) return setError('Please choose MCQ or True/False.');

    setBusy(true);

    try {
      const data = await api.post('/quizzes/generate', {
        subjectId: activeSubject,
        noteId: activeNote,
        questionCount: Number(settings.questionCount),
        questionTypes: settings.questionTypes
      });

      setQuiz(data);
      setAnswers({});
      setIndex(0);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    setBusy(true);
    setError('');

    try {
      const payload = quiz.questions.map((question) => ({
        questionId: question.id,
        answer: answers[question.id] || ''
      }));

      const data = await api.post(`/quizzes/${quiz.quizId}/attempts`, {
        answers: payload
      });

      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const selectQuestionType = (value) => {
    setSettings({
      ...settings,
      questionTypes: [value]
    });
  };

  if (loading) return <Loader label="Loading quiz builder..." />;

  const question = quiz?.questions?.[index];
  const total = quiz?.questions?.length || 0;
  const completion = total ? Math.round(((index + 1) / total) * 100) : 0;
  const answered = Object.keys(answers).filter((key) => answers[key]).length;

  return (
    <div className="quiz-workspace">
      <motion.section className="quiz-hero-card" initial="hidden" animate="show" variants={fadeUp}>
        <div>
          <span className="quiz-badge">AI Smart Quiz Generator</span>
          <h1>Test Your Knowledge Smarter</h1>
          <p>Generate MCQs or True/False questions from one uploaded note of your selected subject.</p>
        </div>

        <div className="quiz-hero-preview" aria-hidden="true">
          <motion.div className="quiz-float-card q-card-one" animate={{ y: [0, -12, 0] }} transition={{ duration: 4, repeat: Infinity }}>
            <strong>MCQ / T-F</strong>
            <span>10 max questions</span>
          </motion.div>

          <motion.div className="quiz-float-card q-card-two" animate={{ y: [0, 12, 0] }} transition={{ duration: 4.8, repeat: Infinity }}>
            <strong>92%</strong>
            <span>AI Score</span>
          </motion.div>

          <div className="quiz-preview-device">
            <div className="quiz-preview-progress"><i /></div>
            <h3>Note-based quiz</h3>
            <p>Choose subject → choose note → generate quiz</p>
            <div className="quiz-pill-row">
              <span>One Note</span>
              <span>MCQ or True/False</span>
              <span>Max 10</span>
            </div>
          </div>
        </div>
      </motion.section>

      {error && <div className="alert error">{error}</div>}

      {result ? (
        <motion.section className="quiz-results" initial="hidden" animate="show" variants={fadeUp}>
          <div className="quiz-result-hero">
            <div className="score-ring" style={{ '--score': `${result.percent}%` }}>
              <span>{result.percent}%</span>
            </div>

            <div>
              <span className="quiz-badge">{result.percent >= 80 ? 'Excellent Work!' : 'Needs More Practice'}</span>
              <h2>{result.score}/{result.total} Correct</h2>
              <p>
                {result.percent >= 80
                  ? 'Your understanding is strong. Review explanations to lock it in.'
                  : 'Good attempt. Revisit weak areas and try another generated quiz.'}
              </p>
            </div>
          </div>

          <div className="quiz-analytics-grid">
            <article><strong>{result.percent}%</strong><span>Accuracy</span></article>
            <article><strong>{result.score}</strong><span>Correct Answers</span></article>
            <article><strong>{result.total - result.score}</strong><span>Incorrect Answers</span></article>
            <article><strong>{result.total}</strong><span>Total Questions</span></article>
          </div>

          <div className="quiz-review-list">
            {result.results.map((item, i) => {
              const original = quiz?.questions?.find((q) => q.id === item.questionId);

              return (
                <article className={`quiz-review-card ${item.correct ? 'correct' : 'wrong'}`} key={item.questionId}>
                  <span>{item.correct ? 'Correct' : 'Incorrect'}</span>
                  <h3>Question {i + 1}: {original?.question || 'Review item'}</h3>
                  <p><strong>Your answer:</strong> {answers[item.questionId] || 'No answer'}</p>
                  <p><strong>Correct answer:</strong> {item.correctAnswer}</p>
                  <p>{item.explanation}</p>
                </article>
              );
            })}
          </div>
        </motion.section>
      ) : !quiz ? (
        <div className="quiz-layout-grid">
          <motion.form className="quiz-builder-card" onSubmit={generate} initial="hidden" animate="show" variants={fadeUp}>
            <div className="quiz-section-heading">
              <span>Create Quiz Session</span>
              <h2>Build a focused AI practice round.</h2>
            </div>

            <label className="premium-select-field no-icon">
              <select value={activeSubject} onChange={(e) => setActiveSubject(e.target.value)}>
                <option value="">Choose Subject</option>
                {subjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="premium-select-field no-icon">
              <select value={activeNote} onChange={(e) => setActiveNote(e.target.value)} disabled={!activeSubject || notesLoading}>
                <option value="">
                  {notesLoading ? 'Loading notes...' : 'Choose Note'}
                </option>
                {notes.map((note) => (
                  <option key={note.id} value={note.id}>
                    {note.title}
                  </option>
                ))}
              </select>
            </label>

            <div className="counter-box">
              <span>Question Count</span>
              <div>
                <button
                  type="button"
                  onClick={() =>
                    setSettings({
                      ...settings,
                      questionCount: Math.max(1, Number(settings.questionCount) - 1)
                    })
                  }
                >
                  -
                </button>

                <strong>{settings.questionCount} Questions</strong>

                <button
                  type="button"
                  onClick={() =>
                    setSettings({
                      ...settings,
                      questionCount: Math.min(10, Number(settings.questionCount) + 1)
                    })
                  }
                >
                  +
                </button>
              </div>
            </div>

            <div className="type-pill-row">
              {questionTypes.map((type) => (
                <button
                  type="button"
                  key={type.value}
                  className={settings.questionTypes.includes(type.value) ? 'selected' : ''}
                  onClick={() => selectQuestionType(type.value)}
                >
                  {type.label}
                </button>
              ))}
            </div>

            <Button className="premium-generate-btn deep-blue-btn" disabled={busy || !activeSubject || !activeNote}>
              {busy ? (
                <>
                  <span className="upload-spinner" />
                  Generating AI Quiz...
                </>
              ) : (
                'Generate Quiz'
              )}
            </Button>
          </motion.form>

          <aside className="quiz-tips-panel">
            <div className="quiz-section-heading">
              <span>Quiz Tips</span>
              <h2>Practice with intention.</h2>
            </div>

            {quizTips.map((tip, i) => (
              <div key={tip}>
                <b>{i + 1}</b>
                <span>{tip}</span>
              </div>
            ))}
          </aside>
        </div>
      ) : (
        <motion.section className="quiz-player-pro" initial="hidden" animate="show" variants={fadeUp}>
          <div className="quiz-player-top">
            <div>
              <strong>Question {index + 1} of {total}</strong>
              <span>{completion}% Completed</span>
            </div>

            <div className="quiz-progress-track">
              <i style={{ width: `${completion}%` }} />
            </div>

            <small>{answered}/{total} answered</small>
          </div>

          <AnimatePresence mode="wait">
            <motion.article
              className={`quiz-question-card ${getStudyTextFitClass(question.question)}`}
              key={question.id}
              initial={{ opacity: 0, x: 22 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -22 }}
            >
              <span>{question.type.replace('_', ' ')}</span>
              <h2>{question.question}</h2>

              {question.type === 'mcq' && (
                <div className="premium-option-grid">
                  {question.options?.map((option) => (
                    <button
                      type="button"
                      key={option}
                      className={`${answers[question.id] === option ? 'selected' : ''} ${getStudyTextFitClass(option)}`.trim()}
                      onClick={() => setAnswers({ ...answers, [question.id]: option })}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              )}

              {question.type === 'true_false' && (
                <div className="premium-option-grid two">
                  {['True', 'False'].map((option) => (
                    <button
                      type="button"
                      key={option}
                      className={answers[question.id] === option ? 'selected' : ''}
                      onClick={() => setAnswers({ ...answers, [question.id]: option })}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              )}
            </motion.article>
          </AnimatePresence>

          <div className="quiz-nav-row">
            <Button variant="ghost" disabled={index === 0} onClick={() => setIndex(index - 1)}>
              Previous
            </Button>

            {index < total - 1 ? (
              <Button onClick={() => setIndex(index + 1)}>Next</Button>
            ) : (
              <Button onClick={submit} disabled={busy}>
                {busy ? 'Submitting...' : 'Submit'}
              </Button>
            )}
          </div>
        </motion.section>
      )}
    </div>
  );
}
