/**
 * Exercise configuration and backend compatibility metadata.
 *
 * Confirmed backend API contract enum values:
 *   "squat", "pushup", "deadlift", "bicepCurl"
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
      'Tracks hip hinge angle, torso inclination (back tilt), tempo, and estimated concentric velocity.',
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
    id: 'bicepCurl',
    label: 'Bicep Curl',
    backendValue: 'bicepCurl',
    backendSupported: true,
    category: 'Upper Body',
    primaryJoint: 'Elbow & Shoulder',
    description:
      'Tracks elbow flexion depth, torso sway (back tilt), eccentric/concentric tempo, and repetition velocity.',
    cameraAngleHint: 'Stand 1.5–2.5 meters away facing slightly sideways so your shoulder, elbow, wrist, and hip stay clearly visible.',
    thresholds: {
      downAngle: 65,
      upAngle: 155,
      idealMinAngle: 45,
      backTiltWarnDeg: 18,
      backTiltDangerDeg: 28,
    },
    formCues: [
      'Keep your elbows pinned close to your sides throughout each curl.',
      'Avoid swinging your torso backward to lift the weight.',
      'Lower slowly to full arm extension between repetitions.',
    ],
  },
];

export function getExerciseById(id) {
  return EXERCISES.find((ex) => ex.id === id) || EXERCISES[0];
}
