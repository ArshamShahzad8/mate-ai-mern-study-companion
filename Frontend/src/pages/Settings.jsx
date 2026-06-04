import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/Button';
import { useAuth } from '../context/AuthContext';

export default function Settings() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [open, setOpen] = useState(null);
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [password, setPassword] = useState('');
  const [switchError, setSwitchError] = useState('');
  const [switching, setSwitching] = useState(false);
  const [accounts, setAccounts] = useState(() =>
    JSON.parse(localStorage.getItem('mate_ai_accounts') || '[]')
  );

  const currentUser = JSON.parse(localStorage.getItem('user') || 'null');
  const archived = JSON.parse(
    localStorage.getItem('mate_ai_archived_subjects') || '[]'
  );

  useEffect(() => {
    if (!currentUser?.email) return;

    const saved = JSON.parse(
      localStorage.getItem('mate_ai_accounts') || '[]'
    );

    const updated = [
      {
        name: currentUser.name || 'User',
        email: currentUser.email,
        avatarUrl: currentUser.avatarUrl || ''
      },
      ...saved.filter((item) => item.email !== currentUser.email)
    ];

    localStorage.setItem('mate_ai_accounts', JSON.stringify(updated));
    setAccounts(updated);
  }, [currentUser?.email, currentUser?.avatarUrl]);

  const accountList = useMemo(() => {
    const unique = [];

    accounts.forEach((account) => {
      if (
        account?.email &&
        !unique.some((item) => item.email === account.email)
      ) {
        unique.push(account);
      }
    });

    return unique;
  }, [accounts]);

  const switchAccount = async () => {
    if (!selectedAccount || !password) {
      setSwitchError('Please enter password.');
      return;
    }

    setSwitching(true);
    setSwitchError('');

    try {
      const data = await login(selectedAccount.email, password);
      const loggedUser = data.user || selectedAccount;

      const saved = JSON.parse(
        localStorage.getItem('mate_ai_accounts') || '[]'
      );

      const updated = [
        {
          name: loggedUser.name || selectedAccount.name || 'User',
          email: loggedUser.email || selectedAccount.email,
          avatarUrl: loggedUser.avatarUrl || selectedAccount.avatarUrl || ''
        },
        ...saved.filter(
          (item) => item.email !== (loggedUser.email || selectedAccount.email)
        )
      ];

      localStorage.setItem('mate_ai_accounts', JSON.stringify(updated));

      setAccounts(updated);
      setSelectedAccount(null);
      setPassword('');
      navigate('/dashboard');
    } catch (err) {
      setSwitchError(err.message || 'Invalid password.');
    } finally {
      setSwitching(false);
    }
  };

  return (
    <div className="settings-page-pro">
      <section className="settings-hero">
        <p className="eyebrow">Mate_AI Settings</p>
        <h1>Settings</h1>
        <p>Manage account options, archive, privacy, and app rules.</p>
      </section>

      <section className="settings-list-pro">
        <SettingCard
          title="Add Another Account"
          description="Switch account or create a new account"
          icon="+"
          color="blue"
          open={open === 'accounts'}
          onClick={() =>
            setOpen(open === 'accounts' ? null : 'accounts')
          }
        >
          <div className="account-switch-list">
            {accountList.map((account) => {
              const active = account.email === currentUser?.email;

              return (
                <button
                  key={account.email}
                  type="button"
                  className="account-switch-item"
                  onClick={() => !active && setSelectedAccount(account)}
                >
                  <span className="account-avatar-mini">
                    {account.avatarUrl ? (
                      <img src={account.avatarUrl} alt={account.name} />
                    ) : (
                      (account.name || 'U')[0].toUpperCase()
                    )}
                  </span>

                  <div className="account-user-info">
                    <strong>{account.name || 'User'}</strong>
                    <small>{account.email}</small>
                  </div>

                  {active ? (
                    <b>✓</b>
                  ) : (
                    <span className="switch-label">Switch</span>
                  )}
                </button>
              );
            })}

            <button
              type="button"
              className="create-account-option"
              onClick={() => navigate('/signup')}
            >
              <span>+</span>
              Create New Account
            </button>
          </div>
        </SettingCard>

        <SettingCard
          title="Archive"
          description="View archived subjects"
          icon="▣"
          color="purple"
          open={open === 'archive'}
          onClick={() =>
            setOpen(open === 'archive' ? null : 'archive')
          }
        >
          {archived.length ? (
            <div className="archive-list-settings">
              {archived.map((subject) => (
                <div className="archive-item-settings" key={subject.id}>
                  <span>{subject.name}</span>
                  <button type="button">Restore</button>
                </div>
              ))}
            </div>
          ) : (
            <p className="settings-text">No archived subjects yet.</p>
          )}
        </SettingCard>

        <SettingCard
          title="Privacy Policy"
          description="How your data is stored and protected"
          icon="◆"
          color="green"
          open={open === 'privacy'}
          onClick={() =>
            setOpen(open === 'privacy' ? null : 'privacy')
          }
        >
          <p className="settings-text">
            Mate_AI stores your account information, uploaded notes,
            subjects, quizzes, flashcards, and summaries only to support
            your learning features.
          </p>
        </SettingCard>

        <SettingCard
          title="Terms of Use"
          description="Rules for using Mate AI"
          icon="☰"
          color="gray"
          open={open === 'terms'}
          onClick={() =>
            setOpen(open === 'terms' ? null : 'terms')
          }
        >
          <p className="settings-text">
            Mate_AI is for academic support. AI-generated answers,
            quizzes, flashcards, and summaries should be reviewed by the
            student.
          </p>
        </SettingCard>
      </section>

      {selectedAccount && (
        <div className="switch-modal-backdrop">
          <section className="switch-account-modal">
            <h2>Switch Account</h2>

            <p>
              Enter password for{' '}
              <strong>{selectedAccount.email}</strong>
            </p>

            {switchError && (
              <div className="alert error">{switchError}</div>
            )}

            <input
              type="password"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoFocus
            />

            <div className="switch-modal-actions">
              <button
                type="button"
                onClick={() => setSelectedAccount(null)}
              >
                Cancel
              </button>

              <Button onClick={switchAccount} disabled={switching}>
                {switching ? 'Switching...' : 'Switch'}
              </Button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function SettingCard({
  title,
  description,
  icon,
  color,
  open,
  onClick,
  children
}) {
  return (
    <article className={`settings-option-card ${color}`}>
      <button
        className="settings-option-main"
        type="button"
        onClick={onClick}
      >
        <span className="settings-option-icon">{icon}</span>

        <span className="settings-option-text">
          <strong>{title}</strong>
          <small>{description}</small>
        </span>

        <span className="settings-arrow">
          {open ? '⌃' : '⌄'}
        </span>
      </button>

      {open && (
        <div className="settings-expanded-content">
          {children}
        </div>
      )}
    </article>
  );
}