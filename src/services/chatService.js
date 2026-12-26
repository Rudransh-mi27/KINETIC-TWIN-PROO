/**
 * Kinetic AI Coach prompt suggestions and API wrapper.
 * Requests go through the centralized `sendChatMessage` helper in `src/services/api.js`
 * (`POST ${API_BASE_URL}/chat`) with automatic `deviceId` isolation.
 */
export { sendChatMessage as sendCoachMessage } from './api';

export const SUGGESTED_PROMPTS = [
  'How can I improve my squat technique?',
  'Explain my recent workout performance.',
  'What does movement velocity mean?',
  'How should I understand my fatigue trends?',
  'Mera pushup form kaise improve karoon?',
];

export function isAIChatConfigured() {
  return true;
}
