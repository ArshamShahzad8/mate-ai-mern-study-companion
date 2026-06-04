import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import Button from '../components/Button';
import Loader from '../components/Loader';
import { api } from '../services/api';

const supportedTypes = ['PDF', 'Images', 'Word', 'PPT', 'Excel', 'TXT'];

const tips = [
  'Upload readable study files',
  'Use chapter-based titles',
  'AI extracts text, tables, slides, and visual study content',
  'Larger notes may take longer to process'
];

const fadeUp = {
  hidden: { opacity: 0, y: 22 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: 'easeOut' } }
};

const formatFileSize = (size = 0) => {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
};

const getFileMeta = (selectedFile) => {
  if (!selectedFile) return { label: 'FILE', className: 'file', preview: 'FILE' };
  const name = selectedFile.name.toLowerCase();

  if (selectedFile.type === 'application/pdf' || name.endsWith('.pdf')) {
    return { label: 'PDF', className: 'pdf', preview: 'PDF' };
  }

  if (selectedFile.type.startsWith('image/')) {
    return { label: 'IMG', className: 'image', preview: 'IMG' };
  }

  if (selectedFile.type === 'text/plain' || name.endsWith('.txt')) {
    return { label: 'TXT', className: 'txt', preview: 'TXT' };
  }

  if (name.endsWith('.doc') || name.endsWith('.docx') || name.endsWith('.rtf')) {
    return { label: 'WORD', className: 'file', preview: 'DOC' };
  }

  if (name.endsWith('.ppt') || name.endsWith('.pptx')) {
    return { label: 'PPT', className: 'file', preview: 'PPT' };
  }

  if (name.endsWith('.xls') || name.endsWith('.xlsx') || name.endsWith('.csv')) {
    return { label: 'SHEET', className: 'file', preview: 'XLS' };
  }

  return { label: 'FILE', className: 'file', preview: 'FILE' };
};

export default function UploadNote() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const urlSubjectId = params.get('subjectId') || '';

  const [subjects, setSubjects] = useState([]);
  const [subjectId, setSubjectId] = useState(urlSubjectId);
  const [title, setTitle] = useState('');
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [dragging, setDragging] = useState(false);
  const [recentUploads, setRecentUploads] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/subjects')
      .then((data) => {
        setSubjects(data.subjects || []);
        setSubjectId(urlSubjectId || '');
      })
      .catch((err) => setError(err.message))
      .finally(() => setPageLoading(false));
  }, [urlSubjectId]);

  useEffect(() => {
    if (!subjectId) {
      setRecentUploads([]);
      return;
    }

    api.get(`/notes?subjectId=${subjectId}`)
      .then((data) => setRecentUploads(data.notes || []))
      .catch(() => setRecentUploads([]));
  }, [subjectId]);

  useEffect(() => {
    if (!file || !file.type.startsWith('image/')) {
      setPreviewUrl('');
      return undefined;
    }

    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  const selectedSubject = useMemo(
    () => subjects.find((subject) => subject.id === subjectId),
    [subjects, subjectId]
  );

  const fileMeta = getFileMeta(file);

  const handleSelectedFile = (selectedFile) => {
    if (!selectedFile) return;
    setFile(selectedFile);
    setError('');
    setMessage('');
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragging(false);
    handleSelectedFile(event.dataTransfer.files?.[0]);
  };

  const removeFile = () => {
    setFile(null);
    setPreviewUrl('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const clearForm = () => {
    setSubjectId('');
    setTitle('');
    removeFile();
    setRecentUploads([]);
    setError('');
    setMessage('');
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');

    if (!subjectId) return setError('Please select a subject before uploading.');
    if (!title.trim()) return setError('Please enter a note title.');
    if (!file) return setError('Please select a PDF, image, Word, PowerPoint, Excel, CSV, JSON, Markdown, RTF, or TXT file.');

    const formData = new FormData();
    formData.append('subjectId', subjectId);
    formData.append('title', title.trim());
    formData.append('file', file);

    setLoading(true);

    try {
      const note = await api.post('/notes', formData);
      setMessage(`Upload successful. Status: ${note.status}`);
      setRecentUploads((current) => [note, ...current].slice(0, 6));
      setTimeout(() => navigate(`/subjects/${subjectId}`), 700);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (pageLoading) return <Loader label="Preparing upload..." />;

  return (
    <div className="upload-workspace">
      <motion.section className="upload-hero-card" initial="hidden" animate="show" variants={fadeUp}>
        <div className="upload-hero-copy">
          <span className="upload-badge">AI Study Material Upload</span>
          <h1>Upload Your Study Notes</h1>
          <p>Add PDFs, images, documents, slides, spreadsheets, or text notes to generate quizzes, flashcards, summaries, and AI discussions instantly.</p>
        </div>

        <div className="upload-hero-visual" aria-hidden="true">
          <motion.div className="floating-upload-card upload-pdf-one" animate={{ y: [0, -12, 0] }} transition={{ duration: 4, repeat: Infinity }}>
            <strong>PDF</strong>
            <span>Lecture Notes</span>
          </motion.div>

          <motion.div className="floating-upload-card upload-pdf-two" animate={{ y: [0, 12, 0] }} transition={{ duration: 4.8, repeat: Infinity }}>
            <strong>AI</strong>
            <span>Processing</span>
          </motion.div>

          <div className="upload-preview-device">
            <div className="upload-device-top">
              <span /><span /><span />
            </div>

            <div className="upload-progress-shell">
              <b>Uploading notes</b>
              <i><em /></i>
              <small>AI extraction queue ready</small>
            </div>

            <div className="upload-tag-cloud">
              <span>Quiz Ready</span>
              <span>Flashcards Generated</span>
              <span>Summary Complete</span>
            </div>
          </div>
        </div>
      </motion.section>

      <motion.form className="upload-main-grid upload-main-grid-clean" onSubmit={submit} initial="hidden" animate="show" variants={fadeUp}>
        <section className="upload-card-pro">
          <div className="upload-card-heading">
            <span>Workspace</span>
            <h2>Prepare Material</h2>
            <p>Choose a subject, add a clean note title, and upload your file.</p>
          </div>

          {error && <div className="alert error">{error}</div>}
          {message && <div className="alert success">{message}</div>}

          <div className="upload-clean-fields">
            <label className="upload-field-clean">
              <span>Subject</span>

              <div className={`upload-control-clean ${selectedSubject ? 'selected' : ''}`}>
                <div className="upload-control-icon">
                  {selectedSubject?.name?.[0]?.toUpperCase() || 'S'}
                </div>

                <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
                  <option value="">Choose Subject</option>
                  {subjects.map((subject) => (
                    <option key={subject.id} value={subject.id}>
                      {subject.name}
                    </option>
                  ))}
                </select>
              </div>

              {selectedSubject && <small className="subject-chip">{selectedSubject.name}</small>}
            </label>

            <label className="upload-field-clean">
              <span>Note Title</span>

              <div className="upload-control-clean">
                <div className="upload-control-icon">DOC</div>

                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Chapter 5 Operating Systems Notes"
                />
              </div>
            </label>
          </div>

          <label
            className={`upload-dropzone ${dragging ? 'dragging' : ''} ${file ? 'has-file' : ''}`}
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,image/*,.txt,.md,.csv,.json,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.rtf,application/pdf,text/plain,text/markdown,text/csv,application/json,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/rtf"
              onChange={(e) => handleSelectedFile(e.target.files?.[0])}
            />

            <div className="upload-cloud">UP</div>
            <h3>Drag & Drop Your Notes Here</h3>
            <p>PDF, images, Word, PowerPoint, Excel, CSV, JSON, Markdown, RTF, TXT</p>
            <strong>Browse Files</strong>

            <div className="upload-format-pills">
              {supportedTypes.map((type) => (
                <span key={type}>{type}</span>
              ))}
            </div>
          </label>

          <AnimatePresence>
            {file && (
              <motion.div
                className="file-preview-card"
                initial={{ opacity: 0, y: 12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.98 }}
              >
                <div className={`file-preview-thumb ${fileMeta.className}`}>
                  {previewUrl ? <img src={previewUrl} alt="" /> : <span>{fileMeta.preview}</span>}
                </div>

                <div className="file-preview-copy">
                  <span className="ai-ready">AI ready for extraction</span>
                  <h3>{file.name}</h3>
                  <p>{fileMeta.label} file · {formatFileSize(file.size)}</p>
                  <div className="ai-progress"><i /></div>
                  <small>Preparing AI extraction...</small>
                </div>

                <button type="button" className="remove-file-btn" onClick={removeFile}>
                  Remove
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="upload-action-row">
            <button type="button" className="upload-clear-btn" onClick={clearForm}>
              Clear
            </button>

            <Button className="upload-submit-btn" disabled={loading}>
              {loading ? (
                <>
                  <span className="upload-spinner" />
                  Uploading & Processing...
                </>
              ) : (
                'Upload Notes'
              )}
            </Button>
          </div>
        </section>

        <aside className="upload-side-panel">
          <section className="tips-panel">
            <div className="upload-card-heading">
              <span>Best Results Tips</span>
              <h2>Cleaner input, smarter AI.</h2>
            </div>

            <div className="tips-list">
              {tips.map((tip, index) => (
                <div key={tip}>
                  <b>{index + 1}</b>
                  <span>{tip}</span>
                </div>
              ))}
            </div>
          </section>
        </aside>
      </motion.form>

      {subjectId && (
      <section className="recent-upload-section">
        <div className="upload-card-heading">
          <span>Recent Uploads</span>
          <h2>Latest material in this subject.</h2>
        </div>

        <div className="recent-upload-grid">
          {recentUploads.length ? (
            recentUploads.slice(0, 6).map((note) => (
              <article key={note.id} className="recent-upload-card">
                <div className={`recent-file-icon ${note.fileType || 'file'}`}>
                  {(note.fileType || 'file').slice(0, 3).toUpperCase()}
                </div>

                <div>
                  <h3>{note.title}</h3>
                  <p>
                    {selectedSubject?.name || 'Subject'} ·{' '}
                    {note.createdAt ? new Date(note.createdAt).toLocaleDateString() : 'Just now'}
                  </p>
                  <span>{note.status || 'processing'}</span>
                </div>

                <div className="recent-actions">
                  <button type="button" onClick={() => navigate(`/notes/${note.id}`)}>
                    View
                  </button>
                  <button type="button" onClick={() => navigate(`/chat/${note.subjectId || subjectId}`)}>
                    Chat
                  </button>
                  <button type="button" onClick={() => navigate(`/quiz/${note.subjectId || subjectId}`)}>
                    Generate Quiz
                  </button>
                </div>
              </article>
            ))
          ) : (
            <div className="recent-empty-state">
              <strong>No recent uploads yet</strong>
              <p>Your uploaded notes will appear here after you add new material for this subject.</p>
            </div>
          )}
        </div>
      </section>
      )}
    </div>
  );
}
