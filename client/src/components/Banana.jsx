/*
 * Banana.jsx - a shaded SVG banana (replaces the flat 🍌 emoji in decorations).
 * Gradients give it a ripe, curved look: green-ish stem, golden body, brown tip,
 * a soft highlight along the inner curve and a ridge line for the peel.
 * AI-assisted: generated with Claude (Anthropic), reviewed by the student.
 */
import { useId } from 'react';

export default function Banana({ size = 32, className = '', style }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg
      className={`banana-svg ${className}`}
      style={style}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${id}-peel`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#c9d64a" />
          <stop offset=".18" stopColor="#ffe14d" />
          <stop offset=".55" stopColor="#ffd02a" />
          <stop offset="1" stopColor="#e9a90f" />
        </linearGradient>
        <linearGradient id={`${id}-shade`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#a8650a" stopOpacity=".55" />
          <stop offset=".5" stopColor="#a8650a" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* body */}
      <path
        d="M11 13 C7 33 21 55 47 55 C53 55 57 53 60 50 C51 49 31 45 21 30 C17 24 15 18 15 12 Z"
        fill={`url(#${id}-peel)`}
        stroke="#9a6409"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {/* underside shading */}
      <path d="M11 13 C7 33 21 55 47 55 C53 55 57 53 60 50 C46 54 20 48 11 13 Z" fill={`url(#${id}-shade)`} />
      {/* peel ridge */}
      <path d="M13 16 C13 34 26 49 52 52" fill="none" stroke="#b8790c" strokeWidth="1" strokeOpacity=".55" />
      {/* highlight */}
      <path d="M16 15 C17 25 24 37 38 44" fill="none" stroke="#fffbe0" strokeWidth="2.2" strokeLinecap="round" strokeOpacity=".75" />
      {/* stem + tip */}
      <path d="M11 13 L10 6 C10 4 15 4 15 6 L15 12 Z" fill="#6f7a1d" stroke="#4d5512" strokeWidth="1" />
      <ellipse cx="59" cy="50.5" rx="2.4" ry="1.8" fill="#4a2b0b" />
    </svg>
  );
}
