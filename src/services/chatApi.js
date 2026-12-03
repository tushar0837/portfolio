// Chat API Service with streaming support

const API_BASE_URL = process.env.REACT_APP_CHAT_API_URL || 'http://localhost:8000';
// Note: anything prefixed REACT_APP_ ships in the public JS bundle, so this
// token is only a light gate for local development, not a secret.
const API_TOKEN = process.env.REACT_APP_LOCALHOST_TOKEN;

/**
 * Get headers for API requests
 * @returns {Object} - Headers object
 */
const getHeaders = () => {
  const headers = {};
  if (API_TOKEN) {
    headers['X-API-Token'] = API_TOKEN;
  }
  return headers;
};

/**
 * Build the /chat URL with properly encoded query parameters
 */
const buildChatUrl = (question, sessionId) => {
  const params = new URLSearchParams({ question, session_id: sessionId });
  return `${API_BASE_URL}/chat?${params.toString()}`;
};

/**
 * Turn a failed response into a user-friendly error
 */
const toHttpError = async (response) => {
  if (response.status === 429) {
    return new Error('Too many messages! Please wait a while before chatting again.');
  }
  if (response.status === 400) {
    try {
      const body = await response.json();
      if (body && body.detail) return new Error(body.detail);
    } catch (_) {
      // fall through
    }
  }
  return new Error(`HTTP error! status: ${response.status}`);
};

/**
 * Parse one Server-Sent Event block into its data payload.
 * Multiple `data:` lines in one event are joined with "\n" (SSE spec),
 * which is how the backend sends text that contains line breaks.
 * @returns {string|null} payload, or null if the block has no data lines
 */
const parseSseEvent = (block) => {
  const dataLines = [];
  for (const line of block.split('\n')) {
    if (line.startsWith('data:')) {
      // Per spec, strip a single optional space after "data:"
      dataLines.push(line.startsWith('data: ') ? line.slice(6) : line.slice(5));
    }
  }
  return dataLines.length ? dataLines.join('\n') : null;
};

/**
 * Send a chat message with streaming support
 * @param {string} question - The user's question
 * @param {string} sessionId - Unique session identifier
 * @param {function} onChunk - Callback function for each streaming chunk
 * @returns {Promise<string>} - Complete response text
 */
export const sendChatMessage = async (question, sessionId, onChunk) => {
  const response = await fetch(buildChatUrl(question, sessionId), {
    method: 'GET',
    headers: getHeaders(),
  });

  if (!response.ok) {
    throw await toHttpError(response);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let fullText = '';
  let buffer = '';

  const handleEvent = (block) => {
    const content = parseSseEvent(block.replace(/\r/g, ''));
    if (content === null || content === '[DONE]') return;
    if (content.startsWith('Error:')) {
      console.warn('Backend error:', content);
    }
    fullText += content;
    if (onChunk) onChunk(content);
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });

    // Events are separated by a blank line; keep the last (incomplete) one
    const events = buffer.split('\n\n');
    buffer = events.pop() || '';
    events.forEach(handleEvent);
  }

  // Flush anything left without a trailing blank line
  buffer += decoder.decode();
  if (buffer.trim()) handleEvent(buffer);

  return fullText;
};

/**
 * Send a chat message without streaming (simple version)
 * @param {string} question - The user's question
 * @param {string} sessionId - Unique session identifier
 * @returns {Promise<string>} - Complete response text
 */
export const sendChatMessageSimple = async (question, sessionId) => {
  const response = await fetch(buildChatUrl(question, sessionId), {
    method: 'GET',
    headers: getHeaders(),
  });

  if (!response.ok) {
    throw await toHttpError(response);
  }

  const text = await response.text();
  return text
    .split('\n\n')
    .map(parseSseEvent)
    .filter((c) => c !== null && c !== '[DONE]')
    .join('');
};

/**
 * Generate a unique session ID for the chat
 * @returns {string} - Unique session ID
 */
export const generateSessionId = () => {
  return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

/**
 * Get or create session ID from localStorage
 * @returns {string} - Session ID
 */
export const getOrCreateSessionId = () => {
  const storageKey = 'chat_session_id';
  // No localStorage during build-time pre-rendering
  if (typeof window === 'undefined' || !window.localStorage) {
    return generateSessionId();
  }
  let sessionId = localStorage.getItem(storageKey);

  if (!sessionId) {
    sessionId = generateSessionId();
    localStorage.setItem(storageKey, sessionId);
  }

  return sessionId;
};

/**
 * Clear the current session
 */
export const clearSession = () => {
  localStorage.removeItem('chat_session_id');
};
