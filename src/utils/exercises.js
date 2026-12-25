/**
 * Exercise configuration and backend compatibility metadata.
 *
 * IMPORTANT MISMATCH NOTICE:
 * The initial frontend specification requested Squats, Push-ups, and Lunges.
 * The supplied backend API contract allows: "squat", "pushup", "deadlift".
 * Lunges are kept visible in a disabled/confirmation-pending state so the frontend
 * never silently submits an unsupported exercise enum to POST /sessions.
 */

export const EXERCISES = [
  {
    id: 'squat',
    label: 'Squat',
    backendValue: 'squat',
    backendSupported: true,
    category: 'Lower Body',
    primaryJoint: 'Knee & Hip',
    description:
      'Tracks knee flexion angle, torso lean (back tilt), knee alignment proxy, eccentric/concentric tempo, and repetition velocity.',
    cameraAngleHint: 'Position your camera 2–3 meters away at hip height, angled 30–45° from your side.',
    thresholds: {
      downAngle: 108,
      upAngle: 158,
      idealMinAngle: 95,
      backTiltWarnDeg: 28,
      backTiltDangerDeg: 38,
    },
    formCues: [
      'Keep your chest lifted and spine neutral through the descent.',
      'Track knees outward in line with toes.',
      'Drive evenly through the mid-foot during the ascent.',
    ],
  },
  {
    id: 'pushup',
    label: 'Push-up',
    backendValue: 'pushup',
    backendSupported: true,
    category: 'Upper Body',
    primaryJoint: 'Elbow & Shoulder',
    description:
      'Tracks elbow flexion depth, torso-to-hip alignment tilt, eccentric/concentric phases, and repetition velocity.',
    cameraAngleHint: 'Place your camera low to the floor on your side so shoulders, elbows, hips, and ankles stay visible.',
    thresholds: {
      downAngle: 100,
      upAngle: 155,
      idealMinAngle: 92,
      backTiltWarnDeg: 20,
      backTiltDangerDeg: 30,
    },
    formCues: [
      'Maintain a straight line from shoulders through hips to ankles.',
      'Lower with control until elbows approach roughly 90°.',
      'Avoid flaring elbows aggressively outward.',
    ],
  },
  {
    id: 'deadlift',
    label: 'Deadlift',
    backendValue: 'deadlift',
    backendSupported: true,
    category: 'Posterior Chain',
    primaryJoint: 'Hip & Knee',
    description:
      'Supported by the backend contract. Tracks hip hinge angle, torso inclination (back tilt), tempo, and estimated concentric velocity.',
    cameraAngleHint: 'Film from a clean side profile so shoulder, hip, knee, and ankle landmarks remain unobstructed.',
    thresholds: {
      downAngle: 120,
      upAngle: 162,
      idealMinAngle: 105,
      backTiltWarnDeg: 48,
      backTiltDangerDeg: 62,
    },
    formCues: [
      'Hinge at the hips while keeping your spine neutral.',
      'Keep movement close to your center of gravity.',
      'Lock out hips smoothly without hyperextending your lower back.',
    ],
  },
  {
    id: 'lunge',
    label: 'Lunge',
    backendValue: null,
    backendSupported: false,
    category: 'Lower Body (Unconfirmed)',
    primaryJoint: 'Knee & Hip',
    description:
      'Included in initial UI scope, but NOT yet listed in the backend enum (squat, pushup, deadlift). Confirm with the backend developer before enabling session submission.',
    cameraAngleHint: 'Awaiting backend enum confirmation before live save support is activated.',
    thresholds: null,
    formCues: [
      'Exercise tracking and session saving remain gated until backend enum confirmation.',
    ],
  },
];

export function getExerciseById(id) {
  return EXERCISES.find((ex) => ex.id === id) || EXERCISES[0];
}
