export const themes = ['ocean', 'sunset', 'night', 'sunrise'] as const

export type Theme = (typeof themes)[number]

export const themeLabels: Record<Theme, string> = {
  ocean: 'Ocean',
  sunset: 'Sunset',
  night: 'Night',
  sunrise: 'Sunrise',
}

export function getNextTheme(theme: Theme): Theme {
  const currentIndex = themes.indexOf(theme)

  return themes[(currentIndex + 1) % themes.length]
}

/** Morning, midday, late afternoon and night, by the clock of the device. */
export function themeAt(date: Date): Theme {
  const hour = date.getHours()
  if (hour >= 5 && hour < 9) return 'sunrise'
  if (hour >= 9 && hour < 16) return 'ocean'
  if (hour >= 16 && hour < 19) return 'sunset'
  return 'night'
}
