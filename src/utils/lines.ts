/** One line of a list being written (LinesField); the id keeps its place while lines are sorted. */
export interface Line {
  id: string
  text: string
}

let lastId = 0
export const toLine = (text = ''): Line => ({ id: `line-${++lastId}`, text })

/** The texts worth saving */
export const fromLines = (lines: Line[]) => lines.map((l) => l.text.trim()).filter(Boolean)
