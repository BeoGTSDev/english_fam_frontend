import { AppError } from '../errors/app-error'

export const approvalKinds = [
  'question',
  'lesson',
  'task',
  'word',
  'story',
] as const
export type ApprovalKind = (typeof approvalKinds)[number]
type Send = (ids: string[], key: string) => Promise<unknown>
type Group = { ids: string[]; key: string; send: Send; tries: number }

export type ApprovalState = {
  /** Handed to the queue and not refused: pages stop offering these. */
  sent: ReadonlySet<string>
  /** Confirmed by the server. */
  done: ReadonlySet<string>
  /** Counts of the current job; every number is confirmed by the server. */
  total: number
  finished: number
  failed: number
  running: boolean
  /** A single approval shows no progress, only a refusal. */
  quiet: boolean
}

const idle: ApprovalState = {
  sent: new Set(),
  done: new Set(),
  total: 0,
  finished: 0,
  failed: 0,
  running: false,
  quiet: true,
}
const lanes = 4
const mostTries = 3
const newGroup = (ids: string[], send: Send): Group => ({
  ids,
  key: crypto.randomUUID(),
  send,
  tries: 0,
})
const pause = (milliseconds: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, milliseconds))

const isRefusal = (error: unknown) =>
  error instanceof AppError &&
  ['conflict', 'validation', 'not-found'].includes(error.kind) &&
  error.code !== 'REQUEST_IN_PROGRESS'
const isFinal = (error: unknown) =>
  error instanceof AppError &&
  ['unauthenticated', 'forbidden', 'configuration'].includes(error.kind)

/**
 * Approves in small groups, a few at a time, so the count that is shown is what
 * the server has really finished. Each group is approved as a whole or not at
 * all. A refused group is halved until the wrong item stands alone, so it cannot
 * hold back the others.
 */
export function createApprovalQueue(wait: typeof pause = pause) {
  const states = new Map<ApprovalKind, ApprovalState>()
  const waiting = new Map<ApprovalKind, Group[]>()
  const refused = new Map<ApprovalKind, Group[]>()
  const active = new Map<ApprovalKind, number>()
  const listeners = new Set<() => void>()

  const read = (kind: ApprovalKind) => states.get(kind) ?? idle
  const change = (kind: ApprovalKind, next: Partial<ApprovalState>) => {
    states.set(kind, { ...read(kind), ...next })
    listeners.forEach((listener) => listener())
  }
  const refuse = (kind: ApprovalKind, group: Group) => {
    refused.set(kind, [...(refused.get(kind) ?? []), { ...group, tries: 0 }])
    const sent = new Set(read(kind).sent)
    group.ids.forEach((id) => sent.delete(id))
    change(kind, { sent, failed: read(kind).failed + group.ids.length })
  }

  const process = async (kind: ApprovalKind, group: Group) => {
    try {
      await group.send(group.ids, group.key)
      const state = read(kind)
      change(kind, {
        done: new Set([...state.done, ...group.ids]),
        finished: state.finished + group.ids.length,
      })
    } catch (error) {
      const queue = waiting.get(kind)!
      if (isFinal(error)) {
        for (const left of [group, ...queue.splice(0)]) refuse(kind, left)
      } else if (isRefusal(error)) {
        const half = Math.floor(group.ids.length / 2)
        if (half === 0) refuse(kind, group)
        else
          queue.unshift(
            newGroup(group.ids.slice(0, half), group.send),
            newGroup(group.ids.slice(half), group.send),
          )
      } else if (group.tries + 1 < mostTries) {
        // The outcome is unknown. The same key cannot approve anything twice.
        await wait(1000 * 2 ** group.tries)
        queue.push({ ...group, tries: group.tries + 1 })
      } else refuse(kind, group)
    }
  }
  const lane = async (kind: ApprovalKind) => {
    active.set(kind, (active.get(kind) ?? 0) + 1)
    for (;;) {
      const group = waiting.get(kind)!.shift()
      if (!group) break
      await process(kind, group)
    }
    active.set(kind, active.get(kind)! - 1)
    if (active.get(kind) === 0) change(kind, { running: false })
  }
  const start = (kind: ApprovalKind, groups: Group[], quiet: boolean) => {
    const before = read(kind)
    const count = groups.reduce((sum, group) => sum + group.ids.length, 0)
    waiting.set(kind, [...(waiting.get(kind) ?? []), ...groups])
    const sent = new Set(before.sent)
    groups.forEach((group) => group.ids.forEach((id) => sent.add(id)))
    change(kind, {
      sent,
      running: true,
      total: (before.running ? before.total : 0) + count,
      finished: before.running ? before.finished : 0,
      quiet: quiet && (before.quiet || !before.running),
    })
    while ((active.get(kind) ?? 0) < lanes && waiting.get(kind)!.length)
      void lane(kind)
  }

  return {
    read,
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    approve(
      kind: ApprovalKind,
      ids: string[],
      send: Send,
      { size, quiet = false }: { size: number; quiet?: boolean },
    ) {
      const known = read(kind).sent
      const fresh = ids.filter((id) => !known.has(id))
      if (fresh.length === 0) return
      // What is approved again leaves the list of refusals.
      const chosen = new Set(fresh)
      const old = (refused.get(kind) ?? []).flatMap((group) => {
        const left = group.ids.filter((id) => !chosen.has(id))
        return left.length === group.ids.length
          ? [group]
          : left.length
            ? [newGroup(left, group.send)]
            : []
      })
      refused.set(kind, old)
      const failed = old.reduce((sum, group) => sum + group.ids.length, 0)
      const state = read(kind)
      change(kind, { failed, total: state.total - (state.failed - failed) })
      const groups: Group[] = []
      for (let from = 0; from < fresh.length; from += size)
        groups.push(newGroup(fresh.slice(from, from + size), send))
      start(kind, groups, quiet)
    },
    /** Tries only what was refused, with the same keys as before. */
    retry(kind: ApprovalKind) {
      const groups = refused.get(kind) ?? []
      if (groups.length === 0 || read(kind).running) return
      refused.set(kind, [])
      change(kind, { failed: 0 })
      start(kind, groups, false)
    },
    dismiss(kind: ApprovalKind) {
      if (read(kind).running) return
      refused.set(kind, [])
      change(kind, { failed: 0, total: 0, finished: 0 })
    },
  }
}
export type ApprovalQueue = ReturnType<typeof createApprovalQueue>
