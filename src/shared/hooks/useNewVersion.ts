import { useEffect, useState } from 'react'

const pause = 5 * 60_000

/** The built file this page was started from; none while developing. */
const running = () =>
  document
    .querySelector('script[type="module"][src^="/assets/"]')
    ?.getAttribute('src')

/** True once the site has a newer version than the one in this tab. */
export function useNewVersion() {
  const [found, setFound] = useState(false)
  useEffect(() => {
    const file = running()
    if (!file || found) return
    let last = Date.now()
    const check = async () => {
      if (document.hidden || Date.now() - last < pause / 2) return
      last = Date.now()
      try {
        const answer = await fetch('/', { cache: 'no-store' })
        if (!answer.ok) return
        const page = await answer.text()
        // Another page, such as one of the network, names no built file.
        setFound(page.includes('src="/assets/') && !page.includes(file))
      } catch {
        // Without a connection the next look decides.
      }
    }
    const timer = setInterval(check, pause)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [found])
  return found
}
