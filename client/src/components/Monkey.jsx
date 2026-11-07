/*
 * Monkey.jsx - animated SVG monkey mascot. The look and animation are controlled by the `mood` prop:
 *   idle     - gentle bobbing, blinking, swinging tail
 *   wave     - waves hello (menu screen)
 *   thinking - head tilt, "o" mouth (while a puzzle is on screen)
 *   happy    - jumps with arms up and holds a banana (correct answer)
 *   sad      - droops and shakes with a frown (wrong answer / time up)
 *   shy      - covers its eyes (login page while the password field is focused)
 * Pure SVG + CSS animations (see styles.css, section "Monkey"); no images or libraries.
 * AI-assisted: generated with Claude (Anthropic), reviewed by the student.
 */
const MOUTHS = {
  idle: <path d="M88 104 Q100 114 112 104" className="m-line" />,
  wave: <path d="M86 103 Q100 118 114 103" className="m-line" />,
  shy: <path d="M90 106 Q100 112 110 106" className="m-line" />,
  thinking: <ellipse cx="100" cy="108" rx="4" ry="5" className="m-fill" />,
  happy: <path d="M84 101 Q100 126 116 101 Z" className="m-fill" />,
  sad: <path d="M88 113 Q100 102 112 113" className="m-line" />,
};

export default function Monkey({ mood = 'idle', size = 180 }) {
  return (
    <div className={`monkey monkey--${mood}`} style={{ width: size, height: size }} aria-hidden="true">
      <svg viewBox="0 0 200 200" width="100%" height="100%">
        {/* tail */}
        <path className="m-tail" d="M140 170 C185 175 192 120 166 114 C150 111 150 131 163 128" />

        {/* body */}
        <ellipse cx="100" cy="150" rx="44" ry="40" className="m-fur" />
        <ellipse cx="100" cy="158" rx="28" ry="26" className="m-skin" />
        <ellipse cx="80" cy="189" rx="14" ry="8" className="m-skin" />
        <ellipse cx="120" cy="189" rx="14" ry="8" className="m-skin" />

        {/* head */}
        <g className="m-head">
          <circle cx="52" cy="80" r="22" className="m-fur" />
          <circle cx="52" cy="80" r="12" className="m-skin" />
          <circle cx="148" cy="80" r="22" className="m-fur" />
          <circle cx="148" cy="80" r="12" className="m-skin" />
          <circle cx="100" cy="78" r="48" className="m-fur" />
          <circle cx="83" cy="76" r="20" className="m-skin" />
          <circle cx="117" cy="76" r="20" className="m-skin" />
          <ellipse cx="100" cy="101" rx="30" ry="21" className="m-skin" />

          {mood === 'happy' && (
            <>
              <circle cx="72" cy="98" r="6" className="m-blush" />
              <circle cx="128" cy="98" r="6" className="m-blush" />
            </>
          )}
          {(mood === 'sad' || mood === 'thinking') && (
            <g className="m-brows">
              <path d={mood === 'sad' ? 'M74 60 L92 66' : 'M74 62 L92 60'} />
              <path d={mood === 'sad' ? 'M126 60 L108 66' : 'M108 58 L126 64'} />
            </g>
          )}

          <g className="m-eyes">
            <circle cx="85" cy="78" r="6.5" className="m-eye" />
            <circle cx="115" cy="78" r="6.5" className="m-eye" />
            <circle cx="87" cy="76" r="2" fill="#fff" />
            <circle cx="117" cy="76" r="2" fill="#fff" />
          </g>
          <circle cx="95" cy="95" r="2.2" className="m-eye" />
          <circle cx="105" cy="95" r="2.2" className="m-eye" />
          {MOUTHS[mood] ?? MOUTHS.idle}
          {mood === 'sad' && <ellipse cx="78" cy="92" rx="3" ry="5" className="m-tear" />}
        </g>

        {/* arms are drawn last so they can cover the eyes */}
        <g className="m-arm m-arm--left">
          <path d="M68 130 L52 172" className="m-limb" />
          <circle cx="52" cy="172" r="11" className="m-skin" />
        </g>
        <g className="m-arm m-arm--right">
          <path d="M132 130 L148 172" className="m-limb" />
          <circle cx="148" cy="172" r="11" className="m-skin" />
          <text x="140" y="196" fontSize="26" className="m-banana">🍌</text>
        </g>
      </svg>
    </div>
  );
}
