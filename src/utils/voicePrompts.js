/**
 * Bilingual coaching voice phrases for Web Speech API (English & Hinglish).
 */

export function getSessionStartCue(exerciseLabel, language = 'en') {
  if (language === 'hinglish') {
    return `Chalo shuru karte hain! ${exerciseLabel} set ready — chest up, back straight!`;
  }
  return `Ready! ${exerciseLabel} set starting. Keep your chest up and core tight.`;
}

export function getPostureCue(alertType, exerciseId, language = 'en') {
  if (language === 'hinglish') {
    if (alertType === 'knee_valgus') {
      return 'Knees bahar push karo, andar mat jaane do.';
    }
    if (exerciseId === 'pushup') {
      return 'Hips straight rakho, body ek line mein.';
    }
    if (exerciseId === 'bicepCurl') {
      return 'Body mat hilao, elbows tight rakho.';
    }
    return 'Back straight rakho, aage mat jhuko.';
  }

  if (alertType === 'knee_valgus') {
    return 'Push your knees out in line with your toes.';
  }
  if (exerciseId === 'pushup') {
    return 'Keep your hips aligned with your shoulders.';
  }
  if (exerciseId === 'bicepCurl') {
    return 'Keep your torso still and elbows pinned.';
  }
  return 'Keep your back neutral and chest lifted.';
}

export function getFatigueCue(language = 'en') {
  if (language === 'hinglish') {
    return 'Speed slow ho rahi hai — do controlled reps aur, phir rest lo.';
  }
  return 'Speed is dropping — finish strong with controlled reps and rest.';
}

export function getMilestoneCue(repNumber, language = 'en') {
  if (language === 'hinglish') {
    if (repNumber === 5) return 'Paanch ho gaye, aise hi lagao!';
    if (repNumber === 10) return 'Das complete! Bahut badhiya!';
    if (repNumber === 15) return 'Pandrah reps! Zabardast energy!';
    if (repNumber === 20) return 'Bees reps! Solid stamina!';
    return `${repNumber} ho gaye, keep going!`;
  }

  if (repNumber === 5) return 'Five down, keep going!';
  if (repNumber === 10) return 'Ten reps complete, great pace!';
  if (repNumber === 15) return 'Fifteen reps, stay strong!';
  if (repNumber === 20) return 'Twenty reps, incredible effort!';
  return `${repNumber} reps down, keep it up!`;
}

export function getSessionSavedCue({ totalReps, riskScore, language = 'en' }) {
  const safeForm = typeof riskScore === 'number' && riskScore < 35;
  const moderateForm = typeof riskScore === 'number' && riskScore < 65;

  if (language === 'hinglish') {
    if (safeForm) {
      return `Badhiya set! ${totalReps} reps complete, form solid tha.`;
    }
    if (moderateForm) {
      return `Achha kaam! ${totalReps} reps complete. Agle set mein posture aur tight rakhna.`;
    }
    return `Set saved. ${totalReps} reps complete. Agli baar form aur control par dhyaan dena.`;
  }

  if (safeForm) {
    return `Nice work! ${totalReps} reps completed, form looked solid.`;
  }
  if (moderateForm) {
    return `Good set! ${totalReps} reps completed. Focus a bit more on posture next set.`;
  }
  return `Session saved. ${totalReps} reps completed. Slow down and prioritize form next set.`;
}

export function getVoiceTestCue(language = 'en') {
  if (language === 'hinglish') {
    return 'Kinetic AI Coach ready hai. Chalo workout shuru karte hain!';
  }
  return 'Kinetic AI Coach voice feedback is ready.';
}
