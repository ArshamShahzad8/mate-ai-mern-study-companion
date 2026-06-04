import { useMemo, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const links = [
  { label: 'Dashboard', to: '/dashboard', icon: 'dashboard', keywords: ['dashboard', 'home', 'activity'] },
  { label: 'Subjects', to: '/subjects', icon: 'folder', keywords: ['subjects', 'courses'] },
  { label: 'AI Chat', to: '/chat', icon: 'sparkles', keywords: ['chat', 'ai'] },
  { label: 'Search', to: '/search', icon: 'search', keywords: ['search', 'find'] },
  { label: 'Profile', to: '/profile', icon: 'profile', keywords: ['profile', 'account'] }
];

const studyTools = [
  { label: 'Upload Notes', to: '/upload', icon: 'upload', keywords: ['upload', 'notes'] },
  { label: 'Saved Summaries', to: '/summaries', icon: 'document', keywords: ['summaries', 'saved'] },
  { label: 'Results', to: '/results', icon: 'results', keywords: ['results', 'wrong answers', 'quiz results', 'flashcard results'] },
  { label: 'Flashcards', to: '/flashcards', icon: 'cards', keywords: ['flashcards', 'cards'] },
  { label: 'Quizzes', to: '/quiz', icon: 'quiz', keywords: ['quiz', 'quizzes'] }
];

export default function Sidebar({ open, collapsed, onToggleCollapse, onClose }) {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const [query, setQuery] = useState('');
  const [hoveredTooltip, setHoveredTooltip] = useState(null);

  const allItems = [...links, ...studyTools];

  const results = useMemo(() => {
    const value = query.trim().toLowerCase();

    if (!value) return [];

    return allItems.filter((item) => {
      const searchable = [item.label, item.to, ...(item.keywords || [])].join(' ').toLowerCase();
      return searchable.includes(value);
    });
  }, [query, allItems]);

  const moveTo = (path) => {
    navigate(path);
    setQuery('');
    onClose?.();
  };

  const submitSearch = (e) => {
    e.preventDefault();

    if (results[0]) {
      moveTo(results[0].to);
      return;
    }

    navigate(`/search?q=${encodeURIComponent(query)}`);
    setQuery('');
    onClose?.();
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const showCollapsedTooltip = (label, event) => {
    if (!collapsed) return;

    const rect = event.currentTarget.getBoundingClientRect();
    setHoveredTooltip({
      label,
      top: rect.top + rect.height / 2,
      left: rect.right + 14
    });
  };

  const hideCollapsedTooltip = () => {
    setHoveredTooltip(null);
  };

  return (
    <>
    <aside className={`sidebar app-sidebar ${open ? 'open' : ''} ${collapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-brand-row">
        <NavLink
          to="/dashboard"
          className="sidebar-brand"
          data-tooltip={collapsed ? 'Open sidebar' : undefined}
          onClick={(event) => {
            if (collapsed) {
              event.preventDefault();
              onToggleCollapse?.();
              return;
            }

            onClose?.();
          }}
          aria-label={collapsed ? 'Open sidebar' : 'Go to dashboard'}
        >
          <img src="/mate-brand-logo.png" alt="" className="sidebar-logo" />
          <span className="sidebar-open-hint"><Icon name="panelOpen" /></span>
          <span className="sidebar-brand-text">
            Mate AI
            <small>Study Smartly</small>
          </span>
        </NavLink>

        <button
          className="sidebar-close sidebar-collapse-toggle"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          type="button"
          data-tooltip={collapsed ? 'Open sidebar' : 'Close sidebar'}
        >
          <Icon name={collapsed ? 'panelOpen' : 'panelClose'} />
          <span className="sr-only">{collapsed ? 'Open sidebar' : 'Close sidebar'}</span>
        </button>
      </div>

      <form className="sidebar-search-wrap" onSubmit={submitSearch}>
        <label className="sidebar-search">
          <span><Icon name="search" /></span>
          <input
            type="text"
            placeholder="Search workspace..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>

        {query.trim() && (
          <div className="sidebar-search-results">
            {results.length ? (
              results.slice(0, 5).map((item) => (
                <button type="button" key={item.to} onClick={() => moveTo(item.to)}>
                  <span><Icon name={item.icon || 'search'} /></span>
                  {item.label}
                </button>
              ))
            ) : (
              <button type="submit">
                <span><Icon name="search" /></span>
                Search "{query}"
              </button>
            )}
          </div>
        )}
      </form>

      <div className="sidebar-scroll-area">
        <p className="sidebar-label">Main Menu</p>

        <nav className="side-nav main-menu-nav">
          {links.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onClose}
              data-tooltip={item.label}
              onMouseEnter={(event) => showCollapsedTooltip(item.label, event)}
              onMouseLeave={hideCollapsedTooltip}
              onFocus={(event) => showCollapsedTooltip(item.label, event)}
              onBlur={hideCollapsedTooltip}
              className={({ isActive }) => (isActive ? 'active' : '')}
            >
              <span className="nav-icon"><Icon name={item.icon} /></span>
              <span className="nav-text">{item.label}</span>
              <span className="collapsed-item-tooltip">{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <p className="sidebar-label">AI Tools</p>

        <nav className="side-nav study-tools-nav">
          {studyTools.map((item) => (
            <div className="study-tool-group" key={item.label}>
              <NavLink
                to={item.to}
                onClick={onClose}
                data-tooltip={item.label}
                onMouseEnter={(event) => showCollapsedTooltip(item.label, event)}
                onMouseLeave={hideCollapsedTooltip}
                onFocus={(event) => showCollapsedTooltip(item.label, event)}
                onBlur={hideCollapsedTooltip}
                className={({ isActive }) => (isActive ? 'active' : '')}
              >
                <span className="nav-icon"><Icon name={item.icon} /></span>
                <span className="nav-text">{item.label}</span>
                <span className="collapsed-item-tooltip">{item.label}</span>
              </NavLink>
            </div>
          ))}
        </nav>
      </div>

      <div className="sidebar-bottom">
        <NavLink
          to="/settings"
          onClick={onClose}
          data-tooltip="Settings"
          onMouseEnter={(event) => showCollapsedTooltip('Settings', event)}
          onMouseLeave={hideCollapsedTooltip}
          onFocus={(event) => showCollapsedTooltip('Settings', event)}
          onBlur={hideCollapsedTooltip}
        >
          <span className="nav-icon"><Icon name="settings" /></span>
          <span className="nav-text">Settings</span>
          <span className="collapsed-item-tooltip">Settings</span>
        </NavLink>

        <button
          className="logout-link"
          onClick={handleLogout}
          data-tooltip="Logout"
          onMouseEnter={(event) => showCollapsedTooltip('Logout', event)}
          onMouseLeave={hideCollapsedTooltip}
          onFocus={(event) => showCollapsedTooltip('Logout', event)}
          onBlur={hideCollapsedTooltip}
        >
          <span className="nav-icon"><Icon name="logout" /></span>
          <span className="nav-text">Logout</span>
          <span className="collapsed-item-tooltip">Logout</span>
        </button>
      </div>
    </aside>
    {hoveredTooltip && (
      <div
        className="floating-sidebar-tooltip"
        style={{ top: hoveredTooltip.top, left: hoveredTooltip.left }}
      >
        {hoveredTooltip.label}
      </div>
    )}
    </>
  );
}

function Icon({ name }) {
  const icons = {
    dashboard: <><rect x="3" y="3" width="7" height="7" rx="2" /><rect x="14" y="3" width="7" height="7" rx="2" /><rect x="3" y="14" width="7" height="7" rx="2" /><rect x="14" y="14" width="7" height="7" rx="2" /></>,
    folder: <><path d="M3 7.5A2.5 2.5 0 0 1 5.5 5h4l2 2h7A2.5 2.5 0 0 1 21 9.5v7A2.5 2.5 0 0 1 18.5 19h-13A2.5 2.5 0 0 1 3 16.5z" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>,
    profile: <><circle cx="12" cy="8" r="4" /><path d="M4.5 20a7.5 7.5 0 0 1 15 0" /></>,
    upload: <><path d="M12 16V4" /><path d="m7 9 5-5 5 5" /><path d="M5 20h14" /></>,
    sparkles: <><path d="M12 3l1.6 5.1L19 10l-5.4 1.9L12 17l-1.6-5.1L5 10l5.4-1.9z" /><path d="M5 3l.8 2.2L8 6l-2.2.8L5 9l-.8-2.2L2 6l2.2-.8z" /></>,
    document: <><path d="M7 3h7l4 4v14H7z" /><path d="M14 3v5h5" /><path d="M9 13h6M9 17h6" /></>,
    results: <><path d="M4 19V5" /><path d="M8 17v-5" /><path d="M13 17V8" /><path d="M18 17v-8" /><path d="M3 19h18" /></>,
    cards: <><rect x="6" y="5" width="12" height="16" rx="2" /><path d="M10 3h8a2 2 0 0 1 2 2v12" /></>,
    quiz: <><path d="M8 8a4 4 0 1 1 6.8 2.8c-1.3 1.1-2.8 1.9-2.8 4.2" /><path d="M12 20h.01" /></>,
    settings: <><path d="M12 15.2A3.2 3.2 0 1 0 12 8.8a3.2 3.2 0 0 0 0 6.4Z" /><path d="M19.4 15a1.8 1.8 0 0 0 .36 1.98l.04.04-2.12 2.12-.04-.04a1.8 1.8 0 0 0-1.98-.36 1.8 1.8 0 0 0-1.08 1.65V20.5h-3v-.11a1.8 1.8 0 0 0-1.08-1.65 1.8 1.8 0 0 0-1.98.36l-.04.04-2.12-2.12.04-.04A1.8 1.8 0 0 0 4.6 15a1.8 1.8 0 0 0-1.65-1.08H2.84v-3h.11A1.8 1.8 0 0 0 4.6 9a1.8 1.8 0 0 0-.36-1.98l-.04-.04 2.12-2.12.04.04A1.8 1.8 0 0 0 8.34 5.26a1.8 1.8 0 0 0 1.08-1.65V3.5h3v.11a1.8 1.8 0 0 0 1.08 1.65 1.8 1.8 0 0 0 1.98-.36l.04-.04 2.12 2.12-.04.04A1.8 1.8 0 0 0 19.4 9c.26.66.9 1.08 1.65 1.08h.11v3h-.11A1.8 1.8 0 0 0 19.4 15Z" /></>,
    logout: <><path d="M10 17l5-5-5-5" /><path d="M15 12H3" /><path d="M14 4h5v16h-5" /></>,
    panelClose: <><rect x="4" y="5" width="16" height="14" rx="3" /><path d="M9 5v14" /><path d="m15 9-3 3 3 3" /></>,
    panelOpen: <><rect x="4" y="5" width="16" height="14" rx="3" /><path d="M9 5v14" /><path d="m12 9 3 3-3 3" /></>
  };

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {icons[name] || icons.sparkles}
    </svg>
  );
}
