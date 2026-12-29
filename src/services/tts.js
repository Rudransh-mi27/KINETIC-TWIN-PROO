/**
 * ElevenLabs TTS Backend Proxy Service with in-memory Blob URL caching
 * and Roman Hinglish -> Devanagari conversion (for natural Indian pronunciation
 * without altering UI text).
 *
 * Uses ElevenLabs exclusively via `${API_BASE}/api/tts` (no Web Speech API).
 * No API keys live in the frontend.
 */

const rawApiBase =
  (import.meta.env.VITE_API_URL || '').trim() ||
  (import.meta.env.VITE_API_BASE_URL || '').trim() ||
  'http://localhost:5050';

// Normalize so `${API_BASE}/api/tts` never ends up as `/api/api/tts`
const API_BASE = rawApiBase.replace(/\/+$/, '').replace(/\/api$/i, '');
const TTS_ENDPOINT = `${API_BASE}/api/tts`;

/**
 * Maps Roman Hinglish UI phrases to crisp Devanagari strictly for TTS audio.
 * English fitness terms are transliterated cleanly so pronunciation stays natural.
 */
export const HINGLISH_TO_DEVANAGARI_TTS = {
  // Posture & form cues
  'Knees bahar push karo, andar mat jaane do.': 'नीज़ बाहर पुश करो, अंदर मत जाने दो।',
  'Hips straight rakho, body ek line mein.': 'हिप्स स्ट्रेट रखो, बॉडी एक लाइन में।',
  'Body mat hilao, elbows tight rakho.': 'बॉडी मत हिलाओ, एल्बोज़ टाइट रखो।',
  'Back straight rakho, aage mat jhuko.': 'बैक स्ट्रेट रखो, आगे मत झुको।',
  'Chest up rakho.': 'चेस्ट अप रखो।',
  'Good rep!': 'गुड रेप!',

  // Session start cues (all 4 exercises)
  'Chalo shuru karte hain! Squat set ready — chest up, back straight!':
    'चलो शुरू करते हैं! स्क्वाट सेट रेडी — चेस्ट अप रखो, बैक स्ट्रेट रखो!',
  'Chalo shuru karte hain! Push-up set ready — chest up, back straight!':
    'चलो शुरू करते हैं! पुश-अप सेट रेडी — कोर टाइट रखो, बैक स्ट्रेट रखो!',
  'Chalo shuru karte hain! Deadlift set ready — chest up, back straight!':
    'चलो शुरू करते हैं! डेडलिफ्ट सेट रेडी — चेस्ट अप रखो, बैक स्ट्रेट रखो!',
  'Chalo shuru karte hain! Bicep Curl set ready — chest up, back straight!':
    'चलो शुरू करते हैं! बाइसेप कर्ल सेट रेडी — चेस्ट अप रखो, एल्बोज़ टाइट रखो!',

  // Fatigue cue
  'Speed slow ho rahi hai — do controlled reps aur, phir rest lo.':
    'स्पीड स्लो हो रही है — दो कंट्रोल्ड रेप्स और लगाओ, फिर रेस्ट लो।',

  // Milestone cues
  'Paanch ho gaye, aise hi lagao!': 'पाँच हो गए, ऐसे ही लगाओ!',
  'Das complete! Bahut badhiya!': 'दस कंप्लीट! बहुत बढ़िया!',
  'Pandrah reps! Zabardast energy!': 'पंद्रह रेप्स! ज़बरदस्त एनर्जी!',
  'Bees reps! Solid stamina!': 'बीस रेप्स! सॉलिड स्टैमिना!',

  // Voice test cue
  'Kinetic AI Coach ready hai. Chalo workout shuru karte hain!':
    'काइनेटिक एआई कोच रेडी है। चलो वर्कआउट शुरू करते हैं!',
};

// In-memory cache: ttsText -> objectURL (audio/mpeg)
const audioCache = new Map();

let activeAudio = null;
let activeRequestId = 0;

const ENGLISH_NUMBER_WORDS = {
  1: 'One', 2: 'Two', 3: 'Three', 4: 'Four', 5: 'Five',
  6: 'Six', 7: 'Seven', 8: 'Eight', 9: 'Nine', 10: 'Ten',
  11: 'Eleven', 12: 'Twelve', 13: 'Thirteen', 14: 'Fourteen', 15: 'Fifteen',
  16: 'Sixteen', 17: 'Seventeen', 18: 'Eighteen', 19: 'Nineteen', 20: 'Twenty',
  21: 'Twenty-one', 22: 'Twenty-two', 23: 'Twenty-three', 24: 'Twenty-four', 25: 'Twenty-five',
  26: 'Twenty-six', 27: 'Twenty-seven', 28: 'Twenty-eight', 29: 'Twenty-nine', 30: 'Thirty',
};

const HINDI_NUMBER_WORDS = {
  1: 'एक', 2: 'दो', 3: 'तीन', 4: 'चार', 5: 'पाँच',
  6: 'छह', 7: 'सात', 8: 'आठ', 9: 'नौ', 10: 'दस',
  11: 'ग्यारह', 12: 'बारह', 13: 'तेरह', 14: 'चौदह', 15: 'पंद्रह',
  16: 'सोलह', 17: 'सत्रह', 18: 'अठारह', 19: 'उन्नीस', 20: 'बीस',
  21: 'इक्कीस', 22: 'बाईस', 23: 'तेईस', 24: 'चौबीस', 25: 'पच्चीस',
  26: 'छब्बीस', 27: 'सत्ताईस', 28: 'अट्ठाईस', 29: 'उनतीस', 30: 'तीस',
};

/**
 * Converts known Roman Hinglish coaching cues (including dynamic templates and
 * bare rep numbers that ElevenLabs often mispronounces) into clear spoken text.
 */
function toTtsText(text, language = 'en') {
  const trimmed = String(text ?? '').trim();
  if (!trimmed) return '';

  // Bare rep numbers ("1", "2", ...) -> clear spoken word so TTS doesn't misspell/slur
  if (/^\d+$/.test(trimmed)) {
    const n = Number(trimmed);
    if (language === 'hinglish' && HINDI_NUMBER_WORDS[n]) {
      return `${HINDI_NUMBER_WORDS[n]}।`;
    }
    if (ENGLISH_NUMBER_WORDS[n]) {
      return `${ENGLISH_NUMBER_WORDS[n]}.`;
    }
    return language === 'hinglish' ? `रेप ${n}।` : `Rep ${n}.`;
  }

  if (HINGLISH_TO_DEVANAGARI_TTS[trimmed]) {
    return HINGLISH_TO_DEVANAGARI_TTS[trimmed];
  }

  // Dynamic milestone cue: "<n> ho gaye, keep going!"
  const milestoneMatch = trimmed.match(/^(\d+)\s+ho gaye,\s*keep going!$/i);
  if (milestoneMatch) {
    return `${milestoneMatch[1]} हो गए, कीप गोइंग!`;
  }

  // Dynamic session start cue: "Chalo shuru karte hain! <exercise> set ready — chest up, back straight!"
  const startMatch = trimmed.match(
    /^Chalo shuru karte hain!\s+(.+?)\s+set ready\s+—\s+chest up,\s*back straight!$/i
  );
  if (startMatch) {
    return `चलो शुरू करते हैं! ${startMatch[1]} सेट रेडी — चेस्ट अप रखो, बैक स्ट्रेट रखो!`;
  }

  // Dynamic session saved cues
  const savedSolidMatch = trimmed.match(
    /^Badhiya set!\s*(\d+)\s+reps complete,\s*form solid tha\.$/i
  );
  if (savedSolidMatch) {
    return `बढ़िया सेट! ${savedSolidMatch[1]} रेप्स कंप्लीट, फ़ॉर्म सॉलिड था।`;
  }

  const savedModerateMatch = trimmed.match(
    /^Achha kaam!\s*(\d+)\s+reps complete\.\s*Agle set mein posture aur tight rakhna\.$/i
  );
  if (savedModerateMatch) {
    return `अच्छा काम! ${savedModerateMatch[1]} रेप्स कंप्लीट। अगले सेट में पोस्चर और टाइट रखना।`;
  }

  const savedCautionMatch = trimmed.match(
    /^Set saved\.\s*(\d+)\s+reps complete\.\s*Agli baar form aur control par dhyaan dena\.$/i
  );
  if (savedCautionMatch) {
    return `सेट सेव्ड। ${savedCautionMatch[1]} रेप्स कंप्लीट। अगली बार फ़ॉर्म और कंट्रोल पर ध्यान देना।`;
  }

  return trimmed;
}

function pauseActiveAudio() {
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch {
      // Ignore audio element teardown errors
    }
    activeAudio = null;
  }
}

function playAudioUrl(url, rate = 1.0) {
  return new Promise((resolve, reject) => {
    const audio = new Audio(url);
    audio.playbackRate = Math.min(1.4, Math.max(0.8, rate || 1.0));
    activeAudio = audio;

    audio.onended = () => {
      if (activeAudio === audio) {
        activeAudio = null;
      }
      resolve(true);
    };
    audio.onerror = (err) => {
      if (activeAudio === audio) {
        activeAudio = null;
      }
      reject(err);
    };

    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch((err) => {
        if (activeAudio === audio) {
          activeAudio = null;
        }
        reject(err);
      });
    }
  });
}

/**
 * Stops any active ElevenLabs Audio playback immediately.
 */
export function stopSpeaking() {
  activeRequestId += 1;
  pauseActiveAudio();
}

/**
 * Speaks a workout cue exclusively via the backend ElevenLabs TTS proxy
 * (`POST ${API_BASE}/api/tts`) with in-memory caching.
 */
export async function speak(text, { rate = 1.0, language = 'en' } = {}) {
  const original = String(text ?? '').trim();
  if (!original) return false;

  const ttsText = toTtsText(original, language);
  const requestId = ++activeRequestId;

  // Cancel any currently playing cue so voices never overlap
  pauseActiveAudio();

  // Instant playback from in-memory cache (saves ElevenLabs credits)
  const cachedUrl = audioCache.get(ttsText);
  if (cachedUrl) {
    try {
      await playAudioUrl(cachedUrl, rate);
      return true;
    } catch (err) {
      if (import.meta.env.DEV) {
        console.error('ElevenLabs cached audio playback failed:', err);
      }
      return false;
    }
  }

  try {
    const response = await fetch(TTS_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: ttsText }),
    });

    if (!response.ok) {
      const errBody = await response.text().catch(() => '');
      throw new Error(`TTS proxy ${response.status}: ${errBody || 'Request failed'}`);
    }

    const blob = await response.blob();
    if (!blob || blob.size === 0) {
      throw new Error('TTS proxy returned empty audio');
    }

    const audioBlob = blob.type ? blob : new Blob([blob], { type: 'audio/mpeg' });
    const objectUrl = URL.createObjectURL(audioBlob);
    audioCache.set(ttsText, objectUrl);

    // A newer cue started or stopSpeaking() was called while fetching
    if (requestId !== activeRequestId) {
      return false;
    }

    await playAudioUrl(objectUrl, rate);
    return true;
  } catch (err) {
    if (import.meta.env.DEV) {
      console.error('ElevenLabs TTS request failed:', err);
    }
    return false;
  }
}
