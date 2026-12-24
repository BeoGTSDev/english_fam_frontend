import { useMemo, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useCommand } from '../../../shared/hooks/useCommand'
import { Alert, Button } from '../../../shared/ui/ui'
import { errorMessage, type AccountsCopy } from '../accounts.copy'
import type { SchoolGrade } from '../../../shared/i18n/school-grade'
import type { Gender, OwnDetails } from '../accounts.types'
import { createAccountsApi } from '../api/accounts-api'
import { AddressField } from './AddressField'
import { BirthField, GenderField, GradeField } from './PersonFields'

/** Asked once, at the first sign-in. A chosen grade is not asked again. */
export function OwnDetailsForm({
  request,
  details,
  onSaved,
  c,
}: {
  request: AuthorizedApiRequest
  details: OwnDetails
  onSaved: () => void
  c: AccountsCopy
}) {
  const api = useMemo(() => createAccountsApi(request), [request])
  const command = useCommand((error) => errorMessage(error, c))
  const asksGrade = details.missing.includes('school_grade')
  const [date_of_birth, setBirth] = useState<string | null>(
    details.date_of_birth ?? '',
  )
  const [gender, setGender] = useState<Gender | ''>(details.gender ?? '')
  const [address, setAddress] = useState(details.address ?? '')
  const [grade, setGrade] = useState<SchoolGrade | ''>('')
  const [problem, setProblem] = useState('')
  const save = async () => {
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
      <BirthField value={date_of_birth} onChange={setBirth} c={c} />
      <GenderField value={gender} onChange={setGender} c={c} />
      {asksGrade && <GradeField value={grade} onChange={setGrade} c={c} />}
      <AddressField api={api} value={address} onChange={setAddress} c={c} />
      {(problem || command.error) && (
        <Alert tone="danger">{problem || command.error}</Alert>
      )}
      <Button type="submit" className="w-full" disabled={command.busy}>
        {command.busy ? c.working : c.start}
      </Button>
    </form>
  )
}
