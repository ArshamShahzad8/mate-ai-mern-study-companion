import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Button from '../components/Button';
import Loader from '../components/Loader';
import { ConfirmModal } from '../components/Modal';
import { api } from '../services/api';

export default function NoteDetail() {
  const { noteId } = useParams();
  const navigate = useNavigate();
  const [note, setNote] = useState(null);
  const [loading, setLoading] = useState(true);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState('');
  const [summaryLoading, setSummaryLoading] = useState(false);

  useEffect(() => {
    api.get(`/notes/${noteId}`).then(setNote).catch((err) => setError(err.message)).finally(() => setLoading(false));
  }, [noteId]);

  const remove = async () => {
    await api.delete(`/notes/${noteId}`);
    navigate(`/subjects/${note.subjectId}`);
  };

  const generateSummary = async () => {
    if (!note) return;

    setError('');
    setSummaryLoading(true);
    try {
      await api.post('/summaries/generate', {
        subjectId: note.subjectId,
        noteId: note.id
      });
      navigate('/summaries');
    } catch (err) {
      setError(err.message);
    } finally {
      setSummaryLoading(false);
    }
  };

  if (loading) return <Loader label="Loading note..." />;

  const fileLabel = (note?.fileType || 'file').toUpperCase();

  return (
    <div className="note-detail-page">
      {error && <div className="alert error">{error}</div>}
      {note && (
        <>
          <section className="note-detail-hero">
            <div className="note-detail-filemark">
              {fileLabel.slice(0, 3)}
            </div>

            <div className="note-detail-title">
              <span>Study note</span>
              <h2>{note.title}</h2>
              <p>Ready for chat, quiz generation, flashcards, and review.</p>
            </div>

            <div className="note-meta">
              <span className="badge">{note.fileType}</span>
              <span className={`badge status-${note.status}`}>{note.status}</span>
            </div>
          </section>

          <section className="note-detail-grid">
            <article className="note-info-panel">
              <span>Source file</span>
              <h3>File location</h3>
              <p className="break-text">{note.fileDisplayPath || note.fileUrl}</p>
              <div className="note-info-row">
                <small>Subject</small>
                <strong>{note.subjectName || note.subjectId}</strong>
              </div>
            </article>

            <article className="note-preview-panel">
              <span>Extracted content</span>
              <h3>Preview</h3>
              <p className="text-preview">{note.extractedText || 'Text extraction is not ready yet.'}</p>
            </article>
          </section>

          <div className="note-action-row">
            <Link className="btn btn-ghost" to={`/subjects/${note.subjectId}`}>Back to subject</Link>
            <Link className="btn btn-primary" to={`/chat/${note.subjectId}?noteId=${note.id}`}>Chat about this note</Link>
            <Button variant="ghost" onClick={generateSummary} disabled={summaryLoading || note.status !== 'ready'}>
              {summaryLoading ? 'Generating...' : 'Generate Summary'}
            </Button>
            <Link className="btn btn-ghost" to={`/quiz/${note.subjectId}`}>Generate Quiz</Link>
            <Link className="btn btn-ghost" to={`/flashcards/${note.subjectId}`}>Generate Flashcards</Link>
            <Button variant="danger-soft" onClick={() => setConfirm(true)}>Delete Note</Button>
          </div>
        </>
      )}
      {confirm && <ConfirmModal title="Delete note?" message="This action cannot be undone." onCancel={() => setConfirm(false)} onConfirm={remove} />}
    </div>
  );
}
