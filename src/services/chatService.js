/**
 * Separated service layer for Kinetic AI Coach (AI Fitness Chat Assistant).
 *
 * IMPORTANT:
 * - The supplied backend API documentation does NOT currently include a chat endpoint.
 * - Do NOT expose private API keys in frontend code.
 * - Set `VITE_AI_CHAT_ENDPOINT` in `.env` once a secure backend chat endpoint is ready.
 * - While unconfigured, this service transparently reports `configured: false` so the UI
 *   never pretends to generate live AI answers or fabricates workout/health claims.
 */

export const AI_CHAT_ENDPOINT = (import.meta.env.VITE_AI_CHAT_ENDPOINT || '').trim();

export const SUGGESTED_PROMPTS = [
  'How can I improve my squat technique?',
  'Explain my workout performance.',
  'What does movement velocity mean?',
  'How should I understand my fatigue trends?',
  'Give me a beginner-friendly workout explanation.',
];

export function isAIChatConfigured() {
  return Boolean(AI_CHAT_ENDPOINT);
}

/**
 * Sends a user prompt to the configured backend chat endpoint (if provided).
 * Returns an honest integration-pending response when no endpoint is configured.
 */
export async function sendCoachMessage({ message, history = [] }) {
  if (!message || !message.trim()) {
    throw new Error('Please enter a message.');
  }

  if (!AI_CHAT_ENDPOINT) {
    return {
      configured: false,
      role: 'assistant',
      status: 'pending_integration',
      content:
        'AI chat integration is currently pending. The supplied KineticTwin Pro backend contract does not yet include a chat endpoint, so no live AI model is connected to answer this prompt. Once your backend developer adds a chat route, set VITE_AI_CHAT_ENDPOINT in your .env file to enable live Kinetic AI Coach responses.',
      timestamp: new Date().toISOString(),
    };
  }

  const response = await fetch(AI_CHAT_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: message.trim(),
      history: history.map((item) => ({
        role: item.role,
        content: item.content,
      })),
    }),
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => null);
    throw new Error(
      errData?.error || errData?.message || `AI chat service responded with status ${response.status}.`
    );
  }

  const data = await response.json();
  const replyText = data?.reply || data?.message || data?.data?.reply;
  if (!replyText) {
    throw new Error('AI chat endpoint returned an unexpected response format.');
  }

  return {
    configured: true,
    role: 'assistant',
    status: 'delivered',
    content: replyText,
    timestamp: new Date().toISOString(),
  };
}
