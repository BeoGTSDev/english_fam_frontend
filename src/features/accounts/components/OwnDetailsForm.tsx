import { useMemo, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useCommand } from '../../../shared/hooks/useCommand'
import { Alert, Button } from '../../../shared/ui/ui'
import { errorMessage, type AccountsCopy } from '../accounts.copy'
import type { OwnDetails, SchoolGrade } from '../accounts.types'
import { createAccountsApi } from '../api/accounts-api'
import { GradeField, PersonFields, type PersonValues } from './PersonFields'

/** The signed-in person's own details. A chosen grade is not asked again. */
export function OwnDetailsForm({
  request,
  details,
  asksGrade,
  submit,
  onSaved,
  onCancel,
  c,
}: {
  request: AuthorizedApiRequest
  details: OwnDetails
  asksGrade: boolean
  submit: string
  onSaved: () => void
  onCancel?: () => void
  c: AccountsCopy
}) {
  const api = useMemo(() => createAccountsApi(request), [request])
  const command = useCommand((error) => errorMessage(error, c))
  const [person, setPerson] = useState<PersonValues>({
    date_of_birth: details.date_of_birth ?? '',
    gender: details.gender ?? '',
    address: details.address ?? '',
  })
  const [grade, setGrade] = useState<SchoolGrade | ''>('')
  const [problem, setProblem] = useState('')
  const save = async () => {
    const { date_of_birth, gender, address } = person
    if (!date_of_birth) return setProblem(c.needBirth)
    if (!gender) return setProblem(c.needGender)
    if (asksGrade && !grade) return setProblem(c.needGrade)
    setProblem('')
    const input = {
      date_of_birth,
      gender,
      address: address.trim() || null,
      school_grade: grade || null,
    }
    if (
      await command.run(
        'own-details',
        input,
        (key) => api.saveOwnDetails(input, key),
        '',
      )
    )
      onSaved()
  }
  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault()
        void save()
      }}
    >
      <PersonFields
        values={person}
        onChange={(next) => setPerson((current) => ({ ...current, ...next }))}
        c={c}
      >
        {asksGrade && <GradeField value={grade} onChange={setGrade} c={c} />}
      </PersonFields>
      {(problem || command.error) && (
        <Alert tone="danger">{problem || command.error}</Alert>
      )}
      <div className="flex gap-3">
        {onCancel && (
          <Button
            kind="secondary"
            className="flex-1"
            disabled={command.busy}
            onClick={onCancel}
          >
            {c.cancel}
          </Button>
        )}
        <Button type="submit" className="flex-1" disabled={command.busy}>
          {command.busy ? c.working : submit}
        </Button>
      </div>
    </form>
  )
}
