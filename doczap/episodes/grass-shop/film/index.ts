// "The Grass Shop by the Bank": Doc Zap's Fortaleza heist film (Dec 2026), style-short kit,
// built with the Rick's round-3 rules (STYLE.md), Doc Zap's own cast, world and captions.
import { CaptionStyle, FilmDef, Word } from '../../types';
import { DURATION, Film, W } from './film';
import words from './words.json';

const captions: Partial<CaptionStyle> = { words: 1, y: 0.705, lead: 0.14, font: 'Poppins', weight: 700, size: 86, color: '#FFFFFF', stroke: 8, strokeColor: '#141014' };

export const grass: FilmDef = {
  id: 'Grass',
  duration: DURATION,
  fps: 30, // rendered at 30 (CPU time, Dec 4); delivered in a 60 fps file
  words: words as Word[],
  voice: 'grass/voice.wav',
  captions,
  labels: [
    { a: W.sign + 0.2, b: W.every - 0.1, text: 'fake grass', x: 0.3, y: 0.22, tx: 0.48, ty: 0.42, size: 112 },
    { a: W.because + 0.5, b: W.their - 0.05, text: '4 metres down', x: 0.3, y: 0.2, tx: 0.5, ty: 0.55, size: 104 },
    { a: W.their + 0.4, b: W.three - 0.1, text: 'to the vault: 78 m', x: 0.5, y: 0.2, tx: 0.6, ty: 0.5, size: 100 },
    { a: W.meter, b: W.and - 0.1, text: '1.1 m steel + concrete', x: 0.45, y: 0.2, tx: 0.5, ty: 0.42, size: 96 },
    { a: W.gone - 0.3, b: W.yousee - 0.1, text: '3.5 tonnes of cash', x: 0.5, y: 0.2, tx: 0.5, ty: 0.55, size: 100 },
    { a: W.dirt - 0.6, b: W.so - 0.1, text: 'dirt = business', x: 0.4, y: 0.2, tx: 0.55, ty: 0.45, size: 108 },
  ],
  create: (canvas, o) => Film.create(canvas, o, 'day'),
};
