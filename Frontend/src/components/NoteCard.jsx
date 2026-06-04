import { Link } from 'react-router-dom';
import Button from './Button';

const typeClass = {
  pdf: 'type-pdf',
  image: 'type-image',
  text: 'type-text',
  word: 'type-text',
  presentation: 'type-pdf',
  spreadsheet: 'type-image',
  document: 'type-text'
};
const statusClass = { processing: 'status-processing', ready: 'status-ready', failed: 'status-failed' };

export default function NoteCard({ note, onDelete, subjectId }) {
  const created = note.createdAt ? new Date(note.createdAt).toLocaleDateString() : 'Recently';

  return (
    <article className="note-card">
      <div className={`file-icon ${typeClass[note.fileType] || 'type-text'}`}>{(note.fileType || 'doc').slice(0, 3).toUpperCase()}</div>
      <div className="note-content">
        <h3>{note.title}</h3>
        <div className="note-meta">
          <span className="badge">{note.fileType || 'file'}</span>
          <span className={`badge ${statusClass[note.status] || ''}`}>{note.status || 'unknown'}</span>
          <span>{created}</span>
        </div>
      </div>
      <div className="note-actions">
        <Link to={`/notes/${note.id}`} className="btn btn-ghost">View</Link>
        {subjectId && <Link to={`/chat/${subjectId}`} className="btn btn-primary">Chat</Link>}
        {onDelete && <Button variant="danger-soft" onClick={() => onDelete(note)}>Delete</Button>}
      </div>
    </article>
  );
}
