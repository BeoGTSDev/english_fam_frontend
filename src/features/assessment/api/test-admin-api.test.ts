import { expect, it } from 'vitest'
import { createTestAdminApi } from './test-admin-api'

const student = {
  student_id: 's',
  student_name: 'Synthetic',
  form_id: null,
  exam_session_id: 'e',
  status: 'FLAGGED_FOR_REVIEW',
  asked: 1,
  correct: 0,
  answered: 1,
  warnings: 0,
  domains: [],
  answers: [
    {
      version_id: 'v',
      option_key: null,
      words: '',
      correct: false,
      marks: null,
    },
  ],
}
it('opens a session with an "I don’t know" and an erased account in it', async () => {
  const api = createTestAdminApi((async () => ({
    data: {
      id: 'x',
      name: 'Synthetic',
      stage: 'published',
      opens_at: 'a',
      last_entry_at: 'b',
      duration_minutes: 75,
      rejoin_minutes: 10,
      form_rules: {
        kind: 'GRADE',
        counts: {},
        easier: 25,
        harder: 25,
        per_topic: 2,
      },
      forms: [],
      students: [student, { erased: true }],
      log: [],
    },
  })) as never)
  const session = await api.session('x')
  expect(session.students).toHaveLength(1)
  expect(session.students[0]!.answers[0]!.words).toBe('')
})
