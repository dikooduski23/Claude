// "He Ordered Them to Cut the Rope": Doc Zap's elevator film (Dec 2026), style-short kit, built 1 vs 1 against five
// Rick's Clips references (teardown/work/compare5.md), with Doc Zap's own cast, world and captions.
import { CaptionStyle, FilmDef, Word } from '../../types';
import { at, DURATION, Film, W } from './film';
import words from './words.json';

// the references' captions (steady across all five): 1 word at 70.5 %, cap height ~4.4 %, ~0.14 s ahead of the voice
const captions: Partial<CaptionStyle> = { words: 1, y: 0.705, lead: 0.14, font: 'Poppins', weight: 700, size: 86, color: '#FFFFFF', stroke: 8, strokeColor: '#141014' };

export const otis: FilmDef = {
  id: 'Otis',
  duration: DURATION,
  fps: 60, // Doc Zap's standard: native 60 fps
  words: words as Word[],
  voice: 'otis/voice.wav',
  captions,
  // the mechanism: handwritten labels on the words they name (positions set from the stills)
  labels: [
    { a: at('spring'), b: W.pull, text: 'steel spring', x: 0.5, y: 0.2, tx: 0.5, ty: 0.36, size: 120 },
    { a: at('pull'), b: W.cutR, text: 'rope pulls up', x: 0.7, y: 0.18, tx: 0.52, ty: 0.32, size: 110 },
    { a: at('flat'), b: W.cutR, text: 'held flat', x: 0.3, y: 0.62, tx: 0.42, ty: 0.5, size: 110, rot: 4 },
    { a: W.openWord, b: W.jam, text: 'snaps open!', x: 0.5, y: 0.66, tx: 0.5, ty: 0.52, size: 120 },
    { a: W.teeth, b: W.modern - 0.32, text: 'iron tooth', x: 0.33, y: 0.2, tx: 0.38, ty: 0.42, size: 116 },
    { a: W.notched, b: W.modern - 0.32, text: 'notched rail', x: 0.6, y: 0.86, tx: 0.84, ty: 0.62, size: 110 },
    { a: W.grab, b: W.loop, text: 'safety brake', x: 0.45, y: 0.22, tx: 0.72, ty: 0.6, size: 116 },
  ],
  create: (canvas, o) => Film.create(canvas, o, 'day'),
};
