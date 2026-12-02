// Doc Zap handwritten labels (Caveat), drawn over the 3D frame for the mechanism cutaway: the text writes itself on
// letter by letter, then a hand-drawn arrow strokes from the text to the thing it names. Times are seconds; x, y and the
// arrow tip are fractions of the frame. Off-white with a dark ink outline so it reads on any set.
import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';

export interface Label { a: number; b: number; text: string; x: number; y: number; tx: number; ty: number; size?: number; rot?: number }

const clamp = (v: number) => Math.max(0, Math.min(1, v));

export const Labels: React.FC<{ labels: Label[] }> = ({ labels }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  return (
    <svg width={width} height={height} style={{ position: 'absolute', inset: 0 }}>
      {labels.filter((l) => t >= l.a && t < l.b).map((l, i) => {
        const size = (l.size ?? 92) * (width / 1080);
        const write = clamp((t - l.a) / 0.45);
        const draw = clamp((t - l.a - 0.3) / 0.35);
        const out = clamp((l.b - t) / 0.12);
        const shown = l.text.slice(0, Math.ceil(l.text.length * write));
        const x0 = l.x * width, y0 = l.y * height + size * 0.25, x1 = l.tx * width, y1 = l.ty * height;
        // a slightly bowed line, like a pen stroke
        const mx = (x0 + x1) / 2 + (y1 - y0) * 0.18, my = (y0 + y1) / 2 - (x1 - x0) * 0.18;
        const path = `M${x0},${y0} Q${mx},${my} ${x1},${y1}`;
        const len = Math.hypot(x1 - x0, y1 - y0) * 1.15;
        const ang = Math.atan2(y1 - my, x1 - mx);
        const hd = size * 0.32;
        const head = `M${x1 - hd * Math.cos(ang - 0.5)},${y1 - hd * Math.sin(ang - 0.5)} L${x1},${y1} L${x1 - hd * Math.cos(ang + 0.5)},${y1 - hd * Math.sin(ang + 0.5)}`;
        const ink = { fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
        return (
          <g key={i} opacity={out}>
            {[['#141014', size * 0.16], ['#FFF8EC', size * 0.07]].map(([c, w], k) => (
              <g key={k}>
                <path d={path} {...ink} stroke={c as string} strokeWidth={w as number} strokeDasharray={len} strokeDashoffset={len * (1 - draw)} />
                {draw >= 1 ? <path d={head} {...ink} stroke={c as string} strokeWidth={w as number} /> : null}
              </g>
            ))}
            <text x={l.x * width} y={l.y * height} textAnchor="middle" transform={`rotate(${l.rot ?? -4} ${l.x * width} ${l.y * height})`}
              fontFamily="Caveat" fontWeight={700} fontSize={size} fill="#FFF8EC" stroke="#141014" strokeWidth={size * 0.12}
              paintOrder="stroke" strokeLinejoin="round">{shown}</text>
          </g>
        );
      })}
    </svg>
  );
};
