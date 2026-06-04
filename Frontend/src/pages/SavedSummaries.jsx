import { useEffect, useState } from 'react';
import EmptyState from '../components/EmptyState';
import Loader from '../components/Loader';
import { api } from '../services/api';

export default function SavedSummaries() {
  const [summaries, setSummaries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/summaries')
      .then((data) => setSummaries(data.summaries || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="saved-summaries-page">
      <section className="wrong-results-header summaries-header">
        <button type="button" onClick={() => window.history.back()}>Back</button>
        <div>
          <span>Saved Summaries</span>
          <h1>Recent AI Summaries</h1>
          <p>Your generated note summaries are saved here for review.</p>
        </div>
      </section>

      {error && <div className="alert error">{error}</div>}
      {loading && <Loader label="Loading summaries..." />}

      {!loading && summaries.length ? (
        <section className="summary-results-grid">
          {summaries.map((summary) => (
            <article className="summary-result-card" key={summary.id}>
              <span>{summary.subjectName || 'Subject'}</span>
              <h3>{summary.noteTitle || summary.title || 'Saved Summary'}</h3>
              <p>{summary.overview}</p>
              {summary.keyPoints?.length > 0 && (
                <ul className="summary-point-list">
                  {summary.keyPoints.slice(0, 4).map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              )}
              <small>{summary.createdAt ? new Date(summary.createdAt).toLocaleString() : 'Recent'}</small>
            </article>
          ))}
        </section>
      ) : null}

      {!loading && !summaries.length && !error && (
        <EmptyState title="No saved summaries yet" message="Generate a summary from a ready note and it will appear here." />
      )}
    </div>
  );
}
