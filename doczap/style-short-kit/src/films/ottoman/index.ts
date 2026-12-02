// "The Sultan Who Made His Ships Climb a Hill": Doc Zap's style-short film (Dec 2026), in the measured style of three
// reference Shorts (teardown/), with Doc Zap's own cast, world and captions.
import { CaptionStyle, FilmDef, Word } from '../../types';
import { at, DURATION, Film, W } from './film';
import words from './words.json';

// the reference's captions (teardown/work/compare.md): 1 word, held about 0.25 s, centred at 70.5%, cap height about 62 px,
// about 0.15 s ahead of the voice, white with a dark outline. Font: Doc Zap's Poppins Bold (the yours pile).
const captions: Partial<CaptionStyle> = { words: 1, y: 0.705, lead: 0.15, font: 'Poppins', weight: 700, size: 86, color: '#FFFFFF', stroke: 8, strokeColor: '#141014' };

export const ottoman: FilmDef = {
  id: 'Ottoman',
  duration: DURATION,
  words: words as Word[],
  voice: 'ottoman/voice.wav',
  captions,
  // the mechanism (the "You see" shot, a side view travelling with the hull): handwritten labels on the word they name
  labels: [
    { a: at('grease'), b: at('A', 1), text: 'grease!', x: 0.62, y: 0.2, tx: 0.55, ty: 0.6, size: 140 },
    { a: at('hull'), b: at('glides'), text: 'hull', x: 0.64, y: 0.37, tx: 0.47, ty: 0.47, size: 130, rot: 5 },
    { a: at('glides'), b: W.april, text: 'slippery logs', x: 0.66, y: 0.29, tx: 0.86, ty: 0.46, size: 118 },
  ],
  create: (canvas, o) => Film.create(canvas, o, 'day'),
};
