import { useCallback, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useLoad } from '../../../shared/hooks/useLoad'
import { List, Row } from '../../../shared/ui/List'
import { Segmented } from '../../../shared/ui/Segmented'
import { StartCard } from '../../../shared/ui/StartCard'
import {
  Button,
  Card,
  EmptyState,
  LoadFailed,
  Loading,
  PageHeader,
} from '../../../shared/ui/ui'
import { createWordsApi } from '../api/words-api'
import { WordLine } from '../components/WordLine'
import { wordsCopy } from '../words.copy'
import { games, type LearnedWord } from '../words.types'

/** From this stage on, a word was remembered after a pause of two weeks. */
const knownFrom = 5
const firstShown = 12
type Group = 'learning' | 'fresh' | 'known'
const groupOf = ({ stage }: LearnedWord): Group =>
  stage === null ? 'fresh' : stage >= knownFrom ? 'known' : 'learning'

export function WordsPage({
  request,
  locale,
}: {
  request: AuthorizedApiRequest
  locale: string
}) {
  const c = wordsCopy(locale)
  const load = useLoad(
    'words',
    useCallback(
      (signal: AbortSignal) => createWordsApi(request, signal).list(),
      [request],
    ),
  )
  const [chosen, setChosen] = useState<Group | null>(null)
  const [showAll, setShowAll] = useState(false)
  const value = load.value
  if (!value || !value.words.length)
    return (
      <div className="space-y-6">
        <PageHeader title={c.title} />
        {load.failed ? (
          <LoadFailed
            message={c.failed}
            retry={c.retry}
            onRetry={load.reload}
          />
        ) : value === undefined ? (
          <Loading label={c.loading} />
        ) : (
          <EmptyState icon="letters" title={value ? c.none : c.early}>
            {value && c.noneText}
            <div>
              <Button
                className="mt-4"
                onClick={() => {
                  window.location.hash = value ? '/path' : '/home'
                }}
              >
                {value ? c.noneLink : c.earlyLink}
              </Button>
            </div>
          </EmptyState>
        )}
      </div>
    )

  const groups: Record<Group, LearnedWord[]> = {
    learning: [],
    fresh: [],
    known: [],
  }
  for (const word of value.words) groups[groupOf(word)].push(word)
  const group = chosen ?? (groups.learning.length ? 'learning' : 'fresh')
  return (
    <div className="space-y-6">
      <PageHeader title={c.title} />
      {value.due ? (
        <StartCard
          title={c.due(value.due)}
          text={c.dueText}
          action={c.start}
          href="#/word-practice"
        />
      ) : (
        <Card className="p-4">
          <p className="font-bold">{c.done}</p>
          <p className="text-sm text-ink-soft">{c.doneText}</p>
        </Card>
      )}
      <section className="space-y-3">
        <h3 className="text-lg font-semibold">{c.gamesTitle}</h3>
        <List>
          {games.map((game) => (
            <Row
              key={game}
              title={c.games[game][0]}
              note={c.games[game][1]}
              href={`#/word-game/${game}`}
            />
          ))}
        </List>
      </section>
      <section className="space-y-3">
        <h3 className="text-lg font-semibold">{c.mine}</h3>
        <Segmented
          hideLabel
          label={c.mine}
          options={(['learning', 'fresh', 'known'] as const).map((name) => ({
            value: name,
            text: `${c.groups[name]} · ${groups[name].length}`,
          }))}
          value={group}
          onChange={setChosen}
        />
        {groups[group].length ? (
          <List>
            {groups[group]
              .slice(0, showAll ? undefined : firstShown)
              .map((word) => (
                <WordLine key={word.id} word={word} c={c} />
              ))}
          </List>
        ) : (
          <p className="px-1 text-ink-soft">{c.empty[group]}</p>
        )}
        {!showAll && groups[group].length > firstShown && (
          <Button kind="secondary" onClick={() => setShowAll(true)}>
            {c.showAll(groups[group].length)}
          </Button>
        )}
      </section>
    </div>
  )
}
