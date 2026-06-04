import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import Loader from '../components/Loader';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

const quickActions = [
  ['Summarize', 'Summarize this file'],
  ['Key Points', 'Extract key points'],
  ['Explain Simply', 'Explain simply'],
  ['Generate Quiz', 'Generate quiz']
];

const suggestedPrompts = [
  'Summarize my lecture',
  'Generate flashcards',
  'Create quiz questions',
  'Explain difficult concepts'
];

export default function Chat() {
  const { subjectId } = useParams();
  const [searchParams] = useSearchParams();
  const noteIdFromRoute = searchParams.get('noteId') || '';
  const { user } = useAuth();

  const [subjects, setSubjects] = useState([]);
  const [notes, setNotes] = useState([]);
  const [activeSubject, setActiveSubject] = useState(subjectId || '');
  const [session, setSession] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [attachMenu, setAttachMenu] = useState(false);
  const [showNotePicker, setShowNotePicker] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notesLoading, setNotesLoading] = useState(false);
  const [replying, setReplying] = useState(false);
  const [error, setError] = useState('');
  const [copiedMessageId, setCopiedMessageId] = useState('');

  const fileInputRef = useRef(null);
  const endRef = useRef(null);
  const streamTimerRef = useRef(null);
  const autoAttachedNoteRef = useRef('');

  const selectedSubject = useMemo(
    () => subjects.find((item) => item.id === activeSubject),
    [subjects, activeSubject]
  );

  useEffect(() => {
    api.get('/subjects')
      .then((data) => {
        const list = data.subjects || [];
        setSubjects(list);
        setActiveSubject(subjectId || '');
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [subjectId]);

  useEffect(() => {
    setNotes([]);

    if (!activeSubject) return;

    setNotesLoading(true);
    api.get(`/notes?subjectId=${activeSubject}`)
      .then((data) => setNotes(data.notes || []))
      .catch(() => setNotes([]))
      .finally(() => setNotesLoading(false));
  }, [activeSubject]);

  useEffect(() => {
    if (!noteIdFromRoute || autoAttachedNoteRef.current === noteIdFromRoute) return;

    autoAttachedNoteRef.current = noteIdFromRoute;
    api.get(`/notes/${noteIdFromRoute}`)
      .then((note) => {
        setAttachments((current) => {
          if (current.some((item) => item.id === note.id && item.source === 'note')) return current;

          return [
            ...current,
            {
              id: note.id,
              source: 'note',
              title: note.title,
              type: note.fileType || 'note',
              subjectName: selectedSubject?.name || 'Subject',
              content: note.extractedText || ''
            }
          ];
        });
      })
      .catch(() => {});
  }, [noteIdFromRoute, selectedSubject]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, replying]);

  useEffect(() => () => {
    if (streamTimerRef.current) clearInterval(streamTimerRef.current);
  }, []);

  const ensureSession = async () => {
    const sessionSubjectId = session?.subjectId ? String(session.subjectId) : '';
    if (session && sessionSubjectId === activeSubject) return session;

    const created = await api.post('/chat/sessions', {
      subjectId: activeSubject || null,
      title: activeSubject ? `Chat - ${selectedSubject?.name || 'Subject'}` : 'General Chat'
    });

    setSession(created);
    setMessages([]);
    return created;
  };

  const send = async (event) => {
    event.preventDefault();
    if (!input.trim()) return;

    setError('');
    setReplying(true);

    const text = input.trim();
    const messageForApi = buildMessageWithAttachments(text, attachments);

    setInput('');
    setMessages((current) => [
      ...current,
      { role: 'user', content: text, id: `local-${Date.now()}`, attachments }
    ]);

    try {
      const currentSession = await ensureSession();
      const data = await api.post(`/chat/sessions/${currentSession.sessionId}/messages`, {
        message: messageForApi
      });

      const assistantId = data.aiResponse.id || `assistant-${Date.now()}`;
      setMessages((current) => [
        ...current.filter((message) => !String(message.id).startsWith('local-')),
        { ...data.userMessage, content: text, attachments },
        { ...data.aiResponse, id: assistantId, content: '', streaming: true }
      ]);
      streamAssistantMessage(assistantId, data.aiResponse.content);
    } catch (err) {
      setError(err.message);
    } finally {
      setReplying(false);
    }
  };

  const newChat = () => {
    if (streamTimerRef.current) clearInterval(streamTimerRef.current);
    setSession(null);
    setMessages([]);
    setInput('');
    setAttachments([]);
    setShowNotePicker(false);
    setAttachMenu(false);
    setReplying(false);
  };

  const streamAssistantMessage = (messageId, fullText) => {
    if (streamTimerRef.current) clearInterval(streamTimerRef.current);

    let index = 0;
    const step = Math.max(8, Math.ceil(fullText.length / 90));

    streamTimerRef.current = setInterval(() => {
      index = Math.min(fullText.length, index + step);
      const nextText = fullText.slice(0, index);

      setMessages((current) => current.map((message) => (
        message.id === messageId
          ? { ...message, content: nextText, streaming: index < fullText.length }
          : message
      )));

      if (index >= fullText.length) {
        clearInterval(streamTimerRef.current);
        streamTimerRef.current = null;
      }
    }, 22);
  };

  const addNoteAttachment = async (note) => {
    let noteDetails = note;

    try {
      noteDetails = await api.get(`/notes/${note.id}`);
    } catch {
      noteDetails = note;
    }

    setAttachments((current) => {
      if (current.some((item) => item.id === note.id && item.source === 'note')) return current;

      return [
        ...current,
        {
          id: note.id,
          source: 'note',
          title: note.title,
          type: note.fileType || 'note',
          subjectName: selectedSubject?.name || 'Subject',
          content: noteDetails.extractedText || ''
        }
      ];
    });
  };

  const copyAssistantResponse = async (message) => {
    const text = String(message.content || '').trim();
    if (!text) return;

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }

      setCopiedMessageId(message.id);
      setTimeout(() => setCopiedMessageId((current) => (current === message.id ? '' : current)), 1400);
    } catch {
      setError('Could not copy this response. Please try again.');
    }
  };

  const deleteAssistantResponse = (messageId) => {
    setMessages((current) => current.filter((message) => message.id !== messageId));
  };

  const handleFiles = async (event) => {
    const files = Array.from(event.target.files || []);
    const fileAttachments = await Promise.all(files.map(async (file) => ({
      id: `${file.name}-${file.lastModified}`,
      source: 'device',
      title: file.name,
      type: file.type || 'file',
      size: file.size,
      content: file.type.includes('text') || file.name.toLowerCase().endsWith('.txt')
        ? await file.text()
        : ''
    })));

    setAttachments((current) => [
      ...current,
      ...fileAttachments
    ]);

    event.target.value = '';
  };

  if (loading) return <Loader label="Opening AI Chat..." />;

  return (
    <div className="ai-chat-screen">
      <header className="ai-chat-header">
        <button type="button" className="ai-back-btn" onClick={() => window.history.back()} aria-label="Back">←</button>
        <div>
          <h1>AI Chat</h1>
          <p>{selectedSubject ? `${selectedSubject.name} context` : 'General study assistant'}</p>
        </div>
        <div className="ai-user-pill">
          <span>{(user?.name || 'S').slice(0, 1).toUpperCase()}</span>
          <div>
            <strong>{user?.name || 'Student'}</strong>
            <small>Online</small>
          </div>
        </div>
      </header>

      {error && <div className="alert error">{error}</div>}

      <section className="ai-chat-toolbar">
        <label>
          <span>Subject</span>
          <select value={activeSubject} onChange={(event) => { setActiveSubject(event.target.value); newChat(); }}>
            <option value="">General Chat</option>
            {subjects.map((subject) => (
              <option key={subject.id} value={subject.id}>{subject.name}</option>
            ))}
          </select>
        </label>

        <div className="ai-quick-actions">
          {quickActions.map(([label, prompt]) => (
            <button type="button" key={label} onClick={() => setInput(prompt)}>
              <span />
              {label}
            </button>
          ))}
        </div>
        <button type="button" className="ai-new-chat-btn" onClick={newChat}>New Chat</button>
      </section>

      <main className="ai-chat-body">
        {showNotePicker && (
          <section className="note-attach-panel">
            <div>
              <strong>Add from Existing Notes</strong>
              <button type="button" onClick={() => setShowNotePicker(false)}>Close</button>
            </div>
            {notesLoading ? (
              <p>Loading notes...</p>
            ) : notes.length ? (
              <div className="note-attach-grid">
                {notes.map((note) => (
                  <button type="button" key={note.id} onClick={() => addNoteAttachment(note)}>
                    <span>{note.title}</span>
                    <small>{attachments.some((item) => item.id === note.id && item.source === 'note') ? 'Attached' : 'Attach'}</small>
                  </button>
                ))}
              </div>
            ) : (
              <p>No notes found for this subject.</p>
            )}
          </section>
        )}

        {attachments.length > 0 && (
          <section className="chat-attachments">
            {attachments.map((item) => (
              <article key={`${item.source}-${item.id}`}>
                <span>{item.source === 'note' ? 'Note' : 'File'}</span>
                <div>
                  <strong>{item.title}</strong>
                  <small>{item.source === 'note' ? item.subjectName : formatSize(item.size)}</small>
                </div>
                <button type="button" onClick={() => setAttachments((current) => current.filter((file) => file.id !== item.id))}>x</button>
              </article>
            ))}
          </section>
        )}

        <section className="ai-messages">
          {!messages.length && <AIWelcome setInput={setInput} />}

          {messages.map((message) => (
            <div key={message.id} className={`ai-bubble ${message.role === 'user' ? 'user' : 'assistant'}`}>
              {message.attachments?.length > 0 && (
                <div className="bubble-files">
                  {message.attachments.map((item) => (
                    <span key={`${item.source}-${item.id}`}>{item.title}</span>
                  ))}
                </div>
              )}
              {message.role === 'assistant' ? (
                <>
                  <StructuredAiContent content={message.content} streaming={message.streaming} />
                  {!message.streaming && (
                    <div className="ai-response-actions">
                      <button
                        type="button"
                        onClick={() => copyAssistantResponse(message)}
                        aria-label={copiedMessageId === message.id ? 'Copied response' : 'Copy response'}
                        title={copiedMessageId === message.id ? 'Copied' : 'Copy'}
                      >
                        <ActionIcon name={copiedMessageId === message.id ? 'check' : 'copy'} />
                      </button>
                      <button
                        type="button"
                        className="danger"
                        onClick={() => deleteAssistantResponse(message.id)}
                        aria-label="Delete response"
                        title="Delete"
                      >
                        <ActionIcon name="trash" />
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <PlainMessage content={message.content} />
              )}
            </div>
          ))}

          {replying && (
            <div className="ai-bubble assistant typing-bubble">
              <span /><span /><span />
            </div>
          )}
          <div ref={endRef} />
        </section>
      </main>

      <form className="ai-chat-inputbar" onSubmit={send}>
        <div className="attach-menu-wrap">
          <button type="button" className="plus-btn" onClick={() => setAttachMenu((value) => !value)}>+</button>
          {attachMenu && (
            <div className="attach-menu">
              <button type="button" onClick={() => { setShowNotePicker(true); setAttachMenu(false); }}>
                <span>Notes</span>
                Add Existing Notes
              </button>
              <button type="button" onClick={() => { fileInputRef.current?.click(); setAttachMenu(false); }}>
                <span>Files</span>
                Upload Files
              </button>
            </div>
          )}
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf,image/*,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.md,.csv,.json,.rtf"
            onChange={handleFiles}
            hidden
          />
        </div>

        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Ask anything about your notes..."
        />

        <button type="submit" disabled={replying || !input.trim()}>
          Send
        </button>
      </form>
    </div>
  );
}

function PlainMessage({ content }) {
  return (
    <div className="ai-message-text">
      {String(content || '').split('\n').map((line, index) => (
        <p key={`${line}-${index}`}>{line || '\u00a0'}</p>
      ))}
    </div>
  );
}

function ActionIcon({ name }) {
  const icons = {
    copy: (
      <>
        <rect x="8" y="8" width="11" height="11" rx="2" />
        <path d="M5 15H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v1" />
      </>
    ),
    check: (
      <path d="M20 6 9 17l-5-5" />
    ),
    trash: (
      <>
        <path d="M3 6h18" />
        <path d="M8 6V4h8v2" />
        <path d="M19 6l-1 14H6L5 6" />
        <path d="M10 11v5" />
        <path d="M14 11v5" />
      </>
    )
  };

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {icons[name] || icons.copy}
    </svg>
  );
}

function StructuredAiContent({ content, streaming }) {
  const blocks = parseAiBlocks(content);

  if (!blocks.length) {
    return (
      <div className="ai-message-rendered">
        {streaming && <span className="ai-stream-cursor" />}
      </div>
    );
  }

  return (
    <div className="ai-message-rendered">
      {blocks.map((block, index) => {
        if (block.type === 'heading') {
          const Heading = block.level === 3 ? 'h4' : 'h3';
          return <Heading key={index}>{formatInlineText(block.text)}</Heading>;
        }

        if (block.type === 'list') {
          const ListTag = block.ordered ? 'ol' : 'ul';
          return (
            <ListTag key={index}>
              {block.items.map((item, itemIndex) => (
                <li key={`${item}-${itemIndex}`}>{formatInlineText(item)}</li>
              ))}
            </ListTag>
          );
        }

        if (block.type === 'code') {
          return (
            <pre key={index}>
              <code>{block.text}</code>
            </pre>
          );
        }

        return <p key={index}>{formatInlineText(block.text)}</p>;
      })}
      {streaming && <span className="ai-stream-cursor" />}
    </div>
  );
}

function parseAiBlocks(content = '') {
  const lines = String(content || '').replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let paragraph = [];
  let list = null;
  let code = null;

  const flushParagraph = () => {
    if (paragraph.length) {
      blocks.push({ type: 'paragraph', text: paragraph.join(' ') });
      paragraph = [];
    }
  };

  const flushList = () => {
    if (list?.items?.length) blocks.push(list);
    list = null;
  };

  lines.forEach((rawLine) => {
    const line = rawLine.trim();

    if (line.startsWith('```')) {
      flushParagraph();
      flushList();

      if (code) {
        blocks.push({ type: 'code', text: code.join('\n') });
        code = null;
      } else {
        code = [];
      }
      return;
    }

    if (code) {
      code.push(rawLine);
      return;
    }

    if (!line) {
      flushParagraph();
      flushList();
      return;
    }

    const heading = line.match(/^(#{1,3})\s+(.+)$/);
    if (heading) {
      flushParagraph();
      flushList();
      blocks.push({ type: 'heading', level: heading[1].length, text: heading[2] });
      return;
    }

    const unordered = line.match(/^[-*]\s+(.+)$/);
    const ordered = line.match(/^\d+[.)]\s+(.+)$/);
    if (unordered || ordered) {
      flushParagraph();
      const nextOrdered = Boolean(ordered);
      if (!list || list.ordered !== nextOrdered) flushList();
      if (!list) list = { type: 'list', ordered: nextOrdered, items: [] };
      list.items.push((unordered || ordered)[1]);
      return;
    }

    flushList();
    paragraph.push(line);
  });

  flushParagraph();
  flushList();
  if (code) blocks.push({ type: 'code', text: code.join('\n') });

  return blocks;
}

function formatInlineText(text = '') {
  const parts = String(text).split(/(`[^`]+`|\*\*[^*]+\*\*)/g).filter(Boolean);

  return parts.map((part, index) => {
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={index}>{part.slice(1, -1)}</code>;
    }
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    return part;
  });
}

function AIWelcome({ setInput }) {
  return (
    <div className="ai-welcome">
      <div className="ai-orb">
        <span />
      </div>
      <h2>How can I help with your notes today?</h2>
      <p>Attach study material, choose a subject, and let Mate_AI explain, summarize, quiz, or turn concepts into revision cards.</p>
      <div className="ai-prompt-grid">
        {suggestedPrompts.map((prompt) => (
          <button type="button" key={prompt} onClick={() => setInput(prompt)}>
            {prompt}
          </button>
        ))}
      </div>
    </div>
  );
}

function buildMessageWithAttachments(message, attachments) {
  if (!attachments.length) return message;

  const context = attachments.map((item) => (
    `- ${item.title} (${item.source === 'note' ? 'existing note' : 'uploaded file'})${item.content ? `\n${item.content.slice(0, 6000)}` : ''}`
  )).join('\n');

  return `${message}\n\nAttached study material:\n${context}`;
}

function formatSize(size = 0) {
  if (!size) return 'Uploaded file';
  if (size < 1024 * 1024) return `${Math.round(size / 1024)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}
