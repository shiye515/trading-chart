/** Keeps the current formatted price first and appends an optional plain-text note. */
export function priceNoteTextFor(priceLabel: string, note: string): string {
  const cleanedNote = note.trim()
  return cleanedNote ? `${priceLabel}\n${cleanedNote}` : priceLabel
}
