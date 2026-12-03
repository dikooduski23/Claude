// "He Fired Into His Own Propeller": Doc Zap's propeller film (Dec 2026), style-short kit, built 1 vs 1 against five
// Rick's Clips references, with Doc Zap's own cast, world and captions.
import { CaptionStyle, FilmDef, Word } from '../../types';
import { at, DURATION, Film, W } from './film';
import words from './words.json';

const captions: Partial<CaptionStyle> = { words: 1, y: 0.705, lead: 0.14, font: 'Poppins', weight: 700, size: 86, color: '#FFFFFF', stroke: 8, strokeColor: '#141014' };

export const prop: FilmDef = {
  id: 'Prop',
  duration: DURATION,
  fps: 60,
  words: words as Word[],
  voice: 'prop/voice.wav',
  captions,
  labels: [
    { a: at('steel'), b: W.laugh - 0.1, text: 'steel wedge', x: 0.42, y: 0.2, tx: 0.6, ty: 0.42, size: 120 },
    { a: W.bounceWord - 0.2, b: W.enemy - 0.1, text: 'bounces off!', x: 0.4, y: 0.2, tx: 0.46, ty: 0.4, size: 116 },
    { a: W.cam, b: W.months - 0.1, text: 'cam', x: 0.16, y: 0.8, tx: 0.24, ty: 0.68, size: 120 },
    { a: W.trigger, b: W.months - 0.1, text: 'trigger blocked', x: 0.3, y: 0.14, tx: 0.21, ty: 0.38, size: 108 },
    { a: W.blade, b: W.months - 0.1, text: 'blade in front', x: 0.62, y: 0.86, tx: 0.78, ty: 0.68, size: 108, rot: -4 },
  ],
  create: (canvas, o) => Film.create(canvas, o, 'day'),
};
