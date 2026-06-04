import { useEffect, useState } from 'react';
import Loader from '../components/Loader';
import Button from '../components/Button';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

export default function Profile() {
  const { updateStoredUser } = useAuth();

  const [profile, setProfile] = useState(null);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [avatarFile, setAvatarFile] = useState(null);
  const [preview, setPreview] = useState('');

  const [form, setForm] = useState({
    name: '',
    bio: '',
    birthday: ''
  });

  useEffect(() => {
    api.get('/users/me')
      .then((data) => {
        const user = data.user || data;

        setProfile(user);
        setForm({
          name: user.name || '',
          bio: user.bio || '',
          birthday: user.birthday || ''
        });

        setPreview(user.avatarUrl || '');
        updateStoredUser(user);
        saveAccountToSwitchList(user);
      })
      .catch((err) => setError(err.message || 'Failed to load profile.'))
      .finally(() => setLoading(false));
  }, []);

  const saveAccountToSwitchList = (user) => {
    if (!user?.email) return;

    const savedAccounts = JSON.parse(localStorage.getItem('mate_ai_accounts') || '[]');

    const updatedAccounts = [
      {
        name: user.name || 'User',
        email: user.email,
        avatarUrl: user.avatarUrl || ''
      },
      ...savedAccounts.filter((item) => item.email !== user.email)
    ];

    localStorage.setItem('mate_ai_accounts', JSON.stringify(updatedAccounts));
  };

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setAvatarFile(file);
    setPreview(URL.createObjectURL(file));
  };

  const saveProfile = async (event) => {
    event.preventDefault();

    setSaving(true);
    setError('');
    setMessage('');

    try {
      const formData = new FormData();
      formData.append('name', form.name);
      formData.append('bio', form.bio);
      formData.append('birthday', form.birthday);

      if (avatarFile) {
        formData.append('avatar', avatarFile);
      }

      const data = await api.put('/users/me', formData);
      const updatedUser = data.user || data;

      setProfile(updatedUser);
      setPreview(updatedUser.avatarUrl || '');
      updateStoredUser(updatedUser);
      saveAccountToSwitchList(updatedUser);

      setMessage('Profile updated successfully.');
      setEditing(false);
      setAvatarFile(null);
    } catch (err) {
      setError(err.message || 'Profile update failed.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loader label="Loading profile..." />;

  const initials = (profile?.name || 'Student')
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="profile-page-clean">
      {error && <div className="alert error">{error}</div>}
      {message && <div className="alert success">{message}</div>}

      <section className="profile-clean-hero">
        <div className="profile-photo-box">
          {preview ? (
            <img src={preview} alt="Profile" />
          ) : (
            <span>{initials}</span>
          )}
        </div>

        <div className="profile-clean-info">
          <p className="eyebrow">Student Profile</p>
          <h1>{profile?.name || 'Student'}</h1>
          <p className="profile-clean-email">{profile?.email}</p>
          <p className="profile-clean-bio">
            {profile?.bio || 'AI-powered student focused on smart learning.'}
          </p>

          <div className="profile-clean-meta">
            <span>
              Joined: {profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString() : 'Recently'}
            </span>
            <span>
              Birthday: {profile?.birthday || 'Not added'}
            </span>
          </div>
        </div>

        <Button onClick={() => setEditing(!editing)}>
          {editing ? 'Close' : 'Edit Profile'}
        </Button>
      </section>

      {editing && (
        <form className="profile-edit-card" onSubmit={saveProfile}>
          <h2>Edit Profile</h2>

          <div className="profile-edit-grid">
            <label>
              Name
              <input
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
              />
            </label>

            <label>
              Birthday
              <input
                type="date"
                value={form.birthday}
                onChange={(e) => setForm((prev) => ({ ...prev, birthday: e.target.value }))}
              />
            </label>

            <label className="full-width">
              Change Profile Photo
              <input type="file" accept="image/*" onChange={handlePhotoChange} />
            </label>

            {preview && (
              <div className="profile-photo-preview full-width">
                <img src={preview} alt="Preview" />
                <span>Selected profile photo preview</span>
              </div>
            )}

            <label className="full-width">
              Bio
              <textarea
                rows="4"
                value={form.bio}
                onChange={(e) => setForm((prev) => ({ ...prev, bio: e.target.value }))}
              />
            </label>
          </div>

          <Button disabled={saving}>
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </form>
      )}
    </div>
  );
}