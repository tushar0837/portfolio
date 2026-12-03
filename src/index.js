import React, { useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import { BrowserRouter as Router, Routes, Route, useNavigate } from 'react-router-dom';
import reportWebVitals from './reportWebVitals';

const RESUME_VERSION = '2026-12-03';

const Resume = () => {
  const navigate = useNavigate();

  useEffect(() => {
      // Bump RESUME_VERSION whenever the PDF changes so browsers fetch the new file
      const pdfUrl = `/Resume_TusharBatra.pdf?v=${RESUME_VERSION}`;

      // Redirect to the PDF file
      window.location.href = pdfUrl;

      // Optionally, navigate back if needed
      return () => navigate(-1);
  }, [navigate]);
};

const container = document.getElementById('root');
const app = (
  <Router>
    <Routes>
      <Route exact path='/' element={<App />}></Route>
      <Route exact path='/resume' element={<Resume />} />
      <Route exact path='/*' element={<App />} />
    </Routes>
  </Router>
);

// The build pre-renders the home page into index.html (scripts/prerender.js) so
// search engines and AI crawlers see real content; hydrate that markup if present.
if (container.hasChildNodes() && window.location.pathname === '/') {
  ReactDOM.hydrateRoot(container, app);
} else {
  ReactDOM.createRoot(container).render(app);
}

// Send Core Web Vitals to Google Analytics for SEO monitoring
// Learn more: https://bit.ly/CRA-vitals
reportWebVitals((metric) => {
  // Send to Google Analytics 4
  if (window.gtag) {
    window.gtag('event', metric.name, {
      event_category: 'Web Vitals',
      value: Math.round(metric.name === 'CLS' ? metric.value * 1000 : metric.value),
      event_label: metric.id,
      non_interaction: true,
    });
  }
});
