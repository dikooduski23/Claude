// "Why Prisoners Did Gymnastics in Front of the Guards": Doc Zap's Wooden Horse film (Dec 2026), style-short kit,
// built with the Rick's round-3 rules (STYLE.md), Doc Zap's own cast, world and captions.
import { CaptionStyle, FilmDef, Word } from '../../types';
import { DURATION, Film, W } from './film';
import words from './words.json';

const captions: Partial<CaptionStyle> = { words: 1, y: 0.705, lead: 0.14, font: 'Poppins', weight: 700, size: 86, color: '#FFFFFF', stroke: 8, strokeColor: '#141014' };

export const horse: FilmDef = {
  id: 'Horse',
  duration: DURATION,
  fps: 30, // rendered at 30 (CPU time, Dec 4); delivered in a 60 fps file
  words: words as Word[],
  voice: 'horse/voice.wav',
  captions,
  labels: [
    { a: W.buried + 0.5, b: W.same - 0.1, text: 'microphone', x: 0.3, y: 0.2, tx: 0.45, ty: 0.42, size: 116 },
    { a: W.inside + 0.6, b: W.landing - 0.1, text: 'the tunnel', x: 0.62, y: 0.8, tx: 0.55, ty: 0.62, size: 112 },
    { a: W.yellow, b: W.over - 0.2, text: 'yellow sand', x: 0.35, y: 0.24, tx: 0.48, ty: 0.48, size: 112 },
    { a: W.bags - 0.4, b: W.months - 0.1, text: 'bags of sand', x: 0.3, y: 0.2, tx: 0.13, ty: 0.5, size: 108 },
    { a: W.nobody, b: W.loop - 0.1, text: 'nobody looks here', x: 0.5, y: 0.84, tx: 0.52, ty: 0.56, size: 104 },
  ],
  create: (canvas, o) => Film.create(canvas, o, 'day'),
};
