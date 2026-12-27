import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import {
  count,
  list,
  listeningScript,
  nullable,
  oneOf,
  record,
  text,
} from '../../../shared/api/parse'
import {
  givenAnswer,
  openPrompt,
  type GivenAnswer,
} from '../../../shared/question/answer'
import { figureOf } from '../../../shared/ui/Figure'

/** What a browser shares, and still pictures for when no direct video comes about. */
export type Sharing = {
  camera_on: boolean
  screen_on: boolean
  second_screen: boolean
  camera: string | null
  screen: string | null
  offers: { viewer: string; sdp: string }[]
  at_question: number | null
}
export type PaperAnswer = {
  id: string
  response: GivenAnswer | null
  later: boolean
  plays: number
}
const session = (value: unknown) => {
  const r = record(value)
  return {
    id: text(r.id),
    name: text(r.name),
    opens_at: text(r.opens_at),
    last_entry_at: text(r.last_entry_at),
    duration_minutes: count(r.duration_minutes),
    student_id: text(r.student_id),
    student_name: text(r.student_name),
    running: r.running === true,
    server_time: text(r.server_time),
  }
}
export type PlannedTest = ReturnType<typeof session>
const question = (value: unknown) => {
  const r = record(value)
  const prompt = record(r.prompt)
  return {
    id: text(r.id),
    domain: text(r.domain),
    text: text(prompt.text),
    listen: listeningScript(prompt),
    open: openPrompt(prompt),
    /** Questions of one group share a screen, and what stands beside them. */
    group: prompt.group === undefined ? null : text(prompt.group),
    figure: figureOf(prompt.figure),
    options: list(r.options).map((option) => {
      const o = record(option)
      return { key: text(o.option_key), text: text(o.text) }
    }),
  }
}
export type PaperQuestion = ReturnType<typeof question>
const paper = (value: unknown) => {
  const r = record(value)
  return {
    session_id: text(r.session_id),
    name: text(r.name),
    expires_at: text(r.expires_at),
    server_time: text(r.server_time),
    questions: list(r.questions).map(question),
    answers: list(r.answers).map((item): PaperAnswer => {
      const a = record(item)
      return {
        id: text(a.id),
        response: nullable(a.response, givenAnswer),
        later: a.later === true,
        plays: count(a.plays),
      }
    }),
  }
}
export type Paper = ReturnType<typeof paper>

/** The planned tests, from the student's or parent's side. */
export function createTestApi(
  request: AuthorizedApiRequest,
  signal?: AbortSignal,
) {
  const send = async (path: string, body?: unknown) =>
    record(
      record(
        await request<unknown>(
          `test-sessions${path}`,
          body === undefined
            ? { signal, cache: 'no-store' }
            : {
                method: 'POST',
                signal,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
              },
        ),
      ).data,
    )
  return {
    upcoming: async () => list((await send('')).items).map(session),
    paper: async () => paper(await send('/paper')),
    answer: async (answer: PaperAnswer) =>
      void (await send('/answers', answer)),
    share: async (sharing: Sharing) => {
      const r = await send('/share', sharing)
      return {
        state: oneOf(r.state, ['OK', 'NONE', 'OTHER_COMPUTER', 'LOCKED_OUT']),
        running: nullable(r.exam_session_id, text),
        expires_at: nullable(r.expires_at, text),
        server_time: nullable(r.server_time, text),
        viewers: list(r.viewers).map((item) => {
          const v = record(item)
          return {
            viewer: text(v.viewer),
            answer: nullable(v.answer, text),
            pictures: v.pictures === true,
          }
        }),
      }
    },
    /** Sends one minute of video or voice straight to the private storage. */
    record: async (kind: 'CAMERA' | 'SCREEN' | 'VOICE', piece: Blob) => {
      const type = piece.type.split(';')[0]!
      const { url } = await send('/recordings', {
        kind,
        type,
        bytes: piece.size,
      })
      // Without an address there is no room left; the test goes on.
      if (typeof url === 'string')
        await fetch(url, {
          method: 'PUT',
          headers: { 'Content-Type': type },
          body: piece,
          signal,
        })
    },
  }
}
export type SharingAnswer = Awaited<
  ReturnType<ReturnType<typeof createTestApi>['share']>
>
