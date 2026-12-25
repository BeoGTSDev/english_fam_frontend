import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { OptionList } from '../../../shared/ui/Select'
import { Field, fieldClass, Spinner } from '../../../shared/ui/ui'
import type { FoundAddress } from '../accounts.types'
import type { AccountsApi } from '../api/accounts-api'
import type { FieldProps } from './PersonFields'

/**
 * The free searches are limited: a pause longer than the time between two
 * letters, and enough letters after the house number, which finds nothing alone.
 */
const pauseMs = 400
const fewestLetters = 4

const whole = ({ name, area }: FoundAddress) =>
  area.startsWith(name) ? area : `${name}, ${area}`

/** The province is already in the line above when it kept its name. */
const formerly = ({ area, former_area }: FoundAddress) => {
  const province = area.split(', ').at(-1)
  const parts = former_area?.split(', ') ?? []
  return (parts.at(-1) === province ? parts.slice(0, -1) : parts).join(', ')
}

/** Any text is fine; places on the map are only suggested. */
export function AddressField({
  value,
  onChange,
  api,
  c,
  ...rest
}: FieldProps<string> & { api: Pick<AccountsApi, 'searchAddress'> }) {
  const id = useId()
  const [typed, setTyped] = useState('')
  const [places, setPlaces] = useState<FoundAddress[]>([])
  const [active, setActive] = useState(-1)
  const [unavailable, setUnavailable] = useState(false)
  /** The text whose places are shown. */
  const [answered, setAnswered] = useState('')
  const text = typed.trim().replace(/\s+/g, ' ')
  const wanted = text.replace(/\P{L}/gu, '').length >= fewestLetters
  const searching = wanted && answered !== text
  const known = useRef(new Map<string, FoundAddress[]>())
  const list = useRef<HTMLUListElement>(null)
  const show = (found: FoundAddress[]) => {
    setPlaces(found)
    setActive(-1)
  }

  useEffect(() => {
    if (!wanted) return
    const stop = new AbortController()
    const search = async () => {
      let found = known.current.get(text) ?? null
      try {
        found ??= await api.searchAddress(text, stop.signal)
      } catch {
        // The same as a map that cannot be asked.
      }
      if (stop.signal.aborted) return
      if (found) known.current.set(text, found)
      setUnavailable(!found)
      show(found ?? [])
      setAnswered(text)
    }
    const waiting = setTimeout(
      () => void search(),
      known.current.has(text) ? 0 : pauseMs,
    )
    return () => {
      clearTimeout(waiting)
      stop.abort()
    }
  }, [api, text, wanted])
  useEffect(() => {
    if (places.length) list.current?.scrollIntoView?.({ block: 'nearest' })
  }, [places])

  const close = () => {
    setTyped('')
    setAnswered('')
    show([])
  }
  const pick = (index: number) => {
    onChange(whole(places[index]!))
    close()
  }
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && (searching || places.length)) {
      event.stopPropagation()
      event.preventDefault()
      return close()
    }
    if (!places.length) return
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key]
    if (step) setActive(Math.min(Math.max(active + step, 0), places.length - 1))
    else if (event.key === 'Enter' && active >= 0) pick(active)
    else return
    event.preventDefault()
  }
  return (
    // Leaving the field by keyboard closes the list; pressing it does not.
    <div className="relative" onBlur={close}>
      <Field
        {...rest}
        label={<span id={`${id}-label`}>{`${c.address} (${c.optional})`}</span>}
        hint={
          unavailable
            ? c.mapUnavailable
            : wanted && !searching && !places.length
              ? c.mapNothing
              : undefined
        }
      >
        <input
          className={fieldClass}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={places.length > 0}
          aria-controls={places.length ? `${id}-list` : undefined}
          aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
          maxLength={500}
          autoComplete="off"
          value={value}
          onChange={(event) => {
            onChange(event.target.value)
            setTyped(event.target.value)
            if (!event.target.value.trim()) close()
          }}
          onKeyDown={onKeyDown}
        />
      </Field>
      {(searching || places.length > 0) && (
        <div onMouseDown={(event) => event.preventDefault()}>
          <OptionList
            ref={list}
            id={id}
            active={active}
            onActive={setActive}
            onPick={pick}
            options={places.map((place) => (
              <>
                <span className="block">{place.name}</span>
                <span className="block text-sm text-ink-soft">
                  {place.area}
                </span>
                {formerly(place) && (
                  <span className="block text-sm text-ink-soft">
                    {c.formerly}: {formerly(place)}
                  </span>
                )}
              </>
            ))}
            footer={
              <p
                role="status"
                className="flex min-h-11 items-center gap-2 border-t border-line-soft px-4 py-2 text-sm text-ink-soft [ul:empty+&]:border-t-0"
              >
                {searching && <Spinner className="text-action" />}
                {searching ? c.mapSearching : c.mapData}
              </p>
            }
          />
        </div>
      )}
    </div>
  )
}
