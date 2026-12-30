import { muscleTarget } from '../data/muscles';
export type AnatomyView = 'front' | 'side' | 'back';
export type AnatomyCamera = { angle: number; center: number; span: number; view: AnatomyView };
export function anatomyCamera(id: string, focus = true): AnatomyCamera {
  const target = muscleTarget(id);
  const sideAngles: Record<string, number> = {
    'anterior-deltoid': 55,
    'lateral-deltoid': 90,
    'posterior-deltoid': 135,
    brachialis: 45,
    brachioradialis: 35,
    'external-oblique': 55,
    'serratus-anterior': 65,
    'gluteus-medius': 115,
    'fibularis-longus': 80,
    infraspinatus: 155,
    'teres-major': 150,
  };
  const angle = sideAngles[id] ?? (target?.side === 'back' ? 180 : 0);
  const legs = [
    'Quads',
    'Hamstrings',
    'Calves',
    'Adductors',
    'Glutes',
    'Shins',
    'Hip flexors',
  ].includes(target?.group || '');
  return {
    angle,
    center: focus ? (legs ? 0.63 : 1.15) : 0.86,
    span: focus ? 1.3 : 1.83,
    view: angle >= 130 ? 'back' : angle >= 45 ? 'side' : 'front',
  };
}
export function standardCamera(view: AnatomyView): AnatomyCamera {
  return {
    angle: view === 'front' ? 0 : view === 'side' ? 90 : 180,
    center: 0.86,
    span: 1.83,
    view,
  };
}
export function shortestAngle(from: number, to: number) {
  return from + ((to - from + 540) % 360) - 180;
}
