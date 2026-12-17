export const TEXT_ANNOTATION_FONT = '13px monospace'
export const TEXT_ANNOTATION_PADDING = 6
export const TEXT_ANNOTATION_LINE_HEIGHT = 18
export const TEXT_ANNOTATION_MAX_WIDTH = 240

const CHARACTER_WIDTH = 8
const MAX_LINE_LENGTH = Math.floor(
  (TEXT_ANNOTATION_MAX_WIDTH - TEXT_ANNOTATION_PADDING * 2) / CHARACTER_WIDTH,
)

export interface TextAnnotationLayout {
  lines: readonly string[]
  width: number
  height: number
}

function chunks(value: string): string[] {
  const output: string[] = []
  for (let offset = 0; offset < value.length; offset += MAX_LINE_LENGTH)
    output.push(value.slice(offset, offset + MAX_LINE_LENGTH))
  return output
}

/** Wraps literal text deterministically so drawing and hit testing share bounds. */
export function layoutTextAnnotation(text: string): TextAnnotationLayout {
  const lines: string[] = []
  const paragraphs = text.replace(/\r\n?/g, '\n').split('\n')
  for (const paragraph of paragraphs) {
    const words = paragraph.trim().split(/\s+/).filter(Boolean)
    if (words.length === 0) {
      lines.push('')
      continue
    }
    let line = ''
    for (const word of words) {
      if (word.length > MAX_LINE_LENGTH) {
        if (line) lines.push(line)
        const segments = chunks(word)
        lines.push(...segments.slice(0, -1))
        line = segments.at(-1) ?? ''
        continue
      }
      const joined = line ? `${line} ${word}` : word
      if (joined.length > MAX_LINE_LENGTH) {
        lines.push(line)
        line = word
      } else {
        line = joined
      }
    }
    if (line) lines.push(line)
  }
  if (lines.length === 0) lines.push('')
  const longest = Math.max(...lines.map((line) => line.length))
  return {
    lines,
    width: Math.min(
      TEXT_ANNOTATION_MAX_WIDTH,
      Math.max(40, longest * CHARACTER_WIDTH + TEXT_ANNOTATION_PADDING * 2),
    ),
    height:
      lines.length * TEXT_ANNOTATION_LINE_HEIGHT + TEXT_ANNOTATION_PADDING * 2,
  }
}

export function textAnnotationContains(
  x: number,
  y: number,
  origin: { x: number; y: number },
  layout: TextAnnotationLayout,
): boolean {
  return (
    x >= origin.x &&
    x <= origin.x + layout.width &&
    y >= origin.y &&
    y <= origin.y + layout.height
  )
}
