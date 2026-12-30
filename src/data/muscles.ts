import type { Exercise } from './types';

export type BodySide = 'front' | 'back';
export type MuscleTarget = {
  id: string;
  // Canonical anatomy stays separate from the gym-facing display name.
  name: string;
  gymName: string;
  group: string;
  side: BodySide;
  location: string;
};
// Stable IDs are shared by the 3D mesh, exercise library, custom exercises, and backups.
// This is a training map of surface regions, not a complete clinical anatomy atlas.
// Sources and scope: docs/DESIGN.md. BACKEND: persist these IDs with custom exercises.
export const MUSCLE_TARGETS: MuscleTarget[] = [
  {
    id: 'pec-major',
    name: 'Pectoralis major',
    gymName: 'Pecs',
    group: 'Chest',
    side: 'front',
    location: 'Chest',
  },
  {
    id: 'anterior-deltoid',
    name: 'Anterior deltoid',
    gymName: 'Front delts',
    group: 'Shoulders',
    side: 'front',
    location: 'Front shoulder',
  },
  {
    id: 'lateral-deltoid',
    name: 'Lateral deltoid',
    gymName: 'Side delts',
    group: 'Shoulders',
    side: 'front',
    location: 'Side shoulder',
  },
  {
    id: 'posterior-deltoid',
    name: 'Posterior deltoid',
    gymName: 'Rear delts',
    group: 'Shoulders',
    side: 'back',
    location: 'Rear shoulder',
  },
  {
    id: 'biceps-brachii',
    name: 'Biceps brachii',
    gymName: 'Biceps',
    group: 'Biceps',
    side: 'front',
    location: 'Front upper arm',
  },
  {
    id: 'brachialis',
    name: 'Brachialis',
    gymName: 'Brachialis',
    group: 'Biceps',
    side: 'front',
    location: 'Outer upper arm',
  },
  {
    id: 'triceps-brachii',
    name: 'Triceps brachii',
    gymName: 'Triceps',
    group: 'Triceps',
    side: 'back',
    location: 'Back upper arm',
  },
  {
    id: 'brachioradialis',
    name: 'Brachioradialis',
    gymName: 'Outer forearms',
    group: 'Forearms',
    side: 'front',
    location: 'Outer forearm',
  },
  {
    id: 'flexor-carpi-radialis',
    name: 'Flexor carpi radialis',
    gymName: 'Wrist flexors',
    group: 'Forearms',
    side: 'front',
    location: 'Inner forearm',
  },
  {
    id: 'extensor-carpi-radialis',
    name: 'Extensor carpi radialis longus',
    gymName: 'Wrist extensors',
    group: 'Forearms',
    side: 'back',
    location: 'Back forearm',
  },
  {
    id: 'rectus-abdominis',
    name: 'Rectus abdominis',
    gymName: 'Abs',
    group: 'Core',
    side: 'front',
    location: 'Abs',
  },
  {
    id: 'external-oblique',
    name: 'External oblique',
    gymName: 'Obliques',
    group: 'Core',
    side: 'front',
    location: 'Side of waist',
  },
  {
    id: 'serratus-anterior',
    name: 'Serratus anterior',
    gymName: 'Serratus',
    group: 'Chest',
    side: 'front',
    location: 'Side of ribs',
  },
  {
    id: 'trapezius',
    name: 'Trapezius',
    gymName: 'Traps',
    group: 'Back',
    side: 'back',
    location: 'Upper and middle back',
  },
  {
    id: 'infraspinatus',
    name: 'Infraspinatus',
    gymName: 'Rotator cuff',
    group: 'Shoulders',
    side: 'back',
    location: 'Back of shoulder blade',
  },
  {
    id: 'teres-major',
    name: 'Teres major',
    gymName: 'Teres major',
    group: 'Back',
    side: 'back',
    location: 'Below shoulder blade',
  },
  {
    id: 'latissimus-dorsi',
    name: 'Latissimus dorsi',
    gymName: 'Lats',
    group: 'Back',
    side: 'back',
    location: 'Lats',
  },
  {
    id: 'erector-spinae',
    name: 'Erector spinae',
    gymName: 'Spinal erectors',
    group: 'Back',
    side: 'back',
    location: 'Along the spine',
  },
  {
    id: 'gluteus-maximus',
    name: 'Gluteus maximus',
    gymName: 'Glutes',
    group: 'Glutes',
    side: 'back',
    location: 'Back of hips',
  },
  {
    id: 'gluteus-medius',
    name: 'Gluteus medius',
    gymName: 'Side glutes',
    group: 'Glutes',
    side: 'back',
    location: 'Side of hips',
  },
  {
    id: 'rectus-femoris',
    name: 'Rectus femoris',
    gymName: 'Front quads',
    group: 'Quads',
    side: 'front',
    location: 'Front thigh',
  },
  {
    id: 'vastus-lateralis',
    name: 'Vastus lateralis',
    gymName: 'Outer quads',
    group: 'Quads',
    side: 'front',
    location: 'Outer thigh',
  },
  {
    id: 'vastus-medialis',
    name: 'Vastus medialis',
    gymName: 'Inner quads',
    group: 'Quads',
    side: 'front',
    location: 'Inner thigh above knee',
  },
  {
    id: 'sartorius',
    name: 'Sartorius',
    gymName: 'Sartorius',
    group: 'Hip flexors',
    side: 'front',
    location: 'Diagonal front thigh',
  },
  {
    id: 'adductor-longus',
    name: 'Adductor longus',
    gymName: 'Adductors',
    group: 'Adductors',
    side: 'front',
    location: 'Upper inner thigh',
  },
  {
    id: 'gracilis',
    name: 'Gracilis',
    gymName: 'Gracilis',
    group: 'Adductors',
    side: 'front',
    location: 'Inner thigh',
  },
  {
    id: 'biceps-femoris',
    name: 'Biceps femoris',
    gymName: 'Outer hamstrings',
    group: 'Hamstrings',
    side: 'back',
    location: 'Outer back thigh',
  },
  {
    id: 'semitendinosus',
    name: 'Semitendinosus',
    gymName: 'Inner hamstrings',
    group: 'Hamstrings',
    side: 'back',
    location: 'Inner back thigh',
  },
  {
    id: 'gastrocnemius',
    name: 'Gastrocnemius',
    gymName: 'Upper calves',
    group: 'Calves',
    side: 'back',
    location: 'Upper calf',
  },
  {
    id: 'soleus',
    name: 'Soleus',
    gymName: 'Deep calves',
    group: 'Calves',
    side: 'back',
    location: 'Lower calf',
  },
  {
    id: 'tibialis-anterior',
    name: 'Tibialis anterior',
    gymName: 'Shins',
    group: 'Shins',
    side: 'front',
    location: 'Front of shin',
  },
  {
    id: 'fibularis-longus',
    name: 'Fibularis longus',
    gymName: 'Outer lower legs',
    group: 'Shins',
    side: 'front',
    location: 'Outer lower leg',
  },
];

export const muscleTarget = (id?: string) => MUSCLE_TARGETS.find((m) => m.id === id);
// Keep the precise target in brackets; avoid repeating names with no common shorthand.
export const muscleLabel = (id?: string) => {
  const target = muscleTarget(id);
  if (!target) return '';
  return target.gymName === target.name ? target.name : `${target.gymName} (${target.name})`;
};
export const muscleNames = (exercise: Exercise) =>
  [exercise.primaryMuscleId, ...(exercise.secondaryMuscleIds || [])]
    .map(muscleLabel)
    .filter(Boolean)
    .join(' · ');
export const targetsMuscle = (exercise: Exercise, id: string) =>
  exercise.primaryMuscleId === id || !!exercise.secondaryMuscleIds?.includes(id);
