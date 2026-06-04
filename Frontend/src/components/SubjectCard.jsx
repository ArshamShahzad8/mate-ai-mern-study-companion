import { Link } from 'react-router-dom';
import Button from './Button';

export default function SubjectCard({ subject, onEdit, onDelete }) {
  const created = subject.createdAt ? new Date(subject.createdAt).toLocaleDateString() : 'Recently';

  return (
    <article className="subject-card">
      <div className="subject-card-top">
        <span className="subject-icon" style={{ '--subject-color': subject.color || '#14B8A6' }}>
          {subject.name?.slice(0, 2).toUpperCase() || 'SB'}
        </span>
        <div>
          <h3>{subject.name}</h3>
          <p>{subject.notesCount ?? 0} notes</p>
        </div>
      </div>
      <p className="muted">Created {created}</p>
      <div className="card-actions">
        <Link to={`/subjects/${subject.id}`} className="btn btn-primary">Open</Link>
        {onEdit && <Button variant="icon" aria-label="Edit subject" onClick={() => onEdit(subject)}>ED</Button>}
        {onDelete && <Button variant="danger-icon" aria-label="Delete subject" onClick={() => onDelete(subject)}>DL</Button>}
      </div>
    </article>
  );
}
