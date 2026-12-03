import React, { useState, useRef, useEffect } from 'react';
import ChatMessage from './ChatMessage';
import { sendChatMessage, getOrCreateSessionId, clearSession } from '../../services/chatApi';
import { trackChatOpen, trackChatClose, trackChatMessage, trackChatSuggestion, trackChatClear } from '../../utils/analytics';
import './Chat.css';

// Show rate-limit / validation messages as-is; hide anything technical
const friendlyError = (error) => {
  const message = error && error.message ? error.message : '';
  if (message.startsWith('Too many messages') || message.startsWith('Question')) {
    return message;
  }
  return 'Sorry, something went wrong. Please try again.';
};

const SUGGESTIONS = [
  'What does Tushar work on?',
  'His experience with AI agents',
  'Backend and Python experience',
  'How can I contact him?',
];

const ChatIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21 12a8 8 0 0 1-11.8 7L4 20l1.1-4.6A8 8 0 1 1 21 12z" />
  </svg>
);

const CloseIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" aria-hidden="true">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

const ResetIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 12a9 9 0 1 0 3-6.7" />
    <path d="M3 4v5h5" />
  </svg>
);

const SendIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

const Chat = () => {
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [sessionId, setSessionId] = useState(() => getOrCreateSessionId());
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (isChatOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isChatOpen]);

  // Close with Escape while the panel is open
  useEffect(() => {
    if (!isChatOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setIsChatOpen(false);
        trackChatClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isChatOpen]);

  const ask = async (question) => {
    const text = question.trim();
    if (!text || isLoading) return;

    const userMessage = { id: Date.now(), text, isUser: true };
    const botMessageId = Date.now() + 1;
    setMessages((prev) => [...prev, userMessage, { id: botMessageId, text: '', isUser: false }]);
    setInputValue('');
    setIsLoading(true);
    trackChatMessage(text.length);

    let accumulatedText = '';
    try {
      await sendChatMessage(text, sessionId, (chunk) => {
        accumulatedText += chunk;
        setMessages((prev) =>
          prev.map((msg) => (msg.id === botMessageId ? { ...msg, text: accumulatedText } : msg))
        );
      });
    } catch (error) {
      console.error('Error sending message:', error);
      setMessages((prev) =>
        prev.map((msg) => (msg.id === botMessageId ? { ...msg, text: friendlyError(error) } : msg))
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    ask(inputValue);
  };

  const handleSuggestionClick = (suggestion) => {
    trackChatSuggestion(suggestion);
    ask(suggestion);
  };

  const handleClearChat = () => {
    trackChatClear();
    setMessages([]);
    clearSession();
    setSessionId(getOrCreateSessionId());
  };

  const toggleChat = () => {
    const next = !isChatOpen;
    setIsChatOpen(next);
    if (next) trackChatOpen();
    else trackChatClose();
  };

  return (
    <>
      <button
        type="button"
        className={`chat-launcher ${isChatOpen ? 'is-open' : ''}`}
        onClick={toggleChat}
        aria-expanded={isChatOpen}
        aria-controls="chat-panel"
        aria-label={isChatOpen ? 'Close chat' : 'Open chat: ask about my experience'}
      >
        {isChatOpen ? <CloseIcon /> : <ChatIcon />}
        <span className="chat-launcher-label">{isChatOpen ? 'Close' : 'Ask about my work'}</span>
      </button>

      {isChatOpen && (
        <section id="chat-panel" className="chat-panel" role="dialog" aria-label="Ask about my experience">
          <header className="chat-header">
            <div className="chat-header-text">
              <h2 className="chat-title">Ask about my experience</h2>
              <p className="chat-subtitle">AI answers from my résumé · can be wrong</p>
            </div>
            <div className="chat-header-actions">
              <button type="button" className="chat-icon-btn" onClick={handleClearChat} aria-label="Clear conversation">
                <ResetIcon />
              </button>
              <button type="button" className="chat-icon-btn" onClick={toggleChat} aria-label="Close chat">
                <CloseIcon />
              </button>
            </div>
          </header>

          <div className="chat-messages" aria-live="polite">
            {messages.length === 0 ? (
              <div className="chat-welcome">
                <p>
                  Hi — I can answer questions about Tushar's work, skills and background. For anything else,{' '}
                  <a href="mailto:tushar0837@gmail.com">email him</a>.
                </p>
                <div className="chat-suggestions">
                  {SUGGESTIONS.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      className="chat-chip"
                      onClick={() => handleSuggestionClick(suggestion)}
                      disabled={isLoading}
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <ChatMessage
                  key={msg.id}
                  message={msg.text}
                  isUser={msg.isUser}
                  isTyping={!msg.isUser && !msg.text && isLoading}
                  onLinkClick={() => setIsChatOpen(false)}
                />
              ))
            )}
            <div ref={messagesEndRef} />
          </div>

          <form className="chat-form" onSubmit={handleSubmit}>
            <label htmlFor="chat-input" className="visually-hidden">Your question</label>
            <input
              id="chat-input"
              ref={inputRef}
              type="text"
              className="chat-input"
              placeholder="Ask a question…"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              disabled={isLoading}
              maxLength={500}
              autoComplete="off"
            />
            <button type="submit" className="chat-send" disabled={!inputValue.trim() || isLoading} aria-label="Send">
              {isLoading ? <span className="chat-spinner" aria-hidden="true" /> : <SendIcon />}
            </button>
          </form>
        </section>
      )}
    </>
  );
};

export default Chat;
