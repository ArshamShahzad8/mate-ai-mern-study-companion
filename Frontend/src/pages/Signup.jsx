import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Button from '../components/Button';
import { useAuth } from '../context/AuthContext';

export default function Signup() {
  const { register, loading } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirm: ''
  });

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();

    setError('');
    setMessage('');

    if (!form.name.trim()) {
      setError('Please enter your name.');
      return;
    }

    if (!form.email.trim()) {
      setError('Please enter your email.');
      return;
    }

    if (form.password !== form.confirm) {
      setError('Passwords do not match.');
      return;
    }

    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    try {
      await register(form.name, form.email, form.password);

      // SAVE ACCOUNT LOCALLY FOR SWITCH ACCOUNT FEATURE
      const savedAccounts = JSON.parse(
        localStorage.getItem('mate_ai_accounts') || '[]'
      );

      const updatedAccounts = [
        {
          name: form.name,
          email: form.email
        },
        ...savedAccounts.filter(
          (item) => item.email !== form.email
        )
      ];

      localStorage.setItem(
        'mate_ai_accounts',
        JSON.stringify(updatedAccounts)
      );

      setMessage(
        'Account created successfully. Now login to see your account.'
      );

      setTimeout(() => {
        navigate('/login');
      }, 1500);

    } catch (err) {
      console.error(err);

      // CLEANER ERROR HANDLING
      if (
        err.message?.includes('validation')
      ) {
        setError(
          'Please fill all fields correctly and use a strong password.'
        );
      } else if (
        err.message?.includes('exists')
      ) {
        setError(
          'An account with this email already exists.'
        );
      } else {
        setError(
          err.message || 'Unable to create account.'
        );
      }
    }
  };

  return (
    <main className="mate-auth-page">
      <form className="mate-auth-card" onSubmit={submit}>
        <img
          src="/mate-auth-logo.png"
          alt="Mate AI Logo"
          className="mate-auth-logo"
        />

        <h1>Mate AI</h1>
        <h2>Create New Account</h2>

        {error && (
          <div className="alert error">
            {error}
          </div>
        )}

        {message && (
          <div className="alert success">
            {message}
          </div>
        )}

        <label className="mate-input">
          <span><AuthIcon name="user" /></span>

          <input
            type="text"
            placeholder="Name"
            value={form.name}
            onChange={(e) =>
              setForm({
                ...form,
                name: e.target.value
              })
            }
            required
          />
        </label>

        <label className="mate-input">
          <span><AuthIcon name="mail" /></span>

          <input
            type="email"
            placeholder="Email"
            value={form.email}
            onChange={(e) =>
              setForm({
                ...form,
                email: e.target.value
              })
            }
            required
          />
        </label>

        <label className="mate-input">
          <span><AuthIcon name="lock" /></span>

          <input
            type="password"
            placeholder="Password"
            value={form.password}
            onChange={(e) =>
              setForm({
                ...form,
                password: e.target.value
              })
            }
            required
          />
        </label>

        <label className="mate-input">
          <span><AuthIcon name="checkLock" /></span>

          <input
            type="password"
            placeholder="Confirm Password"
            value={form.confirm}
            onChange={(e) =>
              setForm({
                ...form,
                confirm: e.target.value
              })
            }
            required
          />
        </label>

        <Button
          className="mate-auth-btn"
          disabled={loading}
        >
          {loading ? 'Creating...' : 'Create Account'}
        </Button>

        <p className="mate-auth-link">
          Already have an account?{' '}
          <Link to="/login">
            Log In
          </Link>
        </p>
      </form>
    </main>
  );
}

function AuthIcon({ name }) {
  const paths = {
    user: <><circle cx="12" cy="8" r="4" /><path d="M4.5 20a7.5 7.5 0 0 1 15 0" /></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m4 7 8 6 8-6" /></>,
    lock: <><rect x="5" y="10" width="14" height="10" rx="3" /><path d="M8 10V8a4 4 0 0 1 8 0v2" /><path d="M12 14v2" /></>,
    checkLock: <><rect x="5" y="10" width="14" height="10" rx="3" /><path d="M8 10V8a4 4 0 0 1 8 0v2" /><path d="m10 15 1.5 1.5L15 13" /></>
  };

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {paths[name]}
    </svg>
  );
}
