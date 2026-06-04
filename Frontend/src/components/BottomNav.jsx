import { NavLink } from 'react-router-dom';

const links = [
  ['Dashboard', '/dashboard', 'DB'],
  ['Subjects', '/subjects', 'SB'],
  ['Upload', '/upload', 'UP'],
  ['Search', '/search', 'SE'],
  ['Profile', '/profile', 'PR']
];

export default function BottomNav() {
  return (
    <nav className="bottom-nav">
      {links.map(([label, to, icon]) => (
        <NavLink key={to} to={to} className={({ isActive }) => isActive ? 'active' : ''}>
          <span>{icon}</span>
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
