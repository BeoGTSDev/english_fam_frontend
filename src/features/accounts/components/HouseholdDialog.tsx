import { useState } from 'react'
import { useCommand } from '../../../shared/hooks/useCommand'
import { Confirm } from '../../../shared/ui/Confirm'
import { Dialog } from '../../../shared/ui/Dialog'
import { CheckRow, Groups } from '../../../shared/ui/List'
import { Alert, Button, Field, fieldClass } from '../../../shared/ui/ui'
import { errorMessage, type AccountsCopy } from '../accounts.copy'
import { distinctName, type Account } from '../accounts.types'
import type { AccountsApi } from '../api/accounts-api'

/** Who lives together. Leaving ends the links with the others, so it asks first. */
export function HouseholdDialog({
  api,
  accounts,
  household,
  first,
  onDone,
  onClose,
  c,
}: {
  api: Pick<AccountsApi, 'saveHousehold'>
  accounts: readonly Account[]
  /** Null for a new one. */
  household: Account['household']
  /** Somebody who is chosen from the start. */
  first?: string
  onDone: () => void
  onClose: () => void
  c: AccountsCopy
}) {
  const people = (['GUARDIAN', 'STUDENT'] as const).flatMap((role) =>
    accounts.filter(
      (item) =>
        item.role === role &&
        item.account_status !== 'DISABLED' &&
        (!item.household || item.household.id === household?.id),
    ),
  )
  const before = people.filter((item) => item.household)
  const [name, setName] = useState(household?.name ?? '')
  const [chosen, setChosen] = useState([
    ...before.map((item) => item.profile_id),
    ...(first ? [first] : []),
  ])
  const [asking, setAsking] = useState<'leave' | 'remove' | null>(null)
  const command = useCommand((error) => errorMessage(error, c))
  const leaving = before.filter((item) => !chosen.includes(item.profile_id))
  const save = async (member_ids: string[]) => {
    const input = { name: name.trim().replace(/\s+/g, ' '), member_ids }
    const done = await command.run(
      'household',
      input,
      (key) => api.saveHousehold(household?.id ?? null, input, key),
      '',
    )
    if (done) onDone()
    else setAsking(null)
  }
  const form = 'household'
  return (
    <Dialog
      title={household ? c.editHousehold : c.createHousehold}
      closeLabel={c.closeForm}
      onClose={onClose}
      footer={
        asking ? (
          <Confirm
            danger
            question={
              asking === 'remove'
                ? c.removeHouseholdEffect
                : c.leaving(leaving.map((item) => item.display_name).join(', '))
            }
            yes={asking === 'remove' ? c.removeHousehold : c.leave}
            no={c.cancel}
            busy={command.busy}
            onConfirm={() => void save(asking === 'remove' ? [] : chosen)}
            onCancel={() => setAsking(null)}
          />
        ) : (
          <Button
            type="submit"
            form={form}
            className="w-full"
            disabled={command.busy || !chosen.length}
          >
            {c.save}
          </Button>
        )
      }
    >
      <form
        id={form}
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault()
          if (leaving.length) setAsking('leave')
          else void save(chosen)
        }}
      >
        {command.error && <Alert tone="danger">{command.error}</Alert>}
        <Field label={c.householdName} hint={c.householdAbout}>
          <input
            className={fieldClass}
            required
            pattern=".*\S.*"
            maxLength={80}
            placeholder={c.householdExample}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </Field>
        {people.length ? (
          <Groups items={people} by={(item) => c[item.role]}>
            {(item) => (
              <CheckRow
                key={item.profile_id}
                title={distinctName(item, people)}
                note={item.school_grade && c.gradeName(item.school_grade)}
                checked={chosen.includes(item.profile_id)}
                disabled={command.busy}
                onChange={(checked) => {
                  setAsking(null)
                  setChosen(
                    checked
                      ? [...chosen, item.profile_id]
                      : chosen.filter((id) => id !== item.profile_id),
                  )
                }}
              />
            )}
          </Groups>
        ) : (
          <p className="text-ink-soft">{c.nobodyFree}</p>
        )}
        {household && (
          <Button
            kind="softDanger"
            disabled={command.busy}
            onClick={() => setAsking('remove')}
          >
            {c.removeHousehold}
          </Button>
        )}
      </form>
    </Dialog>
  )
}
