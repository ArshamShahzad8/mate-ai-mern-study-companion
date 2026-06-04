import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const titles = {
  '/dashboard': ['Dashboard', 'Your study overview.'],
  '/chat': ['AI Chat', 'Talk with your notes.'],
  '/subjects': ['Subjects', 'Manage your study spaces.'],
  '/search': ['Search', 'Find study content quickly.'],
  '/profile': ['Profile', 'Manage your account.'],
  '/settings': ['Settings', 'Manage your account settings.']
};

export default function Topbar() {
  const { user } = useAuth();
  const { pathname } = useLocation();

  const matched = Object.keys(titles).find(
    (key) => pathname === key || pathname.startsWith(`${key}/`)
  );

  const [title, subtitle] = titles[matched] || ['Mate AI', 'Study Smartly'];

  const initials = (user?.name || 'Student')
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <header className="topbar">
      <div className="topbar-title">
        <h1>{title}</h1>
        <p className="eyebrow">{subtitle}</p>
      </div>

      <Link className="top-user" to="/profile" aria-label="Open profile">
        {user?.avatarUrl ? (
          <img src={user.avatarUrl} alt="Profile" className="top-avatar-image" />
        ) : (
          <div className="avatar">{initials}</div>
        )}
      </Link>
    </header>
  );
}
