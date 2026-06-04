import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/Button';
import EmptyState from '../components/EmptyState';
import Loader from '../components/Loader';
import { ConfirmModal } from '../components/Modal';
import { api } from '../services/api';

const colors = ['#14B8A6', '#3B82F6', '#8B5CF6', '#F97316', '#EF4444', '#22C55E', '#06B6D4', '#A855F7'];
const archivedKey = 'mate_ai_archived_subjects';

const readArchivedSubjects = () => JSON.parse(localStorage.getItem(archivedKey) || '[]');

const saveArchivedSubjects = (items) => {
  localStorage.setItem(archivedKey, JSON.stringify(items));
};

export default function Subjects() {
  const navigate = useNavigate();

  const [subjects, setSubjects] = useState([]);
  const [archived, setArchived] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({ name: '' });
  const [error, setError] = useState('');
  const [activeSubjectId, setActiveSubjectId] = useState('');

  const loadSubjects = async () => {
    setLoading(true);

    try {
      const data = await api.get('/subjects');
      const archivedSubjects = readArchivedSubjects();
      const archivedIds = new Set(archivedSubjects.map((subject) => subject.id));

      setArchived(archivedSubjects);
      setSubjects((data.subjects || []).filter((subject) => !archivedIds.has(subject.id)));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSubjects();
  }, []);

  const openCreate = () => {
    setError('');
    setForm({ name: '' });
    setModal({ type: 'edit' });
  };

  const openEdit = (subject) => {
    setError('');
    setForm({
      id: subject.id,
      name: subject.name,
      color: subject.color || colors[0]
    });
    setModal({ type: 'edit' });
  };

  const save = async () => {
    setError('');

    if (!form.name.trim()) {
      setError('Subject name is required.');
      return;
    }

    try {
      if (form.id) {
        await api.put(`/subjects/${form.id}`, {
          name: form.name.trim(),
          color: form.color || colors[0]
        });
      } else {
        await api.post('/subjects', {
          name: form.name.trim(),
          color: colors[subjects.length % colors.length]
        });
      }

      setModal(null);
      loadSubjects();
    } catch (err) {
      setError(err.message);
    }
  };

  const remove = async () => {
    try {
      await api.delete(`/subjects/${modal.subject.id}`);
      setModal(null);
      loadSubjects();
    } catch (err) {
      setError(err.message);
    }
  };

  const archiveSubject = (subject) => {
    const saved = readArchivedSubjects();
    const next = [subject, ...saved.filter((item) => item.id !== subject.id)];

    saveArchivedSubjects(next);
    setArchived(next);
    setSubjects((current) => current.filter((item) => item.id !== subject.id));
  };

  const restoreSubject = (subject) => {
    const nextArchived = archived.filter((item) => item.id !== subject.id);

    saveArchivedSubjects(nextArchived);
    setArchived(nextArchived);
    setSubjects((current) => {
      if (current.some((item) => item.id === subject.id)) return current;
      return [subject, ...current];
    });
  };

  if (loading) return <Loader label="Loading subjects..." />;

  const toggleSubject = (subject) => {
    setActiveSubjectId((current) => (current === subject.id ? '' : subject.id));
  };

  return (
    <div className="subjects-page">
      <section className="subjects-header-card">
        <div>
          <p className="eyebrow">Your study spaces</p>
          <h2>My Subjects</h2>
        </div>

        <Button onClick={openCreate}>+ Add Subject</Button>
      </section>

      {error && <div className="alert error">{error}</div>}

      {subjects.length ? (
        <section className="subjects-grid-pro">
          {subjects.map((subject) => (
            <article
             className={`subject-row-card ${activeSubjectId === subject.id ? 'is-expanded' : ''}`}
             key={subject.id}
             style={{ '--subject-color': subject.color || '#14B8A6' }}
             onClick={() => toggleSubject(subject)}
            >
              <div className="subject-row-icon" style={{ '--subject-color': subject.color || '#14B8A6' }}>
                ▣
              </div>

              <div className="subject-row-content">
                <h3>{subject.name}</h3>
                <p>
                  {subject.notesCount ?? 0} Notes · {subject.quizzesCount ?? 0} Quizzes
                </p>
                <small>Click to open note preview</small>
              </div>

              <div className="subject-row-actions" onClick={(e) => e.stopPropagation()}>
                <button className="primary-action" onClick={() => navigate(`/subjects/${subject.id}`)}>Open</button>
                <button onClick={() => openEdit(subject)}>Edit</button>
                <button onClick={() => archiveSubject(subject)}>Archive</button>
                <button className="danger" onClick={() => setModal({ type: 'delete', subject })}>Delete</button>
              </div>

              {activeSubjectId === subject.id && (
                <div className="subject-quick-panel" onClick={(e) => e.stopPropagation()}>
                  <button type="button" onClick={() => navigate(`/upload?subjectId=${subject.id}`)}>Upload note</button>
                  <button type="button" onClick={() => navigate(`/chat/${subject.id}`)}>AI chat</button>
                  <button type="button" onClick={() => navigate(`/quiz/${subject.id}`)}>Quiz</button>
                  <button type="button" onClick={() => navigate(`/flashcards/${subject.id}`)}>Flashcards</button>
                </div>
              )}

              <span className="subject-arrow">›</span>
            </article>
          ))}
        </section>
      ) : (
        <EmptyState
          title="No subjects yet"
          message="Add your first subject to begin."
          actionLabel="Add Subject"
          onAction={openCreate}
        />
      )}

      {archived.length > 0 && (
        <section className="archived-panel">
          <h2>Archived Subjects</h2>
          <div className="archived-list">
            {archived.map((subject) => (
              <div key={subject.id} className="archived-chip">
                {subject.name}
                <button onClick={() => restoreSubject(subject)}>
                  Restore
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {modal?.type === 'edit' && (
        <div className="subject-modal-backdrop" onClick={() => setModal(null)}>
          <section className="subject-modal" onClick={(e) => e.stopPropagation()}>
            <div className="subject-modal-title">
              <span>▣</span>
              <h2>{form.id ? 'Edit Subject' : 'Add New Subject'}</h2>
            </div>

            <label className="subject-modal-input">
              <span>▣</span>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Subject Name (e.g. AI, MAD)"
                autoFocus
              />
            </label>

            <p className="subject-modal-note">Duplicate subjects are not allowed. Mate_AI assigns a course color automatically.</p>

            <div className="subject-modal-actions">
              <button className="cancel-btn" onClick={() => setModal(null)}>Cancel</button>
              <Button onClick={save}>{form.id ? 'Save Changes' : '+ Add Subject'}</Button>
            </div>
          </section>
        </div>
      )}

      {modal?.type === 'delete' && (
        <ConfirmModal
          title="Delete subject?"
          message={`Delete "${modal.subject.name}" and all associated data?`}
          onCancel={() => setModal(null)}
          onConfirm={remove}
        />
      )}
    </div>
  );
}
