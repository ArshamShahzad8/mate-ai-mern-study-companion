import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

const navLinks = [
  ['Features', 'features'],
  ['Dashboard', 'dashboard'],
  ['AI Tools', 'ai-tools'],
  ['FAQ', 'faq']
];

const stats = [
  ['Active Students', '18k+'],
  ['Uploaded Notes', '64k+'],
  ['AI Questions Asked', '220k+'],
  ['Flashcards Reviewed', '1.2M+']
];

const features = [
  ['AI Chat with Notes', 'Ask questions from your own PDFs, notes, and subject material with context-aware answers.'],
  ['Smart Quiz Generator', 'Turn chapters into quick practice sets with scores, review states, and retake flow.'],
  ['Flashcard Learning', 'Convert key points into crisp cards for focused revision and spaced practice.'],
  ['Subject Management', 'Keep classes, notes, quizzes, and flashcards grouped in one tidy workspace.'],
  ['Powerful Search', 'Find the exact note, answer, quiz, or topic across your learning library.'],
  ['Progress Tracking', 'Follow streaks, completed work, weak areas, and daily momentum from the dashboard.']
];

const steps = [
  ['Upload Notes', 'Drop in PDFs, lecture notes, or topic files.'],
  ['AI Processes Content', 'Mate_AI extracts concepts and learning signals.'],
  ['Generate Quizzes & Flashcards', 'Practice material appears when you need it.'],
  ['Learn Smarter', 'Review, search, ask, and track progress daily.']
];

const faqs = [
  ['How does AI chat work?', 'Upload notes, open AI Chat, and ask questions. Mate_AI answers using the study material attached to your account.'],
  ['Can I upload PDFs?', 'Yes. Mate_AI is designed around uploaded notes and PDFs so your learning tools stay connected to your real coursework.'],
  ['Are quizzes generated automatically?', 'Yes. Quiz generation can create practice questions from your notes so you can test yourself quickly.'],
  ['Can I track progress?', 'Yes. The dashboard surfaces notes, quiz activity, flashcards, and study momentum in one place.'],
  ['Is my data secure?', 'Your account routes are protected by tokens, and private learning data stays tied to your authenticated profile.']
];

const fadeUp = {
  hidden: { opacity: 0, y: 26 },
  show: { opacity: 1, y: 0, transition: { duration: 0.65, ease: 'easeOut' } }
};

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09 } }
};

export default function Landing() {
  const [scrolled, setScrolled] = useState(false);
  const [activeFaq, setActiveFaq] = useState(0);
  const [glow, setGlow] = useState({ x: 50, y: 20 });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const dashboardRows = useMemo(() => ['Machine Learning', 'Web Technologies', 'Database Systems'], []);

  const scrollToSection = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <main
      className="landing-premium"
      onMouseMove={(event) => setGlow({ x: event.clientX, y: event.clientY })}
      style={{ '--glow-x': `${glow.x}px`, '--glow-y': `${glow.y}px` }}
    >
      <div className="cursor-glow" />

      <header className={`premium-nav ${scrolled ? 'is-scrolled' : ''}`}>
        <Link to="/" className="premium-brand" aria-label="Mate_AI home">
          <img src="/mate-brand-logo.png" alt="" />
          <span>
            Mate_AI
            <small>Study Smartly</small>
          </span>
        </Link>

        <nav className="premium-nav-links" aria-label="Landing sections">
          {navLinks.map(([label, id]) => (
            <button key={id} type="button" onClick={() => scrollToSection(id)}>
              {label}
            </button>
          ))}
        </nav>

        <div className="premium-nav-actions">
          <Link to="/login" className="nav-login">Login</Link>
          <Link to="/signup" className="nav-start">Get Started</Link>
        </div>
      </header>

      <section className="premium-hero" id="top">
        <motion.div className="hero-copy-premium" initial="hidden" animate="show" variants={stagger}>
          <motion.span className="landing-badge" variants={fadeUp}>AI-Powered Student Learning Platform</motion.span>
          <motion.h1 variants={fadeUp}>Study Smarter with AI</motion.h1>
          <motion.p variants={fadeUp}>
            Upload notes, generate quizzes, chat with your study material, create flashcards, track progress,
            and organize your learning in one intelligent workspace.
          </motion.p>
          <motion.div className="hero-cta-row" variants={fadeUp}>
            <Link to="/signup" className="cta-primary">Get Started</Link>
            <button type="button" className="cta-secondary" onClick={() => scrollToSection('features')}>Explore Features</button>
          </motion.div>
          <motion.div className="trust-mini" variants={fadeUp}>
            <span><strong>10k+</strong> Notes Uploaded</span>
            <span><strong>5k+</strong> Quizzes Generated</span>
            <span><strong>Smart</strong> AI Learning</span>
          </motion.div>
        </motion.div>

        <motion.div
          className="hero-dashboard-wrap"
          initial={{ opacity: 0, scale: 0.94, y: 30 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.8, ease: 'easeOut', delay: 0.15 }}
        >
          <motion.div className="floating-card note-card" animate={{ y: [0, -12, 0] }} transition={{ duration: 4, repeat: Infinity }}>
            <strong>New summary ready</strong>
            <span>3 pages condensed</span>
          </motion.div>
          <motion.div className="floating-card score-card" animate={{ y: [0, 14, 0] }} transition={{ duration: 5, repeat: Infinity }}>
            <strong>Quiz Score</strong>
            <span>92%</span>
          </motion.div>
          <motion.div className="floating-card chat-card" animate={{ x: [0, 10, 0] }} transition={{ duration: 4.4, repeat: Infinity }}>
            <strong>AI</strong>
            <span>Ask me about your notes</span>
          </motion.div>

          <div className="dashboard-mockup">
            <div className="mockup-topbar">
              <span className="mock-dots"><i /><i /><i /></span>
              <div className="mock-search">Search notes, quizzes, flashcards</div>
            </div>
            <div className="mockup-grid">
              <aside className="mock-sidebar">
                <strong>Subjects</strong>
                {dashboardRows.map((row) => <span key={row}>{row}</span>)}
              </aside>
              <section className="mock-main">
                <div className="mock-welcome">
                  <span>Today</span>
                  <strong>Keep your streak alive</strong>
                </div>
                <div className="mock-cards">
                  <div><span>Notes</span><strong>128</strong></div>
                  <div><span>Flashcards</span><strong>540</strong></div>
                  <div><span>Progress</span><strong>78%</strong></div>
                </div>
                <div className="mock-chat">
                  <span>AI Chat</span>
                  <p>Explain neural networks from my uploaded lecture.</p>
                  <b>Neural networks learn layered patterns from examples...</b>
                </div>
              </section>
            </div>
          </div>
        </motion.div>
      </section>

      <motion.section className="stat-strip" initial="hidden" whileInView="show" viewport={{ once: true, margin: '-80px' }} variants={stagger}>
        {stats.map(([label, value]) => (
          <motion.article key={label} variants={fadeUp}>
            <strong>{value}</strong>
            <span>{label}</span>
          </motion.article>
        ))}
      </motion.section>

      <section className="landing-section" id="features">
        <motion.div className="section-heading" initial="hidden" whileInView="show" viewport={{ once: true }} variants={fadeUp}>
          <span>Features</span>
          <h2>Everything a student needs to move faster.</h2>
        </motion.div>
        <motion.div className="premium-feature-grid" initial="hidden" whileInView="show" viewport={{ once: true, margin: '-80px' }} variants={stagger}>
          {features.map(([title, description], index) => (
            <motion.article className="premium-feature-card" key={title} variants={fadeUp}>
              <div className="feature-glyph">{String(index + 1).padStart(2, '0')}</div>
              <h3>{title}</h3>
              <p>{description}</p>
            </motion.article>
          ))}
        </motion.div>
      </section>

      <section className="ai-showcase" id="ai-tools">
        <motion.div className="ai-showcase-copy" initial="hidden" whileInView="show" viewport={{ once: true }} variants={fadeUp}>
          <span>AI Tools</span>
          <h2>Chat, summarize, highlight, and generate practice from one uploaded PDF.</h2>
          <p>Mate_AI keeps your learning flow inside one workspace, so notes become answers, answers become quizzes, and weak areas become flashcards.</p>
        </motion.div>
        <motion.div className="ai-terminal" initial={{ opacity: 0, y: 28 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.65 }}>
          <div className="pdf-pill">Uploaded: Operating Systems Notes.pdf</div>
          <div className="highlight-line">Highlighted text: process scheduling, deadlock, memory paging</div>
          <div className="typing-line">Mate_AI is typing...</div>
          <div className="ai-bubble">Deadlock happens when processes wait on each other forever. Here is a 4-point summary and a quiz question.</div>
          <div className="quiz-pill">Generated Quiz: 8 questions</div>
        </motion.div>
      </section>

      <section className="landing-section">
        <motion.div className="section-heading" initial="hidden" whileInView="show" viewport={{ once: true }} variants={fadeUp}>
          <span>How It Works</span>
          <h2>From upload to confident revision in four steps.</h2>
        </motion.div>
        <div className="process-line">
          {steps.map(([title, description], index) => (
            <motion.article key={title} initial="hidden" whileInView="show" viewport={{ once: true }} variants={fadeUp}>
              <div>{index + 1}</div>
              <h3>{title}</h3>
              <p>{description}</p>
            </motion.article>
          ))}
        </div>
      </section>

      <section className="dashboard-preview-section" id="dashboard">
        <motion.div className="section-heading" initial="hidden" whileInView="show" viewport={{ once: true }} variants={fadeUp}>
          <span>Dashboard</span>
          <h2>A calm command center for every subject.</h2>
        </motion.div>
        <div className="layered-preview">
          {['Dashboard screen', 'Profile screen', 'Subject screen', 'Search screen', 'Quiz screen'].map((item, index) => (
            <motion.div
              key={item}
              className={`preview-layer layer-${index + 1}`}
              whileHover={{ scale: 1.04, y: -8 }}
              transition={{ type: 'spring', stiffness: 240, damping: 20 }}
            >
              <span>{item}</span>
              <strong>{['72%', 'Student', '9 files', 'Instant', 'A grade'][index]}</strong>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="faq-section" id="faq">
        <motion.div className="section-heading" initial="hidden" whileInView="show" viewport={{ once: true }} variants={fadeUp}>
          <span>FAQ</span>
          <h2>Quick answers before you start.</h2>
        </motion.div>
        <div className="faq-list">
          {faqs.map(([question, answer], index) => (
            <button
              className={`faq-item ${activeFaq === index ? 'active' : ''}`}
              type="button"
              key={question}
              onClick={() => setActiveFaq(activeFaq === index ? -1 : index)}
            >
              <span>{question}</span>
              <p>{answer}</p>
            </button>
          ))}
        </div>
      </section>

      <section className="final-cta">
        <h2>Start Learning Smarter Today</h2>
        <p>Bring notes, quizzes, flashcards, search, and AI chat into one premium student workspace.</p>
        <div>
          <Link to="/signup" className="cta-primary">Create Account</Link>
          <Link to="/login" className="cta-secondary dark">Login</Link>
        </div>
      </section>

      <footer className="premium-footer">
        <Link to="/" className="premium-brand">
          <img src="/mate-brand-logo.png" alt="" />
          <span>Mate_AI<small>Study Smartly</small></span>
        </Link>
        <div>
          <button type="button" onClick={() => scrollToSection('features')}>Features</button>
          <button type="button" onClick={() => scrollToSection('faq')}>FAQ</button>
          <span>Privacy Policy</span>
          <span>Terms</span>
        </div>
        <p>Copyright 2026 Mate_AI. All rights reserved.</p>
      </footer>
    </main>
  );
}
