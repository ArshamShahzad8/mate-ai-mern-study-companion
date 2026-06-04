import { useEffect, useMemo, useState } from 'react';
import EmptyState from '../components/EmptyState';
import Loader from '../components/Loader';
import { api } from '../services/api';

export default function Results() {
  const [subjects, setSubjects] = useState([]);
  const [filters, setFilters] = useState({ q: '', type: 'quiz', subjectId: '' });
  const [items, setItems] = useState([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/subjects')
      .then((data) => setSubjects(data.subjects || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const groupedResults = useMemo(() => {
    return items.reduce((groups, item) => {
      const key = item.subjectName || 'Subject';
      return {
        ...groups,
        [key]: [...(groups[key] || []), item]
      };
    }, {});
  }, [items]);

  const handleSearch = async () => {
    setSearching(true);
    setError('');

    try {
      const params = new URLSearchParams();
      params.set('type', filters.type);
      params.set('days', '7');
      if (filters.q.trim()) params.set('q', filters.q.trim());
      if (filters.subjectId) params.set('subjectId', filters.subjectId);

      const data = await api.get(`/results?${params.toString()}`);
      setItems(data.items || []);
      setHasSearched(true);
    } catch (err) {
      setError(err.message);
      setItems([]);
    } finally {
      setSearching(false);
    }
  };

  const clearFilters = () => {
    setFilters({ q: '', type: 'quiz', subjectId: '' });
    setItems([]);
    setHasSearched(false);
    setError('');
  };

  if (loading) return <Loader label="Loading results..." />;

  return (
    <div className="results-search-page">
      <section className="search-hero results-hero">
        <div>
          <p className="eyebrow">Study Tools</p>
          <h2>Results</h2>
          <p>View wrong quiz answers and flashcards marked for review from the last 7 days.</p>
        </div>
      </section>

      <section className="search-panel-pro results-filter-panel">
        <div className="search-main-input">
          <span>Search</span>
          <input
            value={filters.q}
            onChange={(event) => setFilters({ ...filters, q: event.target.value })}
            onKeyDown={(event) => {
              if (event.key === 'Enter') handleSearch();
            }}
            placeholder="Question, answer, or explanation..."
          />
        </div>

        <select value={filters.type} onChange={(event) => setFilters({ ...filters, type: event.target.value })}>
          <option value="quiz">Quiz Results</option>
          <option value="flashcards">Flashcard Results</option>
          <option value="all">All Results</option>
        </select>

        <select value={filters.subjectId} onChange={(event) => setFilters({ ...filters, subjectId: event.target.value })}>
          <option value="">All Subjects</option>
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>{subject.name}</option>
          ))}
        </select>

        <button className="btn btn-primary" type="button" onClick={handleSearch} disabled={searching}>
          {searching ? 'Loading...' : 'Enter'}
        </button>

        <button className="btn btn-ghost" type="button" onClick={clearFilters}>Clear</button>
      </section>

      {error && <div className="alert error">{error}</div>}

      {hasSearched ? (
        <section className="search-results-section">
          <div className="section-head compact">
            <div>
              <h2>{filters.type === 'flashcards' ? 'Review Flashcards' : filters.type === 'quiz' ? 'Wrong Quiz Answers' : 'Review Results'}</h2>
              <p>{items.length} result{items.length === 1 ? '' : 's'} from the last 7 days.</p>
            </div>
          </div>

          {searching && <Loader label="Loading results..." />}

          {!searching && items.length ? (
            <div className="results-group-list">
              {Object.entries(groupedResults).map(([subjectName, subjectItems]) => (
                <section className="result-subject-group" key={subjectName}>
                  <div className="result-group-heading">
                    <div>
                      <span>{subjectName}</span>
                      <h3>{subjectItems.length} review item{subjectItems.length === 1 ? '' : 's'}</h3>
                    </div>
                  </div>
                  <div className="wrong-results-grid unified-results-grid">
                    {subjectItems.map((item) => (
                      <article className="wrong-result-card unified-result-card" key={item.id}>
                        <div className="wrong-result-meta">
                          <span>{formatType(item)}</span>
                          <small>{item.createdAt ? new Date(item.createdAt).toLocaleString() : 'Recent'}</small>
                        </div>
                        <h3>Q: {item.question || item.front}</h3>
                        <p><strong>Correct answer:</strong> {item.correctAnswer || item.back}</p>
                        <p><strong>Your answer:</strong> {item.userAnswer || item.status || 'Review'}</p>
                        {item.explanation && <p>{item.explanation}</p>}
                      </article>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          ) : null}

          {!searching && !items.length && (
            <EmptyState
              title="No results found"
              message="Try another type, subject, or keyword. Quiz mistakes and review flashcards appear here."
            />
          )}
        </section>
      ) : (
        <section className="search-start-card results-start-card">
          <div className="search-start-icon">R</div>
          <h2>Choose filters, then search results</h2>
          <p>Select Quiz or Flashcards, choose a subject if needed, then click Enter to view saved review history.</p>
        </section>
      )}
    </div>
  );
}

function formatType(item) {
  if (item.resultType === 'flashcards') return 'Flashcard';
  if (item.type === 'true_false') return 'True/False';
  if (item.type === 'short_answer') return 'Short Answer';
  return 'MCQ';
}
