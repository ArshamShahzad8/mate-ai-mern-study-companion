import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Button from '../components/Button';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login, loading } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    setError('');

    try {
      await login(form.email, form.password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <main className="mate-auth-page">
      <form className="mate-auth-card" onSubmit={submit}>
        <img src="/mate-auth-logo.png" alt="Mate AI Logo" className="mate-auth-logo" />

        <h1>Mate AI</h1>
        <h2>Study Smartly</h2>

        {error && <div className="alert error">{error}</div>}

        <label className="mate-input">
          <span><AuthIcon name="mail" /></span>
          <input
            type="email"
            placeholder="Email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
          />
        </label>

        <label className="mate-input">
          <span><AuthIcon name="lock" /></span>
          <input
            type="password"
            placeholder="Password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            required
          />
        </label>

        <Button className="mate-auth-btn" disabled={loading}>
          {loading ? 'Logging in...' : 'Log In'}
        </Button>

        <p className="mate-auth-link">
          Don&apos;t have an account? <Link to="/signup">Sign Up</Link>
        </p>
      </form>
    </main>
  );
}

function AuthIcon({ name }) {
  const paths = {
    mail: <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m4 7 8 6 8-6" /></>,
    lock: <><rect x="5" y="10" width="14" height="10" rx="3" /><path d="M8 10V8a4 4 0 0 1 8 0v2" /><path d="M12 14v2" /></>
  };

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {paths[name]}
    </svg>
  );
}
