import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import Button from '../components/Button';
import Loader from '../components/Loader';
import { api } from '../services/api';

const revisionTips = ['Choose up to 3 notes', '5 flashcards per note', 'Flip before answering', 'Mark weak cards as Review'];

const fadeUp = {
  hidden: { opacity: 0, y: 22 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: 'easeOut' } }
};

const getStudyTextFitClass = (text = '') => {
  const length = String(text).trim().length;
  if (length > 360) return 'text-fit-xs';
  if (length > 240) return 'text-fit-sm';
  if (length > 150) return 'text-fit-md';
  return '';
};

export default function Flashcards() {
  const { subjectId } = useParams();

  const [subjects, setSubjects] = useState([]);
  const [notes, setNotes] = useState([]);
  const [activeSubject, setActiveSubject] = useState(subjectId || '');
  const [selectedNotes, setSelectedNotes] = useState([]);

  const [deck, setDeck] = useState(null);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [reviewed, setReviewed] = useState({});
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
    setSelectedNotes([]);
    setNotes([]);

    if (!activeSubject) return;

    setNotesLoading(true);

    api.get(`/notes?subjectId=${activeSubject}`)
      .then((data) => setNotes(data.notes || []))
      .catch(() => setNotes([]))
      .finally(() => setNotesLoading(false));
  }, [activeSubject]);

  const generate = async (event) => {
    event.preventDefault();
    setError('');

    if (!activeSubject) return setError('Please choose a subject first.');
    if (!selectedNotes.length) return setError('Please choose at least one note.');
    if (selectedNotes.length > 3) return setError('You can choose maximum 3 notes at a time.');

    setBusy(true);

    try {
      const data = await api.post('/flashcards/generate', {
        subjectId: activeSubject,
        noteIds: selectedNotes,
        cardCount: selectedNotes.length * 5
      });

      setDeck(data);
      setIndex(0);
      setFlipped(false);
      setReviewed({});
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const mark = async (status) => {
    const card = deck.cards[index];

    await api.patch(`/flashcards/${deck.deckId}/cards/${card.id}/review`, {
      status
    });

    setReviewed({ ...reviewed, [card.id]: status });
  };

  const toggleNote = (noteId) => {
    if (selectedNotes.includes(noteId)) {
      setSelectedNotes(selectedNotes.filter((id) => id !== noteId));
      return;
    }

    if (selectedNotes.length >= 3) {
      setError('You can select maximum 3 notes only.');
      return;
    }

    setError('');
    setSelectedNotes([...selectedNotes, noteId]);
  };

  const selectedSubject = useMemo(
    () => subjects.find((subject) => subject.id === activeSubject),
    [subjects, activeSubject]
  );

  if (loading) return <Loader label="Loading flashcards..." />;

  const card = deck?.cards?.[index];
  const known = Object.values(reviewed).filter((status) => status === 'known').length;
  const review = Object.values(reviewed).filter((status) => status === 'review').length;
  const reviewedCount = Object.keys(reviewed).length;
  const total = deck?.cards?.length || 0;
  const progress = total ? Math.round((reviewedCount / total) * 100) : 0;
  const currentStatus = card ? reviewed[card.id] : '';
  const cardTextFitClass = card ? getStudyTextFitClass(`${card.front} ${card.back}`) : '';

  return (
    <div className="flash-workspace">
      <motion.section className="flash-hero-card" initial="hidden" animate="show" variants={fadeUp}>
        <div>
          <span className="flash-badge">AI Flashcard Revision</span>
          <h1>Master Concepts with Smart Flashcards</h1>
          <p>Choose up to 3 uploaded notes from a subject and generate 5 flashcards from each note.</p>
        </div>

        <div className="flash-hero-preview" aria-hidden="true">
          <motion.div className="flash-stack-card one" animate={{ y: [0, -10, 0] }} transition={{ duration: 4, repeat: Infinity }}>
            Question
          </motion.div>

          <motion.div className="flash-stack-card two" animate={{ rotateY: [0, 180, 360] }} transition={{ duration: 5, repeat: Infinity }}>
            Answer
          </motion.div>

          <div className="flash-chip-row">
            <span>5 per note</span>
            <span>3 notes max</span>
            <span>AI Generated</span>
          </div>
        </div>
      </motion.section>

      {error && <div className="alert error">{error}</div>}

      {!deck ? (
        <div className="flash-layout-grid">
          <motion.form className="flash-builder-card" onSubmit={generate} initial="hidden" animate="show" variants={fadeUp}>
            <div className="quiz-section-heading">
              <span>Create Flashcard Deck</span>
              <h2>Turn notes into focused revision cards.</h2>
            </div>

            {!subjects.length && (
              <div className="premium-empty-card">
                <strong>No subjects found.</strong>
                <p>Add a subject and upload notes first.</p>
              </div>
            )}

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

            <div className="note-picker-box">
              <div className="note-picker-header">
                <strong>Choose Notes</strong>
                <span>{selectedNotes.length}/3 selected</span>
              </div>

              {notesLoading ? (
                <p className="note-picker-empty">Loading notes...</p>
              ) : notes.length ? (
                <div className="note-choice-grid">
                  {notes.map((note) => (
                    <button
                      type="button"
                      key={note.id}
                      className={selectedNotes.includes(note.id) ? 'selected' : ''}
                      onClick={() => toggleNote(note.id)}
                    >
                      <span>{note.title}</span>
                      <small>{selectedNotes.includes(note.id) ? 'Selected' : 'Select'}</small>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="note-picker-empty">
                  No notes found for this subject. Upload notes first.
                </p>
              )}
            </div>

            <div className="counter-box fixed-count-box">
              <span>Flashcard Count</span>
              <div>
                <strong>{selectedNotes.length * 5 || 0} Cards</strong>
              </div>
              <small>5 flashcards will be generated from each selected note.</small>
            </div>

            <Button className="premium-generate-btn deep-blue-btn" disabled={busy || !activeSubject || !selectedNotes.length}>
              {busy ? (
                <>
                  <span className="upload-spinner" />
                  Generating AI Flashcards...
                </>
              ) : (
                'Generate Flashcards'
              )}
            </Button>
          </motion.form>

          <aside className="quiz-tips-panel">
            <div className="quiz-section-heading">
              <span>Revision Tips</span>
              <h2>Study the smart way.</h2>
            </div>

            {revisionTips.map((tip, i) => (
              <div key={tip}>
                <b>{i + 1}</b>
                <span>{tip}</span>
              </div>
            ))}
          </aside>
        </div>
      ) : (
        <motion.section className="flash-player-layout" initial="hidden" animate="show" variants={fadeUp}>
          <div className="flash-main-stage">
            <div className="flash-stats-pro">
              <article><strong>{known}</strong><span>Known</span></article>
              <article><strong>{review}</strong><span>Review</span></article>
              <article><strong>{index + 1}/{total}</strong><span>Current Card</span></article>
              <article><strong>{progress}%</strong><span>Total Progress</span></article>
            </div>

            <AnimatePresence mode="wait">
              <motion.button
                type="button"
                key={card.id}
                className={`flash-3d-card ${cardTextFitClass} ${flipped ? 'flipped' : ''}`}
                onClick={() => setFlipped(!flipped)}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <span className={`card-status-chip ${currentStatus || 'pending'}`}>
                  {currentStatus || 'Not reviewed'}
                </span>

                <div className="flash-card-inner">
                  <div className="flash-face front">
                    <small>Question</small>
                    <strong>{card.front}</strong>
                  </div>

                  <div className="flash-face back">
                    <small>Answer</small>
                    <strong>{card.back}</strong>
                  </div>
                </div>

                <em>Click card to flip</em>
              </motion.button>
            </AnimatePresence>

            <div className="flash-nav-row">
              <Button variant="ghost" disabled={index === 0} onClick={() => { setIndex(index - 1); setFlipped(false); }}>
                Previous
              </Button>

              <div className="flash-dots">
                {deck.cards.map((item, dotIndex) => (
                  <span key={item.id} className={dotIndex === index ? 'active' : ''} />
                ))}
              </div>

              <Button variant="ghost" disabled={index === total - 1} onClick={() => { setIndex(index + 1); setFlipped(false); }}>
                Next
              </Button>
            </div>

            <div className="flash-review-actions">
              <Button className={currentStatus === 'known' ? 'mark-known active' : 'mark-known'} onClick={() => mark('known')}>
                Mark Known
              </Button>

              <Button variant="ghost" className={currentStatus === 'review' ? 'mark-review active' : 'mark-review'} onClick={() => mark('review')}>
                Mark Review
              </Button>
            </div>

            <div className="flash-progress-panel">
              <div>
                <strong>{reviewedCount} of {total} cards reviewed</strong>
                <span>{progress}% complete</span>
              </div>

              <div className="quiz-progress-track">
                <i style={{ width: `${progress}%` }} />
              </div>

              <div className="flash-legend">
                <span className="known">Known</span>
                <span className="review">Review</span>
                <span className="pending">Not reviewed</span>
              </div>
            </div>
          </div>

          <aside className="deck-performance-panel">
            <div className="quiz-section-heading">
              <span>Deck Performance</span>
              <h2>Live revision summary.</h2>
            </div>

            <div className="performance-row">
              <span>Known</span>
              <i><b style={{ width: `${total ? (known / total) * 100 : 0}%` }} /></i>
              <strong>{known}</strong>
            </div>

            <div className="performance-row review">
              <span>Review</span>
              <i><b style={{ width: `${total ? (review / total) * 100 : 0}%` }} /></i>
              <strong>{review}</strong>
            </div>

            <div className="performance-row pending">
              <span>Remaining</span>
              <i><b style={{ width: `${total ? ((total - reviewedCount) / total) * 100 : 0}%` }} /></i>
              <strong>{total - reviewedCount}</strong>
            </div>
          </aside>
        </motion.section>
      )}
    </div>
  );
}
