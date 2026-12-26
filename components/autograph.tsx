/**
 * The signature, writing itself in once and then stamped with the 武 seal. Wide mask strokes follow the pen through each letter, and a
 * full cover ends the animation, so the finished signature is always the untouched artwork.
 */
const STROKES = [
  // E
  { d: "M246 44 C236 8 170 14 110 48 C44 86 28 112 74 116 C110 118 150 108 188 112 C120 122 20 180 14 222 C30 260 130 212 206 160", at: 0, time: 0.62 },
  // d d i e
  { d: "M246 116 C214 124 196 168 218 172 C250 166 296 108 322 62 C290 120 262 176 282 178", at: 0.6, time: 0.26 },
  { d: "M322 116 C290 124 276 168 296 172 C322 166 346 112 366 74 C340 130 334 176 354 172", at: 0.84, time: 0.24 },
  { d: "M384 120 C366 150 358 176 380 168 C404 154 432 122 418 120 C384 134 376 180 410 170 C436 160 456 144 476 130", at: 1.06, time: 0.32 },
  // V, then o and its tail
  { d: "M446 68 C470 48 510 48 510 76 C506 130 470 200 470 236 C520 190 620 100 596 26", at: 1.42, time: 0.42 },
  { d: "M626 122 C580 132 560 180 590 182 C626 176 650 134 618 128 C600 140 640 166 680 152 C710 140 730 132 758 130", at: 1.82, time: 0.44 },
]

export function Autograph({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 768 255" role="img" aria-label="Eddie Vo, signed" className={`overflow-visible ${className}`}>
      <mask id="autograph-ink" maskUnits="userSpaceOnUse" x="0" y="0" width="768" height="255">
        {STROKES.map((stroke) => (
          <path
            key={stroke.at}
            d={stroke.d}
            pathLength={1}
            className="autograph-stroke"
            style={{
              animationDuration: `${stroke.time}s`,
              animationDelay: `calc(var(--autograph-delay) + ${stroke.at}s)`,
            }}
          />
        ))}
        <rect width="768" height="255" fill="#fff" className="autograph-done" />
      </mask>
      <image href="/eddie-vo-autograph.png" width="768" height="255" mask="url(#autograph-ink)" />
      <g transform="rotate(4 712 222)">
        <image href="/vo-seal.svg" x="658" y="168" width="108" height="108" className="autograph-seal" />
      </g>
    </svg>
  )
}
