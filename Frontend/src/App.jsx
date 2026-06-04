import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Dashboard from './pages/Dashboard';
import Subjects from './pages/Subjects';
import SubjectDetail from './pages/SubjectDetail';
import UploadNote from './pages/UploadNote';
import NoteDetail from './pages/NoteDetail';
import Chat from './pages/Chat';
import Quiz from './pages/Quiz';
import Flashcards from './pages/Flashcards';
import SavedSummaries from './pages/SavedSummaries';
import Results from './pages/Results';
import Search from './pages/Search';
import Profile from './pages/Profile';
import Settings from './pages/Settings';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/subjects" element={<Subjects />} />
        <Route path="/subjects/:subjectId" element={<SubjectDetail />} />
        <Route path="/upload" element={<UploadNote />} />
        <Route path="/notes/:noteId" element={<NoteDetail />} />
        <Route path="/chat" element={<Chat />} />
        <Route path="/chat/:subjectId" element={<Chat />} />
        <Route path="/summaries" element={<SavedSummaries />} />
        <Route path="/results" element={<Results />} />
        <Route path="/quiz" element={<Quiz />} />
        <Route path="/quiz/results" element={<Results />} />
        <Route path="/quiz/:subjectId" element={<Quiz />} />
        <Route path="/flashcards" element={<Flashcards />} />
        <Route path="/flashcards/results" element={<Results />} />
        <Route path="/flashcards/:subjectId" element={<Flashcards />} />
        <Route path="/search" element={<Search />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/settings" element={<Settings />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
