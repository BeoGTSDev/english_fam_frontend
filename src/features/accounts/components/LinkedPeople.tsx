import { useCallback, useState, type ReactNode } from 'react'
import { useCommand } from '../../../shared/hooks/useCommand'
import { useLoad } from '../../../shared/hooks/useLoad'
import { EditRow, RowForm, useOpenRow } from '../../../shared/ui/EditRow'
import { Confirm } from '../../../shared/ui/Confirm'
import { Row } from '../../../shared/ui/List'
import { Select } from '../../../shared/ui/Select'
import {
  Alert,
  Avatar,
  Button,
  buttonClass,
  givenName,
  LoadFailed,
} from '../../../shared/ui/ui'
import { errorMessage, type AccountsCopy } from '../accounts.copy'
import {
  distinctName,
  type Account,
  type AccountWithDetails,
  type Assignment,
  type Relationship,
} from '../accounts.types'
import type { AccountsApi } from '../api/accounts-api'
import { HouseholdDialog } from './HouseholdDialog'
import { RelationField, type ChosenRelation } from './PersonFields'

const relationRow = (item: Assignment) => `relation-${item.assignment_id}`

/** How two people are related, and who the other one is when that is still open. */
function LinkForm({
  people = [],
  choosePerson,
  relation = null,
  busy,
  error,
  onSave,
  other,
  c,
}: {
  people?: Account[]
  choosePerson?: string
  relation?: Relationship | null
  busy: boolean
  error: string
  onSave: (relation: ChosenRelation, person?: Account) => Promise<void> | void
  other?: ReactNode
  c: AccountsCopy
}) {
  const [person, setPerson] = useState('')
  const [chosen, setChosen] = useState<ChosenRelation>({
    relationship: relation?.relationship ?? '',
    relationship_note: relation?.relationship_note ?? '',
  })
  return (
    <RowForm
      busy={busy}
      error={error}
      other={other}
      onSubmit={() =>
        void onSave(
          chosen,
          people.find((item) => item.profile_id === person),
        )
      }
    >
      {choosePerson && (
        <Select
          label={choosePerson}
          placeholder="—"
          options={people.map((item) => ({
            value: item.profile_id,
            text: distinctName(item, people),
          }))}
          value={person}
          onChange={setPerson}
        />
      )}
      <RelationField value={chosen} onChange={setChosen} c={c} />
    </RowForm>
  )
}

/** The guardians of a student, or the students of a guardian. */
export function LinkedPeople({
  api,
  account,
  onChanged,
  c,
}: {
  api: AccountsApi
  account: AccountWithDetails
  onChanged: () => void
  c: AccountsCopy
}) {
  const isStudent = account.role === 'STUDENT'
  const command = useCommand((error) => errorMessage(error, c))
  const people = useLoad(
    'accounts',
    useCallback((signal: AbortSignal) => api.list(signal), [api]),
  )
  const { open: asking, show: setAsking } = useOpenRow()
  const [problem, setProblem] = useState('')
  const other = (item: Assignment) =>
    isStudent
      ? { id: item.guardian_id, name: item.guardian_name }
      : { id: item.student_id, name: item.student_name }
  const isOpen = (item: Assignment) =>
    asking === relationRow(item) || asking === item.assignment_id
  const linked = new Set(account.assignments.map((item) => other(item).id))
  const available =
    people.value?.filter(
      (item) =>
        item.role === (isStudent ? 'GUARDIAN' : 'STUDENT') &&
        item.account_status === 'ACTIVE' &&
        !linked.has(item.profile_id),
    ) ?? []

  /** Links somebody, or changes how a linked person is related. */
  const save = async (
    work: string,
    chosen: ChosenRelation,
    send: (relation: Relationship, key: string) => Promise<unknown>,
  ) => {
    if (!chosen.relationship) {
      setProblem(c.needRelation)
      return false
    }
    setProblem('')
    const relation = {
      relationship: chosen.relationship,
      relationship_note: chosen.relationship_note.trim() || null,
    }
    const done = await command.run(
      work,
      relation,
      (key) => send(relation, key),
      '',
    )
    if (done) onChanged()
    return done
  }
  const unlink = async (item: Assignment) => {
    const done = await command.run(
      'unlink',
      item.assignment_id,
      (key) => api.revoke(item.assignment_id, key),
      '',
    )
    if (!done) return
    setAsking('')
    onChanged()
  }
  const [household, setHousehold] = useState(false)
  return (
    <>
      <Row
        detail
        title={c.household}
        note={
          account.household?.name ?? (
            <span className="font-normal text-ink-soft">{c.noHousehold}</span>
          )
        }
        label={`${account.household ? c.edit : c.choose}: ${c.household}`}
        disabled={Boolean(asking) || !people.value}
        onClick={
          account.account_status === 'DISABLED'
            ? undefined
            : () => setHousehold(true)
        }
      />
      {household && (
        <HouseholdDialog
          api={api}
          accounts={people.value ?? []}
          household={account.household}
          first={account.household ? undefined : account.profile_id}
          onDone={() => {
            setHousehold(false)
            people.reload()
            onChanged()
          }}
          onClose={() => setHousehold(false)}
          c={c}
        />
      )}
      {account.assignments.map((item) => (
        <Row
          key={item.assignment_id}
          lead={<Avatar name={other(item).name} />}
          note={
            item.relation
              ? c.relationOf(
                  item.relation.relationship_note ??
                    c.relationName[item.relation.relationship],
                  givenName(item.student_name),
                )
              : c.noRelation
          }
          title={other(item).name}
          label={`${item.relation ? c.edit : c.choose}: ${c.relation}, ${other(item).name}`}
          expanded={isOpen(item)}
          disabled={Boolean(asking) && !isOpen(item)}
          onClick={() => {
            setProblem('')
            setAsking(isOpen(item) ? '' : relationRow(item))
          }}
        >
          {isOpen(item) &&
            (asking === item.assignment_id ? (
              <Confirm
                danger
                yes={c.unlink}
                no={c.cancel}
                busy={command.busy}
                question={c.confirmUnlink(
                  item.guardian_name,
                  item.student_name,
                )}
                onConfirm={() => void unlink(item)}
                onCancel={() => setAsking('')}
              />
            ) : (
              <div className="space-y-4">
                <a
                  href={`#/account/${other(item).id}`}
                  className={buttonClass('soft')}
                >
                  {c.openAccount}
                </a>
                <LinkForm
                  relation={item.relation}
                  busy={command.busy}
                  error={problem || command.error}
                  onSave={async (relation) => {
                    if (
                      await save(item.assignment_id, relation, (input, key) =>
                        api.relate(item.assignment_id, input, key),
                      )
                    )
                      setAsking('')
                  }}
                  other={
                    !item.sameHousehold && (
                      <Button
                        kind="softDanger"
                        disabled={command.busy}
                        aria-label={`${c.unlink}: ${other(item).name}`}
                        onClick={() => setAsking(item.assignment_id)}
                      >
                        {c.unlink}
                      </Button>
                    )
                  }
                  c={c}
                />
              </div>
            ))}
        </Row>
      ))}
      {!account.assignments.length && (
        <li className="px-4 py-3 text-ink-soft">
          {isStudent ? c.noneGuardians : c.noneStudents}
          {account.account_status !== 'ACTIVE' && ` ${c.linkWhenActive}`}
        </li>
      )}
      {account.account_status === 'ACTIVE' && (
        <EditRow label={isStudent ? c.addGuardian : c.addStudent}>
          {(close) =>
            people.failed ? (
              <LoadFailed
                message={c.errors.load}
                retry={c.retry}
                onRetry={people.reload}
              />
            ) : !people.value ? (
              <p className="text-ink-soft">{c.loading}</p>
            ) : available.length ? (
              <LinkForm
                people={available}
                choosePerson={isStudent ? c.chooseGuardian : c.chooseStudent}
                busy={command.busy}
                error={problem || command.error}
                onSave={async (relation, person) => {
                  if (!person) return setProblem(c.needPerson)
                  const pair = isStudent
                    ? {
                        guardian_id: person.profile_id,
                        student_id: account.profile_id,
                      }
                    : {
                        guardian_id: account.profile_id,
                        student_id: person.profile_id,
                      }
                  if (
                    await save(person.profile_id, relation, (input, key) =>
                      api.assign({ ...pair, ...input }, key),
                    )
                  )
                    close(`${c.linkSaved} ${person.display_name}.`)
                }}
                c={c}
              />
            ) : (
              <p className="text-ink-soft">
                {isStudent ? c.noGuardians : c.noStudents}
              </p>
            )
          }
        </EditRow>
      )}
      {command.error && !asking && (
        <li className="px-4 py-3">
          <Alert tone="danger">{command.error}</Alert>
        </li>
      )}
    </>
  )
}
