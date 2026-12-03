import './App.css';
import { Link } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import Chat from './components/Chat/Chat';
import {
  trackSocialClick,
  trackCalendlyScroll,
  trackScrollToTop,
  trackResumeView,
  trackScrollDepth,
  trackTimeOnPage,
  trackCalendlyEventScheduled,
} from './utils/analytics';

const EMAIL = 'tushar0837@gmail.com';
const INDUSTRY_YEARS = 8;

const calculateYearsOfExperience = () => {
  const careerStartDate = new Date('2015-11-25');
  const yearsDiff = (new Date() - careerStartDate) / (1000 * 60 * 60 * 24 * 365.25);
  const decimalPart = yearsDiff - Math.floor(yearsDiff);
  return decimalPart > 0.75 ? Math.ceil(yearsDiff) : Math.floor(yearsDiff);
};

const EXPERIENCE = [
  {
    period: '2019 — Present',
    company: 'Flyhomes',
    role: 'Staff Software Engineer',
    summary:
      'Agentic AI, backend architecture, sales pipeline and integrations for a US real-estate brokerage and mortgage platform. Developer of the Month.',
  },
  {
    period: '2018 — 2019',
    company: 'Think Future Technologies',
    role: 'Software Engineer',
    summary: 'Full-cycle mobile and web apps for domestic and international clients.',
  },
  {
    period: '2015 — 2018',
    company: 'Capgemini',
    role: 'Senior Analyst',
    summary: 'Test automation and tooling; mentored three analysts. Star of the Month.',
  },
];

const FOCUS_AREAS = [
  {
    title: 'AI agents & workflow automation',
    body:
      'Agentic AI systems that read documents, images and data from third-party APIs and automate multi-step business workflows end to end — built with LangGraph, LangChain, OpenAI, RAG and FastAPI.',
  },
  {
    title: 'Backend & platform engineering',
    body:
      'Python and FastAPI microservices, third-party integrations (Salesforce, JustCall, Skedulo) and event-driven systems on Kafka, PostgreSQL and Redis, running on AWS and Google Cloud.',
  },
  {
    title: 'Full-stack product engineering',
    body:
      'React and React Native front ends on Python and Ruby on Rails back ends — and leading and mentoring engineering teams from concept to production.',
  },
];

const STACK = [
  'Python', 'FastAPI', 'Django', 'Ruby on Rails', 'React', 'React Native', 'PostgreSQL',
  'Redis', 'Kafka', 'AWS', 'Google Cloud', 'Docker', 'LangGraph', 'LangChain', 'OpenAI',
];

function App() {
  const yearsOfExperience = calculateYearsOfExperience();

  // Track time on page
  useEffect(() => {
    const startTime = Date.now();
    const trackTime = () => trackTimeOnPage(Math.floor((Date.now() - startTime) / 1000));
    window.addEventListener('beforeunload', trackTime);
    const interval = setInterval(trackTime, 30000);
    return () => {
      window.removeEventListener('beforeunload', trackTime);
      clearInterval(interval);
    };
  }, []);

  // Track scroll depth milestones (25/50/75/100%)
  useEffect(() => {
    const reached = new Set();
    const trackScroll = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      if (scrollable <= 0) return;
      const pct = Math.floor((window.scrollY / scrollable) * 100);
      [25, 50, 75, 100].forEach((m) => {
        if (pct >= m && !reached.has(m)) {
          reached.add(m);
          trackScrollDepth(m);
        }
      });
    };
    window.addEventListener('scroll', trackScroll, { passive: true });
    return () => window.removeEventListener('scroll', trackScroll);
  }, []);

  // Calendly is heavy (~3 MB, third-party cookies), so load it only when the
  // contact section is near the viewport or the visitor asks to book.
  const [calendlyReady, setCalendlyReady] = useState(false);
  const contactRef = useRef(null);

  useEffect(() => {
    if (calendlyReady) return undefined;
    const el = contactRef.current;
    if (!el || !('IntersectionObserver' in window)) {
      setCalendlyReady(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) setCalendlyReady(true);
      },
      { rootMargin: '200px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [calendlyReady]);

  // Calendly embed script + booking event (after the widget div is rendered)
  useEffect(() => {
    if (!calendlyReady) return undefined;
    const script = document.createElement('script');
    script.src = 'https://assets.calendly.com/assets/external/widget.js';
    script.async = true;
    document.body.appendChild(script);

    const handleCalendlyEvent = (e) => {
      if (e.data && e.data.event === 'calendly.event_scheduled') {
        trackCalendlyEventScheduled();
      }
    };
    window.addEventListener('message', handleCalendlyEvent);

    return () => {
      document.body.removeChild(script);
      window.removeEventListener('message', handleCalendlyEvent);
    };
  }, [calendlyReady]);

  // Deep link: /#book-meeting
  useEffect(() => {
    const handleHashChange = () => {
      if (window.location.hash === '#book-meeting') {
        setTimeout(() => {
          document.getElementById('book-meeting')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
      }
    };
    handleHashChange();
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const scrollToSection = (id, track) => (e) => {
    e.preventDefault();
    if (track) track();
    window.history.pushState(null, null, `#${id}`);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const scrollToTop = (e) => {
    e.preventDefault();
    trackScrollToTop();
    window.history.pushState(null, null, window.location.pathname);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scrollToBooking = scrollToSection('book-meeting', trackCalendlyScroll);
  const bookCall = (e) => {
    setCalendlyReady(true);
    scrollToBooking(e);
  };

  return (
    <div className="App">
      <header className="site-header">
        <nav className="container nav" aria-label="Main">
          <a href="/" className="brand" onClick={scrollToTop}>tushar batra</a>
          <div className="nav-links">
            <a href="#what-i-do" onClick={scrollToSection('what-i-do')}>What I do</a>
            <a href="#experience" onClick={scrollToSection('experience')}>Experience</a>
            <Link to="resume" target="_blank" onClick={() => trackResumeView()}>Résumé</Link>
            <a href="#book-meeting" className="btn btn-outline btn-sm" onClick={bookCall}>Book a call</a>
          </div>
        </nav>
      </header>

      <main>
        <section id="top" className="container hero" itemScope itemType="https://schema.org/Person">
          <div className="hero-text">
            <p className="eyebrow rise d1" itemProp="jobTitle">Staff Software Engineer</p>
            <h1 className="hero-name rise d2" itemProp="name">Tushar Batra</h1>
            <p className="hero-lede rise d3" itemProp="description">
              I lead backend and AI engineering for US real-estate and mortgage products — Python and FastAPI
              services, integrations, and LLM agents that take real work off people.
            </p>
            <p className="hero-meta rise d4">
              {yearsOfExperience} years · {INDUSTRY_YEARS} in US brokerage &amp; mortgage tech · Staff Engineer at
              Flyhomes · Bangalore
            </p>
            <div className="hero-actions rise d5">
              <a href="#book-meeting" className="btn btn-primary" onClick={bookCall}>Book a 30-min call</a>
              <Link to="resume" target="_blank" className="btn btn-outline" onClick={() => trackResumeView()}>
                Résumé (PDF)
              </Link>
            </div>
            <div className="hero-links rise d6">
              <a
                href="https://github.com/tushar0837"
                target="_blank"
                rel="noopener noreferrer"
                itemProp="sameAs"
                onClick={() => trackSocialClick('github')}
              >
                GitHub
              </a>
              <a
                href="https://www.linkedin.com/in/tushar0837/"
                target="_blank"
                rel="noopener noreferrer"
                itemProp="sameAs"
                onClick={() => trackSocialClick('linkedin')}
              >
                LinkedIn
              </a>
              <a href={`mailto:${EMAIL}`} itemProp="email" onClick={() => trackSocialClick('email')}>Email</a>
            </div>
          </div>
          <div className="hero-photo-wrap">
            <picture>
              <source srcSet="/headshot.webp" type="image/webp" />
              <img
                src="/headshot.jpg"
                alt="Tushar Batra, Staff Software Engineer"
                className="hero-photo"
                itemProp="image"
                width="240"
                height="240"
                loading="eager"
                fetchpriority="high"
              />
            </picture>
          </div>
        </section>

        <section id="what-i-do" className="container section" aria-labelledby="what-heading">
          <p className="section-label">01 — What I do</p>
          <h2 id="what-heading" className="visually-hidden">What I do</h2>
          <div className="focus-grid">
            {FOCUS_AREAS.map((area) => (
              <article key={area.title} className="focus reveal">
                <h3 className="focus-title">{area.title}</h3>
                <p className="focus-body">{area.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="experience" className="container section" aria-labelledby="experience-heading">
          <p className="section-label">02 — Experience</p>
          <h2 id="experience-heading" className="visually-hidden">Experience</h2>
          <div className="experience-grid">
            {EXPERIENCE.map((job) => (
              <article key={job.company} className="card reveal">
                <p className="card-period">{job.period}</p>
                <h3 className="card-company">{job.company}</h3>
                <p className="card-role">{job.role}</p>
                <p className="card-summary">{job.summary}</p>
              </article>
            ))}
          </div>
          <p className="stack reveal">Stack: {STACK.join(' · ')}</p>
        </section>

        <section
          id="book-meeting"
          ref={contactRef}
          className="container section contact"
          aria-labelledby="contact-heading"
        >
          <p className="section-label">03 — Contact</p>
          <div className="contact-head reveal">
            <h2 id="contact-heading" className="contact-title">Let's talk about your team or project.</h2>
            <a href={`mailto:${EMAIL}`} className="contact-email" onClick={() => trackSocialClick('email')}>
              {EMAIL}
            </a>
          </div>
          <div className="calendly-frame reveal">
            {calendlyReady ? (
              <div
                className="calendly-inline-widget"
                data-url="https://calendly.com/tushar0837?hide_gdpr_banner=1&background_color=111827&text_color=e5e7eb&primary_color=2563eb"
                role="region"
                aria-label="Book a meeting with Tushar on Calendly"
              ></div>
            ) : (
              <div className="calendly-placeholder">
                <p>Loading the booking calendar…</p>
                <a href="https://calendly.com/tushar0837" target="_blank" rel="noopener noreferrer">
                  Open Calendly in a new tab
                </a>
              </div>
            )}
          </div>
        </section>
      </main>

      <footer className="container site-footer">
        <div className="footer-inner">
          <span>© {new Date().getFullYear()} Tushar Batra</span>
          <a href="/" onClick={scrollToTop}>Back to top ↑</a>
        </div>
      </footer>

      <aside aria-label="Ask about my experience">
        <Chat />
      </aside>
    </div>
  );
}

export default App;
