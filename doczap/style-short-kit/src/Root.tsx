import React from 'react';
import { Composition } from 'remotion';
import { FilmPlayer, FilmProps } from './Film';
import { FILMS } from './films';

// One 9x16 composition per film, 30 fps (or the film's own fps: Doc Zap delivers 60), as long as its narration.
export const RemotionRoot: React.FC = () => (
  <>
    {FILMS.map((f) => (
      <Composition
        key={f.id}
        id={f.id}
        component={FilmPlayer}
        durationInFrames={Math.round(f.duration * (f.fps ?? 30))}
        fps={f.fps ?? 30}
        width={1080}
        height={1920}
        defaultProps={{ film: f.id, quality: 0, scale: 1, captions: true, audio: false } as FilmProps}
      />
    ))}
  </>
);
