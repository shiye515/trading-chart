import type { DrawingObject } from './types.js'

export const MAX_DRAWING_HISTORY_ENTRIES = 50

export interface DrawingHistorySnapshot {
  objects: readonly DrawingObject[]
  selectedId: string | null
}

export interface DrawingHistory {
  past: readonly DrawingHistorySnapshot[]
  future: readonly DrawingHistorySnapshot[]
}

export function createDrawingHistory(): DrawingHistory {
  return { past: [], future: [] }
}

/** Add one pre-change snapshot and start a new branch after Undo. */
export function recordDrawingHistory(
  history: DrawingHistory,
  snapshot: DrawingHistorySnapshot,
): DrawingHistory {
  return {
    past: [...history.past, cloneSnapshot(snapshot)].slice(
      -MAX_DRAWING_HISTORY_ENTRIES,
    ),
    future: [],
  }
}

/** Move one snapshot from Undo to Redo without changing the current state. */
export function undoDrawingHistory(
  history: DrawingHistory,
  current: DrawingHistorySnapshot,
): { history: DrawingHistory; snapshot: DrawingHistorySnapshot | null } {
  const snapshot = history.past.at(-1)
  if (!snapshot) return { history, snapshot: null }
  return {
    history: {
      past: history.past.slice(0, -1),
      future: [...history.future, cloneSnapshot(current)].slice(
        -MAX_DRAWING_HISTORY_ENTRIES,
      ),
    },
    snapshot: cloneSnapshot(snapshot),
  }
}

/** Move one snapshot from Redo back to Undo without changing the current state. */
export function redoDrawingHistory(
  history: DrawingHistory,
  current: DrawingHistorySnapshot,
): { history: DrawingHistory; snapshot: DrawingHistorySnapshot | null } {
  const snapshot = history.future.at(-1)
  if (!snapshot) return { history, snapshot: null }
  return {
    history: {
      past: [...history.past, cloneSnapshot(current)].slice(
        -MAX_DRAWING_HISTORY_ENTRIES,
      ),
      future: history.future.slice(0, -1),
    },
    snapshot: cloneSnapshot(snapshot),
  }
}

function cloneSnapshot(
  snapshot: DrawingHistorySnapshot,
): DrawingHistorySnapshot {
  return {
    selectedId: snapshot.selectedId,
    objects: snapshot.objects.map((object) => ({
      ...object,
      anchors: object.anchors.map((anchor) => ({ ...anchor })),
      style: { ...object.style },
      ...(object.fibLevels
        ? { fibLevels: object.fibLevels.map((level) => ({ ...level })) }
        : {}),
    })),
  }
}
