import * as React from "react"

/**
 * The Gentle Twist — original illustration system.
 * Every product is rendered as an art-directed SVG flat-lay:
 * stitch patterns, product motifs and quiet props in a warm editorial palette.
 * Entirely original artwork — no external imagery.
 */

export const PALETTES = {
  cream: { base: "#f4ecdc", deep: "#e3d2b4", line: "#8a7357" },
  ivory: { base: "#faf5e9", deep: "#e9dcc0", line: "#8a7357" },
  oat: { base: "#eadfc7", deep: "#d2bf9b", line: "#7d6a50" },
  sand: { base: "#e2d2b2", deep: "#c7ae83", line: "#77644a" },
  wheat: { base: "#d3ae74", deep: "#b78c52", line: "#6e5432" },
  gold: { base: "#c99a52", deep: "#a87c39", line: "#66491f" },
  clay: { base: "#bc7355", deep: "#9a573d", line: "#5f3626" },
  rust: { base: "#a05a3f", deep: "#7f442c", line: "#522c1d" },
  sage: { base: "#a8b79a", deep: "#8a9a7b", line: "#55604a" },
  moss: { base: "#7d8a6d", deep: "#616d52", line: "#3f4736" },
  blush: { base: "#e6c9bb", deep: "#d0a48d", line: "#8a5f4c" },
  umber: { base: "#6d5645", deep: "#523e2c", line: "#3b2d21" },
  ink: { base: "#57534a", deep: "#3f3c35", line: "#2b2925" },
} as const

export type PaletteId = keyof typeof PALETTES

export type PatternId = "granny" | "ripple" | "waffle" | "bobble" | "mesh" | "stripe" | "checker"

export type MotifId =
  | "cardigan" | "pullover" | "throw" | "blanket" | "cushion" | "tote" | "bag"
  | "basket" | "hat" | "bunny" | "garland" | "runner" | "earrings" | "scrunchie"
  | "booties" | "mandala" | "towels" | "skein" | "gift"

export interface ArtConfig {
  pattern: PatternId
  motif: MotifId
  bg: PaletteId
  tone: PaletteId
  detail: PaletteId
}

export type ArtVariant = "flat" | "detail" | "scene" | "styled"

type Pal = { base: string; deep: string; line: string }

/* ------------------------------------------------------------------ */
/* Product illustrations — each drawn around local origin (0,0)        */
/* ------------------------------------------------------------------ */

interface MProps {
  p: Pal
  q: Pal
  line: string
}

function Cardigan({ p, q, line }: MProps) {
  return (
    <g>
      <rect x={-100} y={-56} width={35} height={130} rx={17.5} fill={p.deep} transform="rotate(16 -82 9)" />
      <rect x={65} y={-56} width={35} height={130} rx={17.5} fill={p.deep} transform="rotate(-16 82 9)" />
      <rect x={-62} y={-78} width={58} height={156} rx={15} fill={p.base} stroke={line} strokeOpacity={0.4} strokeWidth={1.9} />
      <rect x={4} y={-78} width={58} height={156} rx={15} fill={p.base} stroke={line} strokeOpacity={0.4} strokeWidth={1.9} />
      <rect x={-52} y={18} width={37} height={38} rx={9.5} fill={q.base} stroke={line} strokeOpacity={0.3} strokeWidth={1.4} />
      <rect x={15} y={18} width={37} height={38} rx={9.5} fill={q.base} stroke={line} strokeOpacity={0.3} strokeWidth={1.4} />
      <rect x={-28} y={-96} width={28} height={14.5} rx={7.25} fill={q.deep} transform="rotate(24 -14 -89)" />
      <rect x={0} y={-96} width={28} height={14.5} rx={7.25} fill={q.deep} transform="rotate(-24 14 -89)" />
      <path d="M-5 -70 L-5 74" stroke={line} strokeOpacity={0.35} strokeWidth={2.1} strokeDasharray="1 8" strokeLinecap="round" />
      <circle cx={-11} cy={-40} r={3.1} fill={q.deep} />
      <circle cx={-11} cy={-11} r={3.1} fill={q.deep} />
      <circle cx={-11} cy={18} r={3.1} fill={q.deep} />
    </g>
  )
}

function Pullover({ p, q, line }: MProps) {
  return (
    <g>
      <rect x={-96} y={-52} width={33} height={118} rx={16.5} fill={p.deep} transform="rotate(20 -79 7)" />
      <rect x={63} y={-52} width={33} height={118} rx={16.5} fill={p.deep} transform="rotate(-20 79 7)" />
      <path d="M-53 -71 Q0 -87 53 -71 L61 56 Q61 76 41 76 L-41 76 Q-61 76 -61 56 Z" fill={p.base} stroke={line} strokeOpacity={0.4} strokeWidth={1.9} />
      <ellipse cx={0} cy={-68} rx={18.5} ry={9.75} fill={q.deep} />
      <path d="M-61 60 L-41 60 M61 60 L41 60" stroke={line} strokeOpacity={0.35} strokeWidth={2.1} strokeDasharray="1 7" strokeLinecap="round" />
      <path d="M-27 -37 L-27 62 M27 -37 L27 62" stroke={line} strokeOpacity={0.17} strokeWidth={2.1} strokeDasharray="1 7" strokeLinecap="round" />
    </g>
  )
}

function Throw({ p, q, line }: MProps) {
  const fringe = []
  for (let x = -78; x <= 78; x += 13) {
    fringe.push(<path key={x} d={`M${x} 38 L${x} 54`} stroke={line} strokeOpacity={0.5} strokeWidth={2.6} strokeLinecap="round" />)
  }
  return (
    <g>
      <rect x={-90} y={-2} width={180} height={42} rx={12.5} fill={p.base} stroke={line} strokeOpacity={0.3} strokeWidth={1.7} />
      <rect x={-80} y={-42} width={160} height={42} rx={12.5} fill={q.base} stroke={line} strokeOpacity={0.3} strokeWidth={1.7} />
      <rect x={-90} y={-82} width={180} height={42} rx={12.5} fill={p.deep} stroke={line} strokeOpacity={0.3} strokeWidth={1.7} />
      <path d="M-76 -62 Q0 -70 76 -62" stroke={line} strokeOpacity={0.35} strokeWidth={2.2} strokeDasharray="1 9" strokeLinecap="round" fill="none" />
      {fringe}
    </g>
  )
}

function Blanket({ p, q, line }: MProps) {
  return (
    <g>
      <rect x={-79} y={-67} width={158} height={139} rx={19.5} fill={p.base} stroke={line} strokeOpacity={0.4} strokeWidth={1.9} />
      <path d="M-79 -21 Q-43 -13 0 -19 Q43 -25 79 -17" stroke={line} strokeOpacity={0.3} strokeWidth={2.5} strokeDasharray="1 10" strokeLinecap="round" fill="none" />
      <path d="M-79 25 Q-33 33 12 27 Q49 22 79 29" stroke={line} strokeOpacity={0.3} strokeWidth={2.5} strokeDasharray="1 10" strokeLinecap="round" fill="none" />
      <path d="M-79 -67 L-31 -67 L-79 -23 Z" fill={q.base} stroke={line} strokeOpacity={0.3} strokeWidth={1.5} />
      <path d="M79 73 L79 41 L45 73 Z" fill={q.deep} opacity={0.7} />
    </g>
  )
}

function Cushion({ p, q, line }: MProps) {
  return (
    <g>
      <rect x={-67} y={-67} width={134} height={134} rx={31} fill={p.base} stroke={line} strokeOpacity={0.4} strokeWidth={1.9} />
      <rect x={-53} y={-53} width={106} height={106} rx={23} fill="none" stroke={q.deep} strokeWidth={3.4} opacity={0.85} />
      <path d="M-53 -53 L-17 -17 M53 -53 L17 -17 M-53 53 L-17 17 M53 53 L17 17" stroke={line} strokeOpacity={0.3} strokeWidth={2.1} strokeDasharray="1 7" strokeLinecap="round" />
      <circle cx={0} cy={0} r={7.25} fill={q.deep} />
      <circle cx={0} cy={0} r={2.75} fill={p.base} />
    </g>
  )
}

function Tote({ p, q, line }: MProps) {
  return (
    <g>
      <path d="M-43 -43 C-43 -102 43 -102 43 -43" fill="none" stroke={p.deep} strokeWidth={8.75} strokeLinecap="round" />
      <path d="M-76 -45 L76 -45 L62 70 Q0 86 -62 70 Z" fill={p.base} stroke={line} strokeOpacity={0.4} strokeWidth={1.9} />
      <rect x={-76} y={-60} width={152} height={24} rx={8} fill={q.base} stroke={line} strokeOpacity={0.3} strokeWidth={1.5} />
      <path d="M-66 -47 L66 -47" stroke={line} strokeOpacity={0.35} strokeWidth={2.1} strokeDasharray="1 9" strokeLinecap="round" />
      <circle cx={0} cy={21} r={5.75} fill={q.deep} />
      <path d="M-33 -12 L33 -12 M-29 4 L29 4" stroke={line} strokeOpacity={0.17} strokeWidth={2.1} strokeDasharray="1 7" strokeLinecap="round" />
    </g>
  )
}

function HoboBag({ p, q, line }: MProps) {
  return (
    <g>
      <path d="M-33 -25 C-33 -72 33 -72 33 -25" fill="none" stroke={q.deep} strokeWidth={8.25} strokeLinecap="round" />
      <path d="M-70 -19 C-91 43 -37 82 0 82 C37 82 91 43 70 -19 C55 -44 -55 -44 -70 -19 Z" fill={p.base} stroke={line} strokeOpacity={0.4} strokeWidth={1.9} />
      <path d="M-23 -25 L0 -2 L23 -25" fill="none" stroke={line} strokeOpacity={0.35} strokeWidth={2.1} strokeDasharray="1 7" strokeLinecap="round" />
      <circle cx={0} cy={2} r={5.75} fill={q.deep} />
      <path d="M-47 19 Q0 37 47 19" fill="none" stroke={line} strokeOpacity={0.21} strokeWidth={2.1} strokeDasharray="1 7" strokeLinecap="round" />
    </g>
  )
}

function Basket({ p, q, line }: MProps) {
  return (
    <g>
      <path d="M-76 -25 L76 -25 L58 64 Q0 80 -58 64 Z" fill={p.base} stroke={line} strokeOpacity={0.4} strokeWidth={1.9} />
      <rect x={-83} y={-41} width={166} height={24} rx={11} fill={q.base} stroke={line} strokeOpacity={0.3} strokeWidth={1.5} />
      <path d="M-62 2 Q0 12 62 2 M-56 31 Q0 41 56 31" fill="none" stroke={line} strokeOpacity={0.29} strokeWidth={2.5} strokeDasharray="1 7" strokeLinecap="round" />
      <path d="M-37 -17 L-31 66 M0 -17 L0 70 M37 -17 L31 66" stroke={line} strokeOpacity={0.17} strokeWidth={2.1} strokeDasharray="1 9" strokeLinecap="round" />
    </g>
  )
}

function Hat({ p, q, line }: MProps) {
  return (
    <g>
      <ellipse cx={0} cy={25} rx={75} ry={24} fill={q.base} stroke={line} strokeOpacity={0.4} strokeWidth={1.9} />
      <path d="M-47 12 Q-54 -67 0 -67 Q54 -67 47 12 Q0 27 -47 12 Z" fill={p.base} stroke={line} strokeOpacity={0.4} strokeWidth={1.9} />
      <path d="M-47 -4 Q0 10 47 -4" fill="none" stroke={p.deep} strokeWidth={9.75} strokeLinecap="round" />
      <path d="M-57 23 Q0 39 57 23" fill="none" stroke={line} strokeOpacity={0.31} strokeWidth={2.1} strokeDasharray="1 9" strokeLinecap="round" />
    </g>
  )
}

function Bunny({ p, q, line }: MProps) {
  return (
    <g>
      <ellipse cx={-16} cy={-66} rx={11} ry={32} fill={p.base} stroke={line} strokeOpacity={0.35} strokeWidth={1.6} transform="rotate(-9 -16 -66)" />
      <ellipse cx={16} cy={-66} rx={11} ry={32} fill={p.base} stroke={line} strokeOpacity={0.35} strokeWidth={1.6} transform="rotate(9 16 -66)" />
      <ellipse cx={-16} cy={-63} rx={5} ry={22} fill={q.base} transform="rotate(-9 -16 -66)" />
      <ellipse cx={16} cy={-63} rx={5} ry={22} fill={q.base} transform="rotate(9 16 -66)" />
      <ellipse cx={0} cy={29} rx={32} ry={34} fill={p.base} stroke={line} strokeOpacity={0.35} strokeWidth={1.6} />
      <ellipse cx={0} cy={34} rx={16} ry={21} fill={q.base} opacity={0.9} />
      <circle cx={0} cy={-27} r={33} fill={p.base} stroke={line} strokeOpacity={0.4} strokeWidth={1.9} />
      <circle cx={-12} cy={-31} r={3.4} fill={line} />
      <circle cx={12} cy={-31} r={3.4} fill={line} />
      <path d="M-5 -21 L5 -21 L0 -15 Z" fill={q.deep} />
      <circle cx={-21} cy={-20} r={4.4} fill={q.base} opacity={0.85} />
      <circle cx={21} cy={-20} r={4.4} fill={q.base} opacity={0.85} />
      <ellipse cx={-18} cy={58} rx={10.5} ry={6.5} fill={p.base} stroke={line} strokeOpacity={0.3} strokeWidth={1.4} />
      <ellipse cx={18} cy={58} rx={10.5} ry={6.5} fill={p.base} stroke={line} strokeOpacity={0.3} strokeWidth={1.4} />
    </g>
  )
}

function GarlandFlower({ x, y, fp, fq, line }: { x: number; y: number; fp: Pal; fq: Pal; line: string }) {
  const petals = [0, 72, 144, 216, 288].map((a) => (
    <circle key={a} cx={Math.cos((a * Math.PI) / 180) * 9.5} cy={Math.sin((a * Math.PI) / 180) * 9.5} r={6.25} fill={fp.base} stroke={line} strokeOpacity={0.25} strokeWidth={1.3} />
  ))
  return (
    <g transform={`translate(${x} ${y})`}>
      {petals}
      <circle cx={0} cy={0} r={5} fill={fq.deep} />
    </g>
  )
}

function Garland({ p, q, line }: MProps) {
  return (
    <g>
      <path d="M-120 -37 C-64 19 64 19 120 -37" fill="none" stroke={line} strokeOpacity={0.46} strokeWidth={2.9} strokeLinecap="round" />
      <GarlandFlower x={-120} y={-37} fp={p} fq={q} line={line} />
      <GarlandFlower x={-62} y={-6} fp={q} fq={p} line={line} />
      <GarlandFlower x={0} y={4} fp={p} fq={q} line={line} />
      <GarlandFlower x={62} y={-6} fp={q} fq={p} line={line} />
      <GarlandFlower x={120} y={-37} fp={p} fq={q} line={line} />
      <circle cx={-91} cy={-23} r={4.4} fill={q.deep} />
      <circle cx={-31} cy={-1} r={4.4} fill={p.deep} />
      <circle cx={31} cy={-1} r={4.4} fill={p.deep} />
      <circle cx={91} cy={-23} r={4.4} fill={q.deep} />
      <path d="M-126 -44 q-10 10 -2 17 M126 -44 q10 10 2 17" fill="none" stroke={line} strokeOpacity={0.46} strokeWidth={2.7} strokeLinecap="round" />
    </g>
  )
}

function Runner({ p, q, line }: MProps) {
  const scallop = []
  for (let x = -112; x < 112; x += 28) {
    scallop.push(<path key={x} d={`M${x} 26 q14 17 28 0`} fill={q.base} stroke={line} strokeOpacity={0.3} strokeWidth={1.3} />)
  }
  const holes = [-84, -42, 0, 42, 84].map((x) => (
    <rect key={x} x={-8} y={-17} width={16} height={16} rx={4} fill={q.base} transform={`rotate(45 ${x} -9) translate(${x} -9)`} opacity={0.95} />
  ))
  return (
    <g>
      <rect x={-112} y={-26} width={224} height={52} rx={10} fill={p.base} stroke={line} strokeOpacity={0.4} strokeWidth={1.9} />
      {holes}
      {scallop}
      <path d="M-104 -22 L104 -22" stroke={line} strokeOpacity={0.31} strokeWidth={2} strokeDasharray="1 9" strokeLinecap="round" />
    </g>
  )
}

function Earrings({ p, q, line }: MProps) {
  const drop = (x: number) => (
    <g transform={`translate(${x} 0)`}>
      <path d="M0 -62 Q10 -49 0 -41" fill="none" stroke={line} strokeOpacity={0.6} strokeWidth={2.9} strokeLinecap="round" />
      <circle cx={0} cy={-35} r={3.4} fill={q.deep} />
      <path d="M0 -27 C13 -16 15 4 0 18 C-15 4 -13 -16 0 -27 Z" fill={p.base} stroke={line} strokeOpacity={0.35} strokeWidth={1.6} />
      <path d="M0 -22 L0 14" stroke={line} strokeOpacity={0.26} strokeWidth={1.7} strokeLinecap="round" />
    </g>
  )
  return (
    <g>
      {drop(-22)}
      {drop(22)}
    </g>
  )
}

function Scrunchie({ p, q, line }: MProps) {
  return (
    <g>
      <g transform="translate(-14 0) rotate(-13)">
        <ellipse rx={39} ry={26} fill="none" stroke={p.base} strokeWidth={15.5} />
        <ellipse rx={39} ry={26} fill="none" stroke={line} strokeOpacity={0.26} strokeWidth={1.7} />
      </g>
      <g transform="translate(18 9) rotate(11)">
        <ellipse rx={32} ry={22} fill="none" stroke={q.base} strokeWidth={13} />
        <ellipse rx={32} ry={22} fill="none" stroke={line} strokeOpacity={0.26} strokeWidth={1.7} />
      </g>
    </g>
  )
}

function Booties({ p, q, line }: MProps) {
  const booty = (x: number, r: number) => (
    <g transform={`translate(${x} 0) rotate(${r})`}>
      <rect x={-21} y={-33} width={42} height={18} rx={9} fill={q.base} stroke={line} strokeOpacity={0.3} strokeWidth={1.4} />
      <path d="M-19 -17 L19 -17 Q23 8 12 20 L-12 20 Q-23 8 -19 -17 Z" fill={p.base} stroke={line} strokeOpacity={0.35} strokeWidth={1.6} />
      <circle cx={-9} cy={15} r={2} fill={line} opacity={0.5} />
      <circle cx={0} cy={17} r={2} fill={line} opacity={0.5} />
      <circle cx={9} cy={15} r={2} fill={line} opacity={0.5} />
      <circle cx={0} cy={-25} r={2.6} fill={p.deep} />
    </g>
  )
  return (
    <g>
      {booty(-26, -6)}
      {booty(28, 5)}
    </g>
  )
}

function Mandala({ p, q, line }: MProps) {
  return (
    <g>
      <circle r={88} fill={p.base} stroke={line} strokeOpacity={0.3} strokeWidth={2.1} />
      <circle r={70} fill={q.base} />
      <circle r={59} fill="none" stroke={line} strokeOpacity={0.4} strokeWidth={2.1} strokeDasharray="1 10" strokeLinecap="round" />
      <circle r={48} fill={p.deep} />
      <circle r={48} fill="none" stroke={line} strokeOpacity={0.26} strokeWidth={2.1} strokeDasharray="1 10" strokeLinecap="round" />
      <circle r={30} fill={q.deep} />
      <circle r={15} fill={p.base} />
      <circle r={5.75} fill={line} opacity={0.7} />
    </g>
  )
}

function Towels({ p, q, line }: MProps) {
  return (
    <g>
      <rect x={-80} y={-72} width={160} height={9.75} rx={4.9} fill={line} opacity={0.55} />
      <path d="M-50 -62 Q-50 -48 -43 -48 M50 -62 Q50 -48 43 -48" fill="none" stroke={line} strokeOpacity={0.5} strokeWidth={2.7} strokeLinecap="round" />
      <g>
        <rect x={-66} y={-48} width={54} height={98} rx={7.5} fill={p.base} stroke={line} strokeOpacity={0.3} strokeWidth={1.5} />
        <rect x={-66} y={-48} width={54} height={23} rx={7.5} fill={q.base} stroke={line} strokeOpacity={0.26} strokeWidth={1.3} />
        <path d="M-58 -14 L-20 -14 M-58 6 L-20 6 M-58 26 L-20 26" stroke={line} strokeOpacity={0.22} strokeWidth={2.1} strokeDasharray="1 7" strokeLinecap="round" />
      </g>
      <g>
        <rect x={12} y={-48} width={54} height={98} rx={7.5} fill={q.base} stroke={line} strokeOpacity={0.3} strokeWidth={1.5} />
        <rect x={12} y={-48} width={54} height={23} rx={7.5} fill={p.deep} opacity={0.85} />
        <path d="M20 -14 L58 -14 M20 6 L58 6 M20 26 L58 26" stroke={line} strokeOpacity={0.22} strokeWidth={2.1} strokeDasharray="1 7" strokeLinecap="round" />
      </g>
    </g>
  )
}

function Skein({ p, q, line }: MProps) {
  return (
    <g transform="rotate(-8)">
      <rect x={-58} y={-31} width={116} height={62} rx={21} fill={p.base} stroke={line} strokeOpacity={0.4} strokeWidth={1.9} />
      <path d="M-42 -31 L-24 31 M-18 -31 L0 31 M6 -31 L24 31 M28 -31 L44 26" stroke={p.deep} strokeWidth={3.3} strokeLinecap="round" opacity={0.76} />
      <rect x={-58} y={-9} width={116} height={16} fill={q.base} opacity={0.95} />
      <path d="M58 -7 q23 -7 27 12 q3 14 -9 19" fill="none" stroke={p.deep} strokeWidth={3.3} strokeLinecap="round" />
    </g>
  )
}

function Gift({ p, q, line }: MProps) {
  return (
    <g>
      <ellipse cx={-17} cy={-41} rx={17} ry={11.5} fill="none" stroke={p.deep} strokeWidth={6} transform="rotate(-22 -17 -41)" />
      <ellipse cx={17} cy={-41} rx={17} ry={11.5} fill="none" stroke={p.deep} strokeWidth={6} transform="rotate(22 17 -41)" />
      <rect x={-58} y={-31} width={116} height={25} rx={8.5} fill={q.base} stroke={line} strokeOpacity={0.3} strokeWidth={1.5} />
      <rect x={-50} y={-6} width={100} height={68} rx={8.5} fill={p.base} stroke={line} strokeOpacity={0.4} strokeWidth={1.9} />
      <rect x={-9.5} y={-31} width={19} height={93} fill={p.deep} opacity={0.9} />
      <circle cx={0} cy={-31} r={6.5} fill={q.deep} stroke={line} strokeOpacity={0.3} strokeWidth={1.3} />
    </g>
  )
}

/* ------------------------------------------------------------------ */
/* Props used in "scene" shots                                         */
/* ------------------------------------------------------------------ */

export function PropBall({ p, q, line }: MProps) {
  return (
    <g>
      <circle r={23} fill={p.base} stroke={line} strokeOpacity={0.35} strokeWidth={1.6} />
      <path d="M-17 -14 Q0 -23 17 -14 M-21 2 Q0 -6 21 2 M-17 17 Q0 8 17 17" fill="none" stroke={p.deep} strokeWidth={2.4} strokeLinecap="round" />
      <path d="M19 12 q11 8 5 19" fill="none" stroke={q.deep} strokeWidth={2.6} strokeLinecap="round" />
    </g>
  )
}

export function PropHook({ p, line }: { p: Pal; line: string }) {
  return (
    <g>
      <path d="M0 -31 L0 15 Q0 27 11 27 Q19 27 19 18" fill="none" stroke={p.deep} strokeWidth={4.9} strokeLinecap="round" />
      <path d="M-5 -31 L5 -31" stroke={line} strokeOpacity={0.5} strokeWidth={3.3} strokeLinecap="round" />
    </g>
  )
}

export function PropSprig({ q, line }: { q: Pal; line: string }) {
  return (
    <g>
      <path d="M0 31 Q4 0 0 -27" fill="none" stroke={line} strokeOpacity={0.55} strokeWidth={2.6} strokeLinecap="round" />
      <ellipse cx={-10} cy={-6} rx={10} ry={5} fill={q.base} transform="rotate(-32 -10 -6)" />
      <ellipse cx={11} cy={6} rx={10} ry={5} fill={q.base} transform="rotate(28 11 6)" />
      <ellipse cx={-7} cy={17} rx={9} ry={4.4} fill={q.deep} opacity={0.85} transform="rotate(-24 -7 17)" />
    </g>
  )
}

/* ------------------------------------------------------------------ */
/* Pattern defs                                                        */
/* ------------------------------------------------------------------ */

function PatternDef({ id, pattern, p, q, scale = 1 }: { id: string; pattern: PatternId; p: Pal; q: Pal; scale?: number }) {
  const t = scale === 1 ? undefined : `scale(${scale})`
  switch (pattern) {
    case "granny":
      return (
        <pattern id={id} width={54} height={54} patternUnits="userSpaceOnUse" patternTransform={t}>
          <rect width={54} height={54} fill={q.base} opacity={0.5} />
          <rect x={5} y={5} width={44} height={44} rx={9} fill={p.base} />
          <rect x={14} y={14} width={26} height={26} rx={6} fill={q.deep} opacity={0.45} />
          <rect x={22} y={22} width={10} height={10} rx={3} fill={p.deep} />
        </pattern>
      )
    case "ripple":
      return (
        <pattern id={id} width={48} height={27} patternUnits="userSpaceOnUse" patternTransform={t}>
          <rect width={48} height={27} fill={p.base} />
          <path d="M0 19 L12 7 L24 19 L36 7 L48 19" fill="none" stroke={q.deep} strokeWidth={6.75} strokeLinecap="round" />
          <path d="M0 27 L12 15 L24 27 L36 15 L48 27" fill="none" stroke={p.deep} strokeWidth={2.4} opacity={0.7} />
        </pattern>
      )
    case "waffle":
      return (
        <pattern id={id} width={26} height={26} patternUnits="userSpaceOnUse" patternTransform={t}>
          <rect width={26} height={26} fill={p.base} />
          <rect x={4} y={4} width={18} height={18} rx={4} fill={q.base} />
          <rect x={8} y={8} width={10} height={10} rx={3} fill={p.deep} opacity={0.45} />
        </pattern>
      )
    case "bobble":
      return (
        <pattern id={id} width={30} height={30} patternUnits="userSpaceOnUse" patternTransform={t}>
          <rect width={30} height={30} fill={p.base} />
          <circle cx={8} cy={8} r={5.5} fill={q.deep} />
          <circle cx={23} cy={23} r={5.5} fill={p.deep} opacity={0.8} />
          <circle cx={23} cy={8} r={2} fill={q.deep} opacity={0.6} />
          <circle cx={8} cy={23} r={2} fill={p.deep} opacity={0.6} />
        </pattern>
      )
    case "mesh":
      return (
        <pattern id={id} width={30} height={30} patternUnits="userSpaceOnUse" patternTransform={t}>
          <rect width={30} height={30} fill={p.base} />
          <path d="M0 15 L15 0 L30 15 L15 30 Z" fill="none" stroke={q.deep} strokeWidth={4} strokeLinejoin="round" />
        </pattern>
      )
    case "stripe":
      return (
        <pattern id={id} width={44} height={18} patternUnits="userSpaceOnUse" patternTransform={t}>
          <rect width={44} height={18} fill={p.base} />
          <path d="M6 3 L6 15 M16 3 L16 15 M26 3 L26 15 M36 3 L36 15" stroke={q.deep} strokeWidth={3.4} strokeLinecap="round" />
        </pattern>
      )
    case "checker":
      return (
        <pattern id={id} width={36} height={36} patternUnits="userSpaceOnUse" patternTransform={t}>
          <rect width={36} height={36} fill={p.base} />
          <rect x={18} width={18} height={18} fill={q.deep} opacity={0.5} />
          <rect y={18} width={18} height={18} fill={q.deep} opacity={0.5} />
        </pattern>
      )
  }
}

/* ------------------------------------------------------------------ */
/* The renderer — four art directions                                  */
/* ------------------------------------------------------------------ */

export function ProductArt({
  art,
  variant = "flat",
  className,
}: {
  art: ArtConfig
  variant?: ArtVariant
  className?: string
}) {
  const uid = React.useId().replace(/[:]/g, "")
  const bg = PALETTES[art.bg]
  const p = PALETTES[art.tone]
  const q = PALETTES[art.detail]
  const line = p.line
  const patId = `pat-${uid}`
  const patZoomId = `patz-${uid}`
  const vgId = `vg-${uid}`
  const mProps = { p, q, line }

  return (
    <svg viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true" focusable="false">
      <defs>
        <PatternDef id={patId} pattern={art.pattern} p={p} q={q} />
        <PatternDef id={patZoomId} pattern={art.pattern} p={p} q={q} scale={2.2} />
        <radialGradient id={vgId} cx="50%" cy="40%" r="80%">
          <stop offset="58%" stopColor="#2b2115" stopOpacity={0} />
          <stop offset="100%" stopColor="#2b2115" stopOpacity={0.1} />
        </radialGradient>
      </defs>

      {variant === "flat" && (
        <g>
          <rect width={400} height={500} fill={bg.base} />
          <rect width={400} height={500} fill={`url(#${patId})`} opacity={0.3} />
          <ellipse cx={200} cy={428} rx={128} ry={20} fill="#2b2115" opacity={0.1} />
          <g transform="translate(200 250)">
            <Motif motif={art.motif} tone={art.tone} detail={art.detail} line={line} />
          </g>
          <rect width={400} height={500} fill={`url(#${vgId})`} />
        </g>
      )}

      {variant === "detail" && (
        <g>
          <rect width={400} height={500} fill={p.base} />
          <rect width={400} height={500} fill={`url(#${patZoomId})`} opacity={0.9} />
          <ellipse cx={292} cy={166} rx={78} ry={78} fill="#2b2115" opacity={0.08} />
          <circle cx={286} cy={158} r={76} fill={`url(#${patId})`} stroke={line} strokeOpacity={0.5} strokeWidth={2.5} />
          <path d="M0 436 L400 436" stroke={line} strokeOpacity={0.45} strokeWidth={2.5} strokeDasharray="1 9" strokeLinecap="round" />
          <rect y={452} width={400} height={48} fill={bg.base} />
          <path d="M0 476 L400 476" stroke={line} strokeOpacity={0.31} strokeWidth={2.1} strokeDasharray="1 9" strokeLinecap="round" />
          <rect width={400} height={500} fill={`url(#${vgId})`} />
        </g>
      )}

      {variant === "scene" && (
        <g>
          <rect width={400} height={500} fill={bg.base} />
          <circle cx={352} cy={64} r={150} fill={p.base} opacity={0.3} />
          <ellipse cx={200} cy={352} rx={168} ry={26} fill="#2b2115" opacity={0.1} />
          <g transform="translate(200 300) rotate(-5)">
            <rect x={-132} y={-96} width={264} height={192} rx={12} fill={`url(#${patId})`} stroke={line} strokeOpacity={0.35} strokeWidth={1.7} />
            <rect x={-120} y={-84} width={240} height={168} rx={8} fill="none" stroke={line} strokeOpacity={0.26} strokeWidth={1.7} strokeDasharray="1 7" />
          </g>
          <g transform="translate(268 196) scale(0.5)">
            <Motif motif={art.motif} tone={art.tone} detail={art.detail} line={line} />
          </g>
          <ellipse cx={116} cy={452} rx={40} ry={9} fill="#2b2115" opacity={0.09} />
          <g transform="translate(112 428)">{PropBall(mProps)}</g>
          <ellipse cx={318} cy={452} rx={34} ry={8} fill="#2b2115" opacity={0.09} />
          <g transform="translate(316 424) rotate(24)">{PropHook(mProps)}</g>
          <g transform="translate(76 86)">{PropSprig({ q, line })}</g>
          <rect width={400} height={500} fill={`url(#${vgId})`} />
        </g>
      )}

      {variant === "styled" && (
        <g>
          <rect width={400} height={500} fill={p.base} />
          <path d="M78 470 L78 216 A122 122 0 0 1 322 216 L322 470 Z" fill={`url(#${patId})`} stroke={line} strokeOpacity={0.4} strokeWidth={1.9} />
          <ellipse cx={200} cy={448} rx={104} ry={13} fill="#2b2115" opacity={0.1} />
          <g transform="translate(200 368) scale(0.52)">
            <Motif motif={art.motif} tone={art.tone} detail={art.detail} line={line} />
          </g>
          <path d="M200 96 L200 148" stroke={line} strokeOpacity={0.5} strokeWidth={1.9} />
          <g transform="translate(200 172)">
            <rect x={-15} y={-22} width={30} height={46} rx={6} fill={bg.base} stroke={line} strokeOpacity={0.4} strokeWidth={1.5} />
            <circle cx={0} cy={-13} r={3} fill="none" stroke={line} strokeOpacity={0.5} strokeWidth={1.7} />
            <path d="M-7 6 L7 6 M-7 13 L4 13" stroke={line} strokeOpacity={0.4} strokeWidth={1.7} strokeLinecap="round" />
          </g>
          <rect width={400} height={500} fill={`url(#${vgId})`} />
        </g>
      )}
    </svg>
  )
}

/* ------------------------------------------------------------------ */
/* Motif dispatcher                                                    */
/* ------------------------------------------------------------------ */

export function Motif({ motif, tone, detail, line }: { motif: MotifId; tone: PaletteId; detail: PaletteId; line?: string }) {
  const p = PALETTES[tone]
  const q = PALETTES[detail]
  const l = line ?? p.line
  switch (motif) {
    case "cardigan": return <Cardigan p={p} q={q} line={l} />
    case "pullover": return <Pullover p={p} q={q} line={l} />
    case "throw": return <Throw p={p} q={q} line={l} />
    case "blanket": return <Blanket p={p} q={q} line={l} />
    case "cushion": return <Cushion p={p} q={q} line={l} />
    case "tote": return <Tote p={p} q={q} line={l} />
    case "bag": return <HoboBag p={p} q={q} line={l} />
    case "basket": return <Basket p={p} q={q} line={l} />
    case "hat": return <Hat p={p} q={q} line={l} />
    case "bunny": return <Bunny p={p} q={q} line={l} />
    case "garland": return <Garland p={p} q={q} line={l} />
    case "runner": return <Runner p={p} q={q} line={l} />
    case "earrings": return <Earrings p={p} q={q} line={l} />
    case "scrunchie": return <Scrunchie p={p} q={q} line={l} />
    case "booties": return <Booties p={p} q={q} line={l} />
    case "mandala": return <Mandala p={p} q={q} line={l} />
    case "towels": return <Towels p={p} q={q} line={l} />
    case "skein": return <Skein p={p} q={q} line={l} />
    case "gift": return <Gift p={p} q={q} line={l} />
  }
}

/* ------------------------------------------------------------------ */
/* Hero composition — arch, mandala, yarn and quiet props              */
/* ------------------------------------------------------------------ */

export function HeroArt({ className }: { className?: string }) {
  const uid = React.useId().replace(/[:]/g, "")
  const sage = PALETTES.sage
  const cream = PALETTES.cream
  const clay = PALETTES.clay
  const wheat = PALETTES.wheat
  const oat = PALETTES.oat
  const line = sage.line

  return (
    <svg viewBox="0 0 560 640" className={className} aria-hidden="true" focusable="false">
      <defs>
        <pattern id={`hero-arch-${uid}`} width={54} height={54} patternUnits="userSpaceOnUse">
          <rect width={54} height={54} fill={sage.base} />
          <rect x={5} y={5} width={44} height={44} rx={9} fill={cream.base} opacity={0.5} />
          <rect x={14} y={14} width={26} height={26} rx={6} fill={sage.deep} opacity={0.4} />
        </pattern>
        <pattern id={`hero-ripple-${uid}`} width={48} height={27} patternUnits="userSpaceOnUse">
          <rect width={48} height={27} fill={clay.base} />
          <path d="M0 19 L12 7 L24 19 L36 7 L48 19" fill="none" stroke={wheat.base} strokeWidth={6.5} strokeLinecap="round" />
        </pattern>
      </defs>

      {/* backdrop arch */}
      <path
        d="M150 600 L150 260 A180 180 0 0 1 510 260 L510 600 Z"
        fill={`url(#hero-arch-${uid})`}
        stroke={line}
        strokeOpacity={0.45}
        strokeWidth={2}
      />

      {/* hanging mandala */}
      <g transform="translate(330 268)">
        <path d="M0 -212 L0 -148" stroke={line} strokeOpacity={0.55} strokeWidth={2} />
        <g style={{ transformOrigin: "0px -148px" }} className="anim-drift">
          <g transform="translate(0 -148)">
            <circle r={116} fill={cream.base} stroke={line} strokeOpacity={0.4} strokeWidth={2} />
            <circle r={92} fill={wheat.base} />
            <circle r={78} fill="none" stroke={line} strokeOpacity={0.35} strokeWidth={2} strokeDasharray="1 10" strokeLinecap="round" />
            <circle r={62} fill={clay.base} />
            <circle r={40} fill={cream.base} />
            <circle r={19} fill={clay.deep} />
            <circle r={7} fill={line} opacity={0.7} />
          </g>
        </g>
      </g>

      {/* folded ripple throw, bottom */}
      <g transform="translate(300 520)">
        <rect x={-148} y={-34} width={296} height={44} rx={12} fill={`url(#hero-ripple-${uid})`} stroke={line} strokeOpacity={0.35} strokeWidth={1.8} />
        <rect x={-136} y={-66} width={272} height={36} rx={11} fill={oat.base} stroke={line} strokeOpacity={0.3} strokeWidth={1.8} />
        <path d="M-120 -50 Q0 -58 120 -50" fill="none" stroke={line} strokeOpacity={0.3} strokeWidth={2} strokeDasharray="1 8" strokeLinecap="round" />
      </g>

      {/* yarn ball with orbit ring */}
      <g transform="translate(140 560)">
        <circle r={64} fill="none" stroke={line} strokeOpacity={0.4} strokeWidth={1.6} strokeDasharray="2 10" strokeLinecap="round" className="anim-spin-slow" />
        <circle r={38} fill={clay.base} stroke={line} strokeOpacity={0.4} strokeWidth={1.8} />
        <path d="M-28 -22 Q0 -36 28 -22 M-34 0 Q0 -12 34 0 M-28 22 Q0 10 28 22" fill="none" stroke={clay.deep} strokeWidth={3.4} strokeLinecap="round" />
        <path d="M32 28 q14 12 6 28" fill="none" stroke={wheat.deep} strokeWidth={3.4} strokeLinecap="round" />
      </g>

      {/* sprig + hook */}
      <g transform="translate(452 560)">
        {PropSprig({ q: cream, line })}
      </g>
      <g transform="translate(500 96) rotate(18)">
        <path d="M0 -31 L0 15 Q0 27 11 27 Q19 27 19 18" fill="none" stroke={wheat.deep} strokeWidth={4.9} strokeLinecap="round" />
        <path d="M-5 -31 L5 -31" stroke={line} strokeOpacity={0.5} strokeWidth={3.3} strokeLinecap="round" />
      </g>

      {/* floating mini skein */}
      <g transform="translate(120 150) rotate(-10)" className="anim-float">
        <rect x={-44} y={-24} width={88} height={48} rx={16} fill={cream.base} stroke={line} strokeOpacity={0.4} strokeWidth={1.8} />
        <path d="M-30 -24 L-16 24 M-8 -24 L6 24 M14 -24 L28 22" stroke={wheat.deep} strokeWidth={2.6} strokeLinecap="round" opacity={0.75} />
        <rect x={-44} y={-7} width={88} height={12} fill={sage.base} opacity={0.95} />
      </g>
    </svg>
  )
}



