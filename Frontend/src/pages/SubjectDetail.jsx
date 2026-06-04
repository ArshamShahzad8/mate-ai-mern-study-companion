import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Button from '../components/Button';
import EmptyState from '../components/EmptyState';
import Loader from '../components/Loader';
import { ConfirmModal } from '../components/Modal';
import NoteCard from '../components/NoteCard';
import StatCard from '../components/StatCard';
import { api } from '../services/api';

export default function SubjectDetail() {
  const { subjectId } = useParams();
  const navigate = useNavigate();
  const [subject, setSubject] = useState(null);
  const [stats, setStats] = useState(null);
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteNote, setDeleteNote] = useState(null);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [statsData, notesData] = await Promise.all([
        api.get(`/subjects/${subjectId}/stats`),
        api.get(`/notes?subjectId=${subjectId}`)
      ]);
      setSubject(statsData.subject);
      setStats(statsData.stats);
      setNotes(notesData.notes || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [subjectId]);

  const removeNote = async () => {
    await api.delete(`/notes/${deleteNote.id}`);
    setDeleteNote(null);
    load();
  };

  if (loading) return <Loader label="Loading subject..." />;

  const actions = [
    ['Upload Notes', `/upload?subjectId=${subjectId}`, 'Add PDFs, images, documents, slides, sheets, or text notes to this subject.'],
    ['AI Chat', `/chat/${subjectId}`, 'Ask questions using your uploaded study context.'],
    ['Generate Quiz', `/quiz/${subjectId}`, 'Practice with AI-generated questions from ready notes.'],
    ['Generate Flashcards', `/flashcards/${subjectId}`, 'Review key terms with focused flip cards.']
  ];

  return (
    <div className="subject-workspace-page">
      <button className="text-btn subject-back-btn" onClick={() => navigate('/subjects')}>Back to subjects</button>
      <section className="subject-workspace-hero" style={{ '--subject-color': subject?.color || '#14B8A6' }}>
        <div>
          <span className="subject-workspace-badge">Subject workspace</span>
          <h2>{subject?.name || 'Subject'}</h2>
          <p>Manage notes, start AI conversations, and generate focused practice from one clean workspace.</p>
        </div>
        <div className="subject-workspace-mark">
          {(subject?.name || 'S').slice(0, 2).toUpperCase()}
        </div>
      </section>
      {error && <div className="alert error">{error}</div>}
      <div className="subject-tool-grid">
        {actions.map(([label, to, description]) => (
          <Link key={label} to={to} className="subject-tool-card">
            <span>{label.split(' ').map((word) => word[0]).join('').slice(0, 2)}</span>
            <strong>{label}</strong>
            <p>{description}</p>
          </Link>
        ))}
      </div>
      <section className="stats-grid subject-stat-strip">
        <StatCard label="Notes" value={stats?.notesCount ?? notes.length} hint={`${stats?.readyNotesCount || 0} ready`} icon="NT" />
        <StatCard label="Quizzes" value={stats?.quizzesCount || 0} hint={`${stats?.quizQuestionsCount || 0} questions`} icon="QZ" />
        <StatCard label="Flashcards" value={stats?.flashcardsCount || 0} hint={`${stats?.flashcardDecksCount || 0} decks`} icon="FC" />
        <StatCard label="Summaries" value={stats?.summariesCount || 0} icon="SM" />
      </section>
      <section className="subject-notes-panel">
        <div className="subject-notes-head">
          <div>
            <span>Study material</span>
            <h2>Notes</h2>
            <p>Preview uploaded files and jump into note-specific tools.</p>
          </div>
          <Button onClick={() => navigate(`/upload?subjectId=${subjectId}`)}>Upload Notes</Button>
        </div>
        {notes.length ? <div className="list subject-note-list">{notes.map((note) => <NoteCard key={note.id} note={note} subjectId={subjectId} onDelete={setDeleteNote} />)}</div> : <EmptyState title="No notes uploaded yet" message="Upload your first note to start learning." actionLabel="Upload Notes" onAction={() => navigate(`/upload?subjectId=${subjectId}`)} />}
      </section>
      {deleteNote && <ConfirmModal title="Delete note?" message={`Delete "${deleteNote.title}" permanently?`} onCancel={() => setDeleteNote(null)} onConfirm={removeNote} />}
    </div>
  );
}
