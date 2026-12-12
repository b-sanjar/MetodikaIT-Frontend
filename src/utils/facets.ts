import type { Shades } from './gamification'

type Point = [x: number, y: number]

// The light falls from the upper left.
const LIGHT = (-120 * Math.PI) / 180

export const polar = (c: number, r: number, deg: number): Point => {
  const a = ((deg - 90) * Math.PI) / 180
  return [c + r * Math.cos(a), c + r * Math.sin(a)]
}

export const toPoints = (points: Point[]) => points.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ')

export function mix(a: string, b: string, t: number): string {
  const channel = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16)
  return `rgb(${[0, 1, 2].map((i) => Math.round(channel(a, i) + (channel(b, i) - channel(a, i)) * t)).join(' ')})`
}

/** The colour of a facet that faces `deg` (0 is up, clockwise). */
export function facetColor([light, base, dark]: Shades, deg: number): string {
  const lit = Math.cos(((deg - 90) * Math.PI) / 180 - LIGHT)
  return lit > 0 ? mix(base, light, lit) : mix(base, dark, -lit)
}

/** An eight-pointed star cut into sixteen facets, like the stars of the girih pattern. */
export function starFacets(c: number, outer: number, inner: number, shades: Shades) {
  return Array.from({ length: 16 }, (_, i) => {
    const tip = Math.ceil(i / 2) * 45
    const notch = Math.floor(i / 2) * 45 + 22.5
    return {
      points: toPoints([[c, c], polar(c, outer, tip), polar(c, inner, notch)]),
      fill: facetColor(shades, tip + (notch > tip ? 70 : -70)),
    }
  })
}
