/*
 * Monkey.jsx - animated SVG monkey mascot. The look and animation are controlled by the `mood` prop:
 *   idle     - gentle bobbing, blinking, swinging tail
 *   wave     - waves hello (menu screen)
 *   thinking - head tilt, "o" mouth (while a puzzle is on screen)
 *   happy    - jumps with arms up and holds a banana (correct answer)
 *   sad      - droops and shakes with a frown (wrong answer / time up)
 *   shy      - covers its eyes (login page while the password field is focused)
 * Pure SVG + CSS animations (see styles.css, section "Monkey"); no images or libraries.
 * Radial gradients give the fur and skin volume (light from the top-left), the eyes have
 * a brown iris with a catch-light, and a soft contact shadow grounds the monkey.
 * AI-assisted: generated with Claude (Anthropic), reviewed by the student.
 */
import { useId } from 'react';
import Banana from './Banana.jsx';

const MOUTHS = {
  idle: <path d="M88 105 Q100 113 112 105" className="m-line" />,
  wave: <path d="M86 104 Q100 117 114 104" className="m-line" />,
  shy: <path d="M90 107 Q100 112 110 107" className="m-line" />,
  thinking: <ellipse cx="100" cy="109" rx="4" ry="5" className="m-fill" />,
  happy: <path d="M84 102 Q100 126 116 102 Z" className="m-fill" />,
  sad: <path d="M88 114 Q100 103 112 114" className="m-line" />,
};

export default function Monkey({ mood = 'idle', size = 180 }) {
  const id = useId().replace(/:/g, '');
  const fur = `url(#${id}-fur)`;
  const furDark = `url(#${id}-furDark)`;
  const skin = `url(#${id}-skin)`;
  const iris = `url(#${id}-iris)`;

  return (
    <div className={`monkey monkey--${mood}`} style={{ width: size, height: size }} aria-hidden="true">
      <svg viewBox="0 0 200 210" width="100%" height="100%">
        <defs>
          <radialGradient id={`${id}-fur`} cx=".38" cy=".3" r=".8">
            <stop offset="0" stopColor="#b07a45" />
            <stop offset=".55" stopColor="#7d4b22" />
            <stop offset="1" stopColor="#4a2a10" />
          </radialGradient>
          <radialGradient id={`${id}-furDark`} cx=".4" cy=".35" r=".75">
            <stop offset="0" stopColor="#8a5a2e" />
            <stop offset="1" stopColor="#3f230c" />
          </radialGradient>
          <radialGradient id={`${id}-skin`} cx=".4" cy=".3" r=".85">
            <stop offset="0" stopColor="#fbe2c2" />
            <stop offset=".6" stopColor="#e9b88a" />
            <stop offset="1" stopColor="#c58b5c" />
          </radialGradient>
          <radialGradient id={`${id}-iris`} cx=".45" cy=".4" r=".6">
            <stop offset="0" stopColor="#7a4a1e" />
            <stop offset=".7" stopColor="#3a1f0a" />
            <stop offset="1" stopColor="#120804" />
          </radialGradient>
        </defs>

        {/* contact shadow */}
        <ellipse className="m-shadow" cx="100" cy="200" rx="58" ry="7" fill="#000" opacity=".22" />

        {/* tail */}
        <path className="m-tail" stroke={furDark} d="M140 170 C185 175 192 120 166 114 C150 111 150 131 163 128" />

        {/* body */}
        <ellipse cx="100" cy="150" rx="44" ry="40" fill={fur} />
        <ellipse cx="100" cy="158" rx="28" ry="26" fill={skin} />
        <ellipse cx="80" cy="190" rx="14" ry="8" fill={skin} />
        <ellipse cx="120" cy="190" rx="14" ry="8" fill={skin} />
        <path d="M74 188 v4 M80 187 v5 M86 188 v4 M114 188 v4 M120 187 v5 M126 188 v4" className="m-crease" />

        {/* head */}
        <g className="m-head">
          <circle cx="52" cy="80" r="22" fill={furDark} />
          <circle cx="53" cy="81" r="12" fill={skin} />
          <path d="M49 76 q6 4 2 11" className="m-crease" />
          <circle cx="148" cy="80" r="22" fill={furDark} />
          <circle cx="147" cy="81" r="12" fill={skin} />
          <path d="M151 76 q-6 4 -2 11" className="m-crease" />

          <circle cx="100" cy="78" r="48" fill={fur} />
          {/* fur tuft */}
          <path d="M88 33 q8 -12 10 2 q6 -14 12 0 q8 -8 6 6" fill={fur} stroke="#4a2a10" strokeWidth="1" />
          {/* fur texture */}
          <path className="m-strands"
                d="M64 54 q4 -3 8 -2 M132 54 q-4 -3 -8 -2 M58 70 q3 -3 7 -3 M142 70 q-3 -3 -7 -3 M70 44 q4 -2 7 0 M130 44 q-4 -2 -7 0" />

          {/* face mask (heart shape) */}
          <path d="M100 66 C92 52 62 52 63 76 C63 88 70 96 76 100 C70 112 82 126 100 126 C118 126 130 112 124 100
                   C130 96 137 88 137 76 C138 52 108 52 100 66 Z" fill={skin} />
          <ellipse cx="100" cy="104" rx="26" ry="18" fill={skin} opacity=".9" />

          {mood === 'happy' && (
            <>
              <circle cx="72" cy="98" r="7" className="m-blush" />
              <circle cx="128" cy="98" r="7" className="m-blush" />
            </>
          )}
          {/* brow ridge always visible; expressive brows for sad / thinking */}
          {mood === 'sad' || mood === 'thinking' ? (
            <g className="m-brows">
              <path d={mood === 'sad' ? 'M74 61 L92 67' : 'M74 63 L92 61'} />
              <path d={mood === 'sad' ? 'M126 61 L108 67' : 'M108 59 L126 65'} />
            </g>
          ) : (
            <path d="M74 66 Q85 60 95 66 M105 66 Q115 60 126 66" className="m-crease" />
          )}

          <g className="m-eyes">
            <ellipse cx="85" cy="78" rx="8" ry="7.5" fill="#f4ead8" />
            <ellipse cx="115" cy="78" rx="8" ry="7.5" fill="#f4ead8" />
            <circle cx="86" cy="78.5" r="6" fill={iris} />
            <circle cx="114" cy="78.5" r="6" fill={iris} />
            <circle cx="86" cy="78.5" r="2.6" fill="#050200" />
            <circle cx="114" cy="78.5" r="2.6" fill="#050200" />
            <circle cx="88.2" cy="76" r="1.8" fill="#fff" />
            <circle cx="116.2" cy="76" r="1.8" fill="#fff" />
            <path d="M77 74 Q85 68 93 74 M107 74 Q115 68 123 74" className="m-lid" />
          </g>
          {/* nose */}
          <path d="M93 92 Q100 88 107 92 Q104 98 100 98 Q96 98 93 92 Z" fill="#c28a5c" opacity=".55" />
          <ellipse cx="96" cy="94" rx="2.2" ry="1.6" className="m-eye" />
          <ellipse cx="104" cy="94" rx="2.2" ry="1.6" className="m-eye" />
          {MOUTHS[mood] ?? MOUTHS.idle}
          {mood === 'sad' && <ellipse cx="78" cy="92" rx="3" ry="5" className="m-tear" />}
        </g>

        {/* arms are drawn last so they can cover the eyes */}
        <g className="m-arm m-arm--left">
          <path d="M68 130 L52 172" className="m-limb" stroke={fur} />
          <circle cx="52" cy="172" r="11" fill={skin} />
          <path d="M45 176 q7 4 14 0" className="m-crease" />
        </g>
        <g className="m-arm m-arm--right">
          <path d="M132 130 L148 172" className="m-limb" stroke={fur} />
          <circle cx="148" cy="172" r="11" fill={skin} />
          <path d="M141 176 q7 4 14 0" className="m-crease" />
          <g className="m-banana" transform="translate(132 172)">
            <Banana size={30} />
          </g>
        </g>
      </svg>
    </div>
  );
}
