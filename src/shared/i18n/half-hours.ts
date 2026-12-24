/** Every half hour of a day, from 00:00 to 24:00. */
export const halfHours = Array.from(
  { length: 49 },
  (_, index) =>
    `${String(Math.floor(index / 2)).padStart(2, '0')}:${index % 2 ? '30' : '00'}`,
)
