// Ella the elephant: she steps in turn, her trunk is a chain of short joints, so it curls instead of turning like a stick
import { S, joint, thing } from '../../shared/people/people.js'

const n = 24,
  every = (f) => [...Array(n + 1)].map((_, i) => f(i / n)),
  up = (u, o) => Math.max(0, S(u, 1, o)),
  line = (d, w = 2.4, c = '#8395b2') =>
    `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`,
  shoe = (a, b, c, d) =>
    `<path d="M-29 70Q0 78 29 70L30 84H-29z" fill="#fff"/><path d="M-29 77Q0 84 30 77" fill="none" stroke="#e0567a" stroke-width="3"/><path d="M29 82Q34 96 33 110H-58Q-60 96-45 92-31 89-28 81 0 90 29 82z" fill="${a}"/><path d="M-58 110Q-60 96-45 92-33 94-31 110z" fill="${b}"/><path d="M14 87Q30 88 29 82 34 96 33 110H12Q17 98 14 87z" fill="${d}"/><path d="M-60 107H34v5q0 7-7 7H-53q-7 0-7-7z" fill="#fff"/><path d="M-60 113H34q0 7-7 7H-53q-7 0-7-7z" fill="${c}"/>${line('M-29 93l13 5M-22 87l13 5M-26 100l14-11', 2.8, '#fff')}`,
  leg = (x, y, o, far, back) =>
    `<g transform="translate(${x} ${y})${far ? ' scale(.94)' : ''}">${thing(
      every((u) => [0, -13 * up(u, o), 7 * up(u, o)]),
      `<path d="${back ? 'M-46-26C-48-84 44-88 46-28 46 10 32 26 30 40' : 'M-36-20C-38-52 38-56 38-20 40 8 32 24 30 40'}Q26 60 29 80 0 90-29 80-26 62-28 40${back ? 'C-32 22-45 4-46-26' : 'C-32 22-36 4-36-20'}z" fill="${far ? '#8495b3' : '#a9b8d0'}"/>${back ? line('M-46-20Q-46-62-18-72', 2.4, '#8a9bb8') : ''}${far ? '' : `<path d="M12 84Q22 60 16 38 ${back ? '36 14 40-52 48-30 45-8 38 18 30 40' : '30 10 32-36 42-6 34 24 32 32 30 40'} 26 60 29 80z" fill="#97a8c4"/>`}${line('M-20 44q10 5 20 1M-18 53q8 4 15 1', 2.2, far ? '#7485a4' : '#8a9bb8')}${shoe(...(far ? ['#e3a933', '#f3d68b', '#b5511f', '#cc9226'] : ['#ffcf5c', '#ffe7a6', '#e0662a', '#f0b93f']))}`,
    )}</g>`,
  trunk = (k) => {
    const N = 9,
      w = (i) => 50 - i * 3.4,
      L = 15.5
    return joint(
      0,
      k ? L : 0,
      every((u) =>
        k
          ? (k < 3 ? 4 : k < 6 ? 20 : 25) + (1.5 + k * 0.7) * S(u, 1, -0.06 * k)
          : 20 + 3 * S(u),
      ),
      '',
      `<path d="M${-w(k) / 2} 0A${w(k) / 2} ${w(k) / 2} 0 0 1 ${w(k) / 2} 0L${w(k + 1) / 2} ${L}A${w(k + 1) / 2} ${w(k + 1) / 2} 0 0 1 ${-w(k + 1) / 2} ${L}z" fill="#bccadd"/>${k ? line(`M${-w(k) * 0.36} 5Q0 10 ${w(k) * 0.2} 6.500`, 2, '#9fb0ca') : ''}${k < N - 1 ? trunk(k + 1) : `<ellipse cy="${L + 7}" rx="8.500" ry="4.500" fill="#f4b9c4"/><path d="M-3 ${L + 7}h.1M3 ${L + 7}h.1" stroke="#a9677c" stroke-width="3" stroke-linecap="round"/>`}`,
    )
  },
  ear = (s, o) =>
    `<g transform="translate(${s > 0 ? 206 : 98} 118) scale(${s} 1)">${thing(
      every((u) => [0, 0, 5 * S(u, 2, o), 0.94 + 0.06 * S(u, 2, o + 0.2)]),
      s > 0
        ? `<path d="M-14-20C10-54 78-50 98-6 114 32 104 74 84 92 78 106 62 102 56 112 40 122 22 104 10 82-6 58-22 10-14-20z" fill="#97a8c4"/><path d="M-2-10C16-36 66-34 82 0 94 32 86 62 70 78 62 90 52 88 46 94 34 98 24 84 16 68 4 44-8 14-2-10z" fill="#f2b6c2"/><path d="M-2-10C16-36 66-34 82 0 60-20 26-16 14 6 8 22 14 46 16 68 4 44-8 14-2-10z" fill="#e59fb0"/>${line('M34 6Q50 30 44 62M56 10Q66 30 62 52', 2.4, '#e59fb0')}`
        : '<path d="M-6-18C14-46 54-42 66-8 76 26 66 58 48 68 36 82 14 70 2 46-10 20-14 0-6-18z" fill="#8495b3"/><path d="M4-8C18-28 44-26 52-2 58 22 50 44 38 52 26 58 14 44 8 28 0 12-2 2 4-8z" fill="#dc9aab"/>',
    )}</g>`,
  eye = (x, y, k, f) =>
    `<g transform="translate(${x} ${y}) scale(${k})"><g class="eye" style="--f:.4"><ellipse rx="7.500" ry="10" fill="#33203a"/><circle cx="2.400" cy="-3.500" r="3" fill="#fff"/><circle cx="-2.200" cy="4" r="1.500" fill="#fff" opacity=".8"/></g>${line(`M${-9 * f}-7Q0-15 ${9 * f}-6M${9 * f}-6l${5 * f}-3M${7 * f}-9l${4 * f}-5`, 2.6, '#33203a')}</g>${line(`M${x - 8} ${y - 23}q8-6 16-1`, 3.4, '#7485a4')}`
export const elephant = () => `${thing(
  every((u) => [0, -3 * Math.abs(S(u))]),
  `<g transform="translate(494 196)">${joint(
    0,
    0,
    every((u) => -18 + 13 * S(u, 2)),
    '',
    line('M0 0Q26 14 24 48', 9, '#97a8c4') +
      `<g transform="translate(24 46)">${joint(
        0,
        0,
        every((u) => 10 * S(u, 2, -0.15)),
        '',
        '<path d="M-5-2Q-14 18-5 34 0 26 2 36 10 24 12 28 14 10 5-2z" fill="#5f6f8f"/>',
      )}</g>`,
  )}</g>`,
)}
${leg(312, 268, 0.5, 1)}${leg(394, 268, 0, 1)}
${thing(
  every((u) => [0, -5 * Math.abs(S(u)), 0.8 * S(u)]),
  `<path d="M176 208C176 134 246 96 336 98 440 100 504 152 506 226 507 258 500 278 484 288 440 306 400 298 366 299 316 306 268 304 226 290 188 276 176 246 176 208z" fill="#a9b8d0"/><path d="M336 98C440 100 504 152 506 226 507 258 500 278 484 288 462 297 444 298 426 297 476 268 480 190 414 136 392 116 366 102 336 98z" fill="#97a8c4"/><path d="M240 295C300 280 380 280 440 299 400 297 388 298 366 299 322 306 280 305 240 295z" fill="#97a8c4"/><path d="M262 124Q312 104 366 112" fill="none" stroke="#c3d0e2" stroke-width="7" stroke-linecap="round"/>${line('M322 262q14 6 30 2M334 272q8 3 16 1')}`,
)}
${leg(234, 262, 0)}${leg(464, 262, 0.5, 0, 1)}
${thing(
  every((u) => [0, -6 * Math.abs(S(u, 1, -0.03)), 2 * S(u, 1, -0.05)]),
  `${ear(-1, 0.1)}<path d="M84 150C80 96 112 62 158 62 206 62 236 98 234 148 232 200 204 238 156 238 112 238 88 200 84 150z" fill="#bccadd"/><path d="M178 64C216 72 236 104 234 148 232 200 204 238 156 238 148 238 140 237 134 234 186 226 212 190 210 142 209 108 198 80 178 64z" fill="#a9b8d0"/><path d="M112 88Q128 74 150 73" fill="none" stroke="#d7e1ed" stroke-width="7" stroke-linecap="round"/>${line('M150 64q-6-16 4-24M158 63q0-16 12-20M166 64q6-12 18-12', 3.4, '#5f6f8f')}
<path d="M128 208Q152 222 182 202 182 232 156 234 134 234 128 208z" fill="#8c2f3c"/><path d="M140 227Q152 214 172 222 166 234 156 234 146 234 140 227z" fill="#f08a96"/>${line('M184 197q3 4-1 8', 3, '#7485a4')}
<ellipse cx="188" cy="180" rx="15" ry="11" fill="#f2a5b3" opacity=".8"/>${ear(1, 0)}${eye(168, 142, 1, 1)}${eye(98, 142, 0.86, -1)}
<g transform="translate(126 158)"><path d="M-22-8Q-14-26 0-26T25-4Q26 6 25 10H-25Q-25 0-22-8z" fill="#bccadd"/>${line('M-10-14Q2-20 13-13M-14-5Q2-11 17-4', 2, '#97a8c4')}${trunk(0)}</g>`,
)}`
