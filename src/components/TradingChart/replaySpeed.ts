export const REPLAY_SPEEDS = [0.25, 0.5, 1, 2, 4, 8] as const
export type ReplaySpeed = (typeof REPLAY_SPEEDS)[number]
export const DEFAULT_REPLAY_SPEED: ReplaySpeed = 1

/** Milliseconds between replay bars; invalid runtime values fall back to 1×. */
export function replayDelayMs(speed: number): number {
  const validSpeed = REPLAY_SPEEDS.find((value) => value === speed)
  return Math.round(1000 / (validSpeed ?? DEFAULT_REPLAY_SPEED))
}
