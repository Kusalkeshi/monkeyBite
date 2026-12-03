/*
 * JungleBackdrop.jsx - layered rainforest scene fixed behind every page:
 *   misty tree-line silhouettes, sun rays through the canopy, hanging vines,
 *   big banana-plant leaves in the corners and slowly drifting dust motes.
 * Purely decorative SVG + CSS animation (see styles.css, section "jungle backdrop").
 * AI-assisted: generated with Claude (Anthropic), reviewed by the student.
 */
import { useMemo } from 'react';

// One long banana-plant leaf, base at (0,0), pointing up (-y), with parallel side veins.
function Leaf({ length = 360, width = 120, rotate = 0, x = 0, y = 0, gradient, delay = 0 }) {
  const w = width / 2;
  const veins = [];
  for (let t = 0.12; t < 0.95; t += 0.07) {
    const vy = -length * t;
    const spread = w * Math.sin(Math.PI * t) * 0.92;
    veins.push(`M0 ${vy} Q${spread * 0.5} ${vy - 10} ${spread} ${vy - 26}`);
    veins.push(`M0 ${vy} Q${-spread * 0.5} ${vy - 10} ${-spread} ${vy - 26}`);
  }
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
      <g className="leaf-sway" style={{ animationDelay: `${delay}s` }}>
        <path
          d={`M0 0 C${w * 1.25} ${-length * 0.25} ${w * 1.1} ${-length * 0.8} 0 ${-length}
              C${-w * 1.1} ${-length * 0.8} ${-w * 1.25} ${-length * 0.25} 0 0 Z`}
          fill={`url(#${gradient})`}
        />
        <path d={veins.join(' ')} fill="none" stroke="#0b3d1c" strokeOpacity=".35" strokeWidth="1.4" />
        <path d={`M0 0 Q4 ${-length * 0.5} 0 ${-length * 0.98}`} fill="none" stroke="#c9e48a" strokeOpacity=".7" strokeWidth="3" />
      </g>
    </g>
  );
}

export default function JungleBackdrop() {
  const motes = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        top: 20 + Math.random() * 75,
        size: 2 + Math.random() * 4,
        duration: 10 + Math.random() * 14,
        delay: -Math.random() * 20,
      })),
    []
  );

  return (
    <div className="jungle" aria-hidden="true">
      <div className="jungle-rays" />

      {/* distant tree-lines fading into mist */}
      <svg className="jungle-layer jungle-far" viewBox="0 0 1600 400" preserveAspectRatio="xMidYMax slice">
        <path
          fill="#2f6b45"
          d="M0 400 V210 q40-60 90-20 q30-70 90-30 q50-50 100 10 q40-80 110-30 q60-40 100 20 q50-90 120-20
             q40-50 100 0 q60-70 120-10 q50-40 90 10 q40-70 110-20 q60-50 110 10 q40-60 100-10 q50-40 90 20
             q30-50 80-20 q40-40 100 20 V400 Z"
        />
      </svg>
      <svg className="jungle-layer jungle-mid" viewBox="0 0 1600 400" preserveAspectRatio="xMidYMax slice">
        <path
          fill="#164d2c"
          d="M0 400 V260 q60-80 140-30 q50-60 130 0 q70-90 160-10 q60-50 140 10 q80-100 180-20 q50-40 120 10
             q60-70 150-10 q70-60 150 20 q60-80 160-10 q50-40 110 20 q40-30 80 0 V400 Z"
        />
      </svg>

      {/* hanging vines */}
      <svg className="jungle-layer jungle-vines" viewBox="0 0 1600 320" preserveAspectRatio="xMidYMin slice">
        {[
          [140, 260], [330, 180], [610, 230], [980, 160], [1240, 280], [1480, 200],
        ].map(([x, len], i) => (
          <g key={x} className="vine" style={{ transformOrigin: `${x}px 0px`, animationDelay: `${-i * 1.3}s` }}>
            <path d={`M${x} 0 C${x + 18} ${len * 0.35} ${x - 16} ${len * 0.7} ${x + 6} ${len}`}
                  fill="none" stroke="#2e4a1a" strokeWidth="4" strokeLinecap="round" />
            {Array.from({ length: Math.floor(len / 40) }, (_, k) => {
              const ly = 30 + k * 40;
              const side = k % 2 ? 1 : -1;
              return (
                <ellipse key={k} cx={x + side * 11} cy={ly} rx="12" ry="5.5" fill="#3f7a2a"
                         transform={`rotate(${side * 35} ${x + side * 11} ${ly})`} />
              );
            })}
          </g>
        ))}
      </svg>

      <div className="jungle-mist" />

      {/* foreground leaves */}
      <svg className="jungle-corner jungle-corner--left" viewBox="0 0 420 520">
        <defs>
          <linearGradient id="leafA" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="#0f4a24" />
            <stop offset=".6" stopColor="#2f8a3c" />
            <stop offset="1" stopColor="#6fbf4a" />
          </linearGradient>
          <linearGradient id="leafB" x1="1" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#0b3a1c" />
            <stop offset=".7" stopColor="#23733a" />
            <stop offset="1" stopColor="#4fa342" />
          </linearGradient>
        </defs>
        <Leaf x={-20} y={540} rotate={28} length={460} width={150} gradient="leafB" delay={-2} />
        <Leaf x={-40} y={520} rotate={58} length={420} width={140} gradient="leafA" />
        <Leaf x={-30} y={560} rotate={8} length={380} width={120} gradient="leafA" delay={-4} />
      </svg>
      <svg className="jungle-corner jungle-corner--right" viewBox="0 0 420 520">
        <Leaf x={440} y={540} rotate={-30} length={470} width={150} gradient="leafA" delay={-1} />
        <Leaf x={460} y={520} rotate={-62} length={400} width={135} gradient="leafB" delay={-3} />
      </svg>

      {motes.map((m) => (
        <span
          key={m.id}
          className="mote"
          style={{
            left: `${m.left}%`, top: `${m.top}%`, width: m.size, height: m.size,
            animationDuration: `${m.duration}s`, animationDelay: `${m.delay}s`,
          }}
        />
      ))}
    </div>
  );
}
