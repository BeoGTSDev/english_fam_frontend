import { list, nullable, oneOf, record, text } from '../../shared/api/parse'
import type { LessonLine, LessonScreen, StepQuestion } from './content.types'

export const stepNames = [
  'warmup',
  'model',
  'idea',
  'practice',
  'own',
  'wrap',
] as const

const texts = (value: unknown) => (value === undefined ? [] : list(value))
const maybe = (value: unknown) => nullable(value, text)

const line = (value: unknown): LessonLine => {
  const row = record(value)
  return {
    who: maybe(row.who),
    en: text(row.en),
    vi: text(row.vi),
    picture: maybe(row.emoji),
    wrong: maybe(row.wrong),
    note: maybe(row.note_vi),
    paragraph: row.new_paragraph === true,
  }
}
const question = (value: unknown): StepQuestion => {
  const row = record(value)
  return {
    kind: oneOf(row.kind, ['choose', 'type', 'say']),
    text: text(row.prompt_vi),
    english: maybe(row.prompt_en),
    picture: maybe(row.emoji),
    listen: nullable(row.audio, (audio) => ({ text: text(audio), rate: 0.85 })),
    options: texts(row.options).map((value, index) => {
      const option = record(value)
      const picture = maybe(option.emoji)
      return {
        key: String(index),
        text: `${picture ? `${picture} ` : ''}${text(option.text)}`,
        right: option.right === true,
        why: maybe(option.why_vi),
      }
    }),
    answers: texts(row.answers).map(text),
    hint: maybe(row.hint_vi),
    why: text(row.why_vi),
  }
}

/** A lesson in the six-step form as screens, one small thing on each. */
export function lessonScreens(payload: unknown): LessonScreen[] {
  const steps = texts(record(payload).steps).map(record)
  const { parent_vi } = record(payload)
  const parent = parent_vi ? `Bố mẹ cùng học: ${text(parent_vi)}` : ''
  const model = steps.find((step) => step.type === 'model')
  const read = model?.form === 'text' ? list(model.lines).map(line) : []
  return steps.flatMap((row) => {
    const step = oneOf(row.type, stepNames)
    const screen = (parts: Partial<LessonScreen>): LessonScreen => ({
      step,
      title: null,
      text: null,
      lines: [],
      read: [],
      points: [],
      question: null,
      again: null,
      own: null,
      ...parts,
    })
    const ask = (value: unknown, parts: Partial<LessonScreen> = {}) =>
      screen({ question: question(value), ...parts })
    switch (step) {
      case 'warmup':
        return [
          screen({
            text: [text(row.goal_vi), parent].filter(Boolean).join('\n\n'),
          }),
          ...list(row.questions).map((item) => ask(item)),
        ]
      case 'model':
        return [
          screen({
            text: text(row.situation_vi),
            ...(read.length ? { read } : { lines: list(row.lines).map(line) }),
          }),
          ask(row.question, { read }),
        ]
      case 'idea': {
        const title = text(row.title_vi)
        const simpler = record(row.again)
        const again = ask(simpler.question, {
          title,
          text: text(simpler.explain_vi),
          lines: [line(simpler.example)],
        })
        return [
          screen({
            title,
            text: text(row.explain_vi),
            lines: list(row.examples).map(line),
          }),
          ...list(row.checks).map((item) => ask(item, { again })),
        ]
      }
      case 'practice':
        return [...list(row.guided), ...list(row.alone)].map((item) =>
          ask(item, { read }),
        )
      case 'own':
        return [
          screen({
            title: text(row.prompt_vi),
            points: texts(row.self_check_vi).map(text),
            own: {
              frame: text(row.frame_en),
              sample: text(row.sample_en),
              typed: row.answer_by === 'type',
            },
          }),
        ]
      case 'wrap':
        return [
          screen({ points: list(row.summary_vi).map(text) }),
          ...[row.question].flat().map((item) => ask(item)),
        ]
    }
  })
}
