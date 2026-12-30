import type { CSSProperties, ReactNode } from 'react'
import type { Section } from '../utils/sections'
import { cn } from '../utils/cn'

// Samarkand drawn from a few parts. Every part stands on the line y = 200; colours are .pn-* in index.css.

function Portal({ x, w, h }: { x: number; w: number; h: number }) {
  const cx = x + w / 2
  const arch = (width: number, spring: number, top: number) => {
    const l = cx - width / 2
    const r = cx + width / 2
    const [s, t] = [200 - h * spring, 200 - h * top]
    return `M${l} 200V${s}C${l} ${s - h * 0.2} ${cx - width * 0.14} ${t + h * 0.05} ${cx} ${t}C${cx + width * 0.14} ${t + h * 0.05} ${r} ${s - h * 0.2} ${r} ${s}V200Z`
  }
  return (
    <>
      <path className="pn-wall" d={`M${x} ${200 - h}h${w}V200h${-w}Z`} />
      <path className="pn-trim" d={`M${x - 3} ${196 - h}h${w + 6}v5h${-w - 6}Z`} />
      <path className="pn-line" d={`M${x + w * 0.09} 200V${200 - h * 0.92}H${x + w * 0.91}V200`} />
      <path className="pn-dome" d={arch(w * 0.68, 0.5, 0.86)} />
      <path className="pn-shade" d={arch(w * 0.56, 0.46, 0.78)} />
      <path className="pn-light" d={arch(w * 0.24, 0.24, 0.44)} />
    </>
  )
}

function Dome({ cx, r, base }: { cx: number; r: number; base: number }) {
  const b = base - r * 0.55
  const tip = b - r * 1.7
  return (
    <>
      <path className="pn-wall" d={`M${cx - r * 0.8} ${base}V${b}h${r * 1.6}V${base}Z`} />
      <path className="pn-trim" d={`M${cx - r * 0.86} ${b - 1}h${r * 1.72}v${r * 0.16}h${-r * 1.72}Z`} />
      <path
        className="pn-dome"
        d={`M${cx - r * 0.86} ${b}C${cx - r * 1.24} ${b - r * 0.72} ${cx - r * 0.56} ${b - r * 1.22} ${cx} ${tip}C${cx + r * 0.56} ${b - r * 1.22} ${cx + r * 1.24} ${b - r * 0.72} ${cx + r * 0.86} ${b}Z`}
      />
      <path
        className="pn-rib"
        d={[-0.62, -0.22, 0.22, 0.62]
          .map((k) => `M${cx + r * k} ${b}C${cx + r * k * 1.45} ${b - r * 0.7} ${cx + r * k * 0.7} ${b - r * 1.2} ${cx} ${tip + 2}`)
          .join('')}
      />
      <path className="pn-line" d={`M${cx} ${tip}v${-r * 0.32}`} />
      <circle className="pn-light" cx={cx} cy={tip - r * 0.36} r={Math.max(1.6, r * 0.07)} />
    </>
  )
}

function Minaret({ x, h, w = 14 }: { x: number; h: number; w?: number }) {
  const top = 200 - h
  return (
    <>
      <path className="pn-wall" d={`M${x - w / 2} 200 ${x - w * 0.36} ${top}h${w * 0.72}L${x + w / 2} 200Z`} />
      <path
        className="pn-band"
        d={[0.2, 0.38, 0.56, 0.74, 0.9].map((k) => `M${x - w * 0.44} ${200 - h * k}h${w * 0.88}v${h * 0.045}h${-w * 0.88}Z`).join('')}
      />
      <path className="pn-trim" d={`M${x - w * 0.62} ${top - 5}h${w * 1.24}l${-w * 0.2} 7h${-w * 0.84}Z`} />
      <path className="pn-wall" d={`M${x - w * 0.34} ${top - 14}h${w * 0.68}v10h${-w * 0.68}Z`} />
      <path className="pn-dome" d={`M${x - w * 0.42} ${top - 13}q${w * 0.42} ${-w * 1.05} ${w * 0.84} 0Z`} />
    </>
  )
}

function Arcade({ x, n, h = 44, step = 22 }: { x: number; n: number; h?: number; step?: number }) {
  const y = 200 - h
  return (
    <>
      <path className="pn-wall" d={`M${x} ${y}h${n * step}V200h${-n * step}Z`} />
      <path className="pn-trim" d={`M${x} ${y - 3}h${n * step}v4h${-n * step}Z`} />
      <path
        className="pn-shade"
        d={Array.from({ length: n }, (_, i) => {
          const l = x + i * step + step * 0.22
          return `M${l} 200v${-h * 0.45}q${step * 0.28} ${-h * 0.36} ${step * 0.56} 0V200Z`
        }).join('')}
      />
    </>
  )
}

function Trees({ at }: { at: [x: number, h: number][] }) {
  return (
    <path
      className="pn-tree"
      d={at.map(([x, h]) => `M${x} 200C${x - h * 0.24} ${200 - h * 0.3} ${x - h * 0.1} ${200 - h * 0.85} ${x} ${200 - h}C${x + h * 0.1} ${200 - h * 0.85} ${x + h * 0.24} ${200 - h * 0.3} ${x} 200Z`).join('')}
    />
  )
}

const REGISTAN = (
  <>
    <Arcade x={24} n={5} h={56} />
    <Dome cx={56} r={22} base={146} />
    <Portal x={92} w={92} h={128} />
    <Minaret x={82} h={146} />
    <Minaret x={196} h={146} />
    <Trees at={[[226, 52], [246, 70], [264, 46]]} />
    <Arcade x={286} n={14} h={50} />
    <Dome cx={352} r={34} base={152} />
    <Portal x={398} w={84} h={112} />
    <Dome cx={534} r={19} base={152} />
    <Trees at={[[612, 46], [632, 70], [650, 52]]} />
    <Minaret x={684} h={146} />
    <Portal x={696} w={92} h={128} />
    <Minaret x={800} h={146} />
    <Arcade x={808} n={5} h={56} />
    <Dome cx={842} r={24} base={146} />
    <Dome cx={892} r={17} base={146} />
  </>
)

const GUR_EMIR = (
  <>
    <Trees at={[[528, 44], [552, 66], [900, 58], [924, 42]]} />
    <Arcade x={572} n={14} h={46} />
    <Dome cx={724} r={50} base={156} />
    <Minaret x={640} h={138} />
    <Minaret x={808} h={138} />
    <Portal x={690} w={68} h={72} />
  </>
)

const SHAHI_ZINDA = (
  <>
    <Trees at={[[430, 48], [880, 74], [902, 56]]} />
    <Arcade x={452} n={4} h={40} />
    <Dome cx={496} r={20} base={162} />
    <Portal x={546} w={52} h={74} />
    <Dome cx={630} r={24} base={142} />
    <Arcade x={598} n={3} h={60} />
    <Portal x={664} w={60} h={96} />
    <Dome cx={764} r={30} base={120} />
    <Arcade x={724} n={4} h={82} />
    <Portal x={806} w={60} h={112} />
  </>
)

const BIBIXONIM = (
  <>
    <Trees at={[[470, 60], [494, 42], [930, 60]]} />
    <Arcade x={516} n={18} h={42} />
    <Dome cx={582} r={24} base={160} />
    <Dome cx={842} r={24} base={160} />
    <Dome cx={712} r={40} base={122} />
    <Portal x={656} w={112} h={132} />
    <Minaret x={646} h={158} w={17} />
    <Minaret x={778} h={158} w={17} />
  </>
)

const VIEWS: Record<Section, ReactNode> = {
  home: REGISTAN,
  journal: GUR_EMIR,
  schedule: REGISTAN,
  lessons: BIBIXONIM,
  students: SHAHI_ZINDA,
  leaderboard: REGISTAN,
  classes: GUR_EMIR,
  teachers: SHAHI_ZINDA,
  subjects: BIBIXONIM,
  backups: GUR_EMIR,
  profile: GUR_EMIR,
}

const CLOUD = 'M10 40a14 14 0 0 1 3-27 22 22 0 0 1 41-6 17 17 0 0 1 27 9 12 12 0 0 1 3 24Z'

/** A kite («varrak») on its thread, swaying in the wind. */
function Kite({ className, fill }: { className: string; fill: string }) {
  return (
    <svg viewBox="0 0 60 130" aria-hidden className={cn('kite absolute', className)}>
      <path d="M30 4 54 32 30 60 6 32Z" fill={fill} />
      <path d="M30 4V60M6 32H54" stroke="#fff" strokeOpacity=".7" strokeWidth="2" />
      <path d="M30 60c14 12-14 22 0 34s-12 20-2 32" fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="2" />
      <path d="m24 74 12 4-12 4Zm12 20-12 4 12 5Z" fill="#fff" fillOpacity=".85" />
    </svg>
  )
}

/** The faint outline of the section's view at the foot of a page, so a short page does not end in nothing. */
export function PageFoot({ section }: { section: Section }) {
  return (
    <div aria-hidden className="page-foot pointer-events-none absolute inset-x-0 bottom-0 -z-20 h-52 overflow-hidden max-lg:hidden print:hidden">
      <svg viewBox="0 0 940 200" preserveAspectRatio="xMaxYMax meet" className="pn absolute right-0 bottom-0 h-full">
        {VIEWS[section]}
      </svg>
    </div>
  )
}

/** The view behind a page title: sky, clouds and one of Samarkand's ensembles in the colours of the section. */
export default function Panorama({ section, large = false, wide = false, skyOnly = false }: { section: Section; large?: boolean; wide?: boolean; skyOnly?: boolean }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <span className={cn('pn-sun absolute rounded-full', large ? 'top-[14%] right-[16%] h-24 w-24 sm:h-32 sm:w-32' : 'top-[10%] right-[30%] h-16 w-16 sm:h-20 sm:w-20')} />
      <span className="pn-sky absolute inset-0 overflow-hidden">
      {[0, 1, 2].map((i) => (
        <svg key={i} viewBox="0 0 95 42" className="pn-cloud absolute" style={{ '--i': i, top: `${8 + i * 17}%`, width: `${(large ? 9 : 6) - i * 1.4}rem` } as CSSProperties}>
          <path d={CLOUD} fill="#fff" />
        </svg>
      ))}
      </span>
      {(section === 'lessons' || section === 'students' || section === 'home') && (
        <span className="max-sm:hidden">
          <Kite fill="#ffd465" className={large ? 'top-[8%] right-[35%] w-11' : 'top-[4%] right-[42%] w-7'} />
          <Kite fill="#ff5f8f" className={large ? 'top-[26%] right-[42%] w-8 max-xl:hidden [animation-delay:-2s]' : 'top-[24%] right-[47%] w-5 [animation-delay:-2s]'} />
        </span>
      )}
      {!skyOnly && (
      <>
      <svg
        viewBox="0 0 940 200"
        preserveAspectRatio="xMaxYMax meet"
        className={cn('pn absolute right-0 bottom-14', wide ? 'w-full max-lg:opacity-60' : large ? 'h-[62%] max-w-[56%] max-sm:hidden' : 'h-[68%] max-w-[60%] max-sm:opacity-45')}
      >
        <path className="pn-hill" d="M0 200c80-46 150-34 230-62s150-10 220-40 150 6 230-18 180 10 260 4V200Z" />
        {VIEWS[section]}
      </svg>
      <span className="pn-ground absolute inset-x-0 bottom-0 h-14" />
      </>
      )}
    </div>
  )
}
