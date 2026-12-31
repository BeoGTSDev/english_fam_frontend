// The joints' angles and movement, registered so that a change of mood turns smoothly
for (const v of ['--ja', '--jb'])
  globalThis.CSS?.registerProperty?.({
    name: v,
    syntax: '<angle>',
    inherits: false,
    initialValue: '0deg',
  })

// People. One drawing for everybody: a cast (looks) and a list of actions.
// An action says where the hands and feet have to be at each moment (u goes 0 to 1); reach() then bends elbows and
// knees to get them there, so a hand is always on the thing it holds. Hips are at 0,0; the picture's y grows downwards.
const cast = {
  be: {
    t: 30,
    l: 15,
    a: 13,
    sh: 11.5,
    hd: 0.94,
    hair: 'bun',
    top: '#ffcf5c',
    dark: '#e8ac35',
    thigh: '#f3c7a0',
    shin: '#f3c7a0',
    shoe: '#e0567a',
    skirt: 1,
    lash: 1,
  },
  an: {
    t: 36,
    l: 20,
    a: 15.5,
    sh: 13,
    hd: 0.93,
    hair: 'short',
    top: '#e0567a',
    dark: '#b83b60',
    thigh: '#27448c',
    shin: '#f3c7a0',
    shoe: '#ffcf5c',
  },
  chi: {
    t: 43,
    l: 27,
    a: 19.5,
    sh: 14.5,
    hd: 0.88,
    hair: 'tail',
    top: '#4a9bee',
    dark: '#1a57c2',
    thigh: '#33417a',
    shin: '#33417a',
    shoe: '#e0567a',
    lash: 1,
  },
  me: {
    t: 46,
    l: 29,
    a: 21,
    sh: 16,
    hd: 0.87,
    hair: 'bob',
    top: '#ff8a4c',
    dark: '#d9622a',
    thigh: '#3b2a5c',
    shin: '#3b2a5c',
    shoe: '#e0567a',
    calm: 1,
    long: 1,
  },
  ba: {
    t: 43,
    l: 26,
    a: 20,
    sh: 16,
    hd: 0.88,
    hair: 'gran',
    tone: '#cfc6d2',
    calm: 1,
    old: 1,
    top: '#a04a94',
    dark: '#7d3474',
    thigh: '#33314f',
    shin: '#33314f',
    shoe: '#6b3f2a',
    long: 1,
  },
  co: {
    t: 46,
    l: 28,
    a: 21,
    sh: 16,
    hd: 0.87,
    hair: 'bob',
    top: '#5fae9b',
    dark: '#3f8576',
    thigh: '#2d2440',
    shin: '#2d2440',
    shoe: '#6b3f2a',
    calm: 1,
    long: 1,
  },
  chu: {
    t: 49,
    l: 31,
    a: 22.5,
    sh: 18.5,
    hd: 0.88,
    hair: 'short',
    top: '#8a6fd1',
    dark: '#6a50ad',
    thigh: '#3c4a6b',
    shin: '#3c4a6b',
    shoe: '#e23b4e',
    calm: 1,
  },
  bo: {
    t: 50,
    l: 31,
    a: 22.5,
    sh: 19,
    hd: 0.89,
    hair: 'short',
    top: '#2bb39e',
    dark: '#1c8a7a',
    thigh: '#33314f',
    shin: '#33314f',
    shoe: '#6b3f2a',
    calm: 1,
    long: 1,
  },
}
const S = (u, k = 1, o = 0) => Math.sin((u * k + o) * 2 * Math.PI),
  mix1 = (a, b, k) => a + (b - a) * Math.min(1, Math.max(0, k)),
  soft = (k) => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, k)))) / 2,
  aim = (a, b) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI,
  waving = (c, s, tilt) => {
    const x = s * (c.sh - 2.5 + c.a * 0.8),
      y = -c.t + 6 + c.a * 0.6,
      q = (tilt * Math.PI) / 180,
      b = c.a + 1
    return [x + s * b * Math.sin(q), y - b * Math.cos(q)]
  },
  side0 = (c) => [-c.sh - 3.5, 5.5 - c.t + 2 * c.a],
  side1 = (c) => [c.sh + 3.5, 5.5 - c.t + 2 * c.a],
  step = (u, l, y) => {
    const v = (u + 1) % 1,
      k = (v - 0.5) * 2,
      x = v < 0.5 ? 13 - 52 * v : -13 + 26 * soft(k),
      pitch =
        v < 0.36
          ? 0
          : v < 0.62
            ? 28 * soft((v - 0.36) / 0.26)
            : 28 - 42 * soft((v - 0.62) / 0.3),
      up =
        v < 0.5
          ? Math.max(0, pitch) * 0.1
          : 2.8 + 4 * Math.sin(Math.PI * k) - 2.8 * k
    return [
      x,
      2 * l - y - up,
      v > 0.92 ? -14 + (14 * (v - 0.92)) / 0.08 : pitch,
    ]
  },
  rice =
    '<rect x="-10" y="-9" width="20" height="18" rx="2" fill="#3f9b57"/><path d="M-3.500-9V9M3.500-9V9M-10-3h20M-10 3h20" stroke="#ffe3a0" stroke-width="1.300"/>',
  bundle =
    '<path d="M-10-9h20V8q0 2-2 2H-8q-2 0-2-2z" fill="#2f8a4c"/><path d="M-10-9h20l-2.500 4h-15z" fill="#fff6dc"/>',
  // at(u, c, g): c is the person, g turns a point of the surrounding picture into the person's own measure.
  // L, R: hands; l, r: feet; h: head; y: whole body; P: where the things are [x, y, turn, stretch x, stretch y]
  acts = {
    stand: {
      t: 4,
      at: (u, c) => ({ L: side0(c), R: side1(c), h: 1.5 * S(u) }),
    },
    wave: {
      t: 1.1,
      hand: ['rest', 'open'],
      at: (u, c) => ({ L: side0(c), R: waving(c, 1, 8 + 17 * S(u)), h: 2 }),
    },
    window: {
      t: 1,
      hand: ['rest', 'open'],
      at: (u, c) => ({
        L: side0(c),
        R: [17 + 2.5 * S(u), -c.t - 10],
        h: 2 * S(u),
      }),
    },
    cheer: {
      t: 0.9,
      hand: ['open', 'open'],
      at: (u, c) => ({
        L: waving(c, -1, 10 - 12 * S(u)),
        R: waving(c, 1, 10 + 12 * S(u)),
        h: 4 * S(u),
        y: -2.5 * Math.abs(S(u)),
      }),
    },
    point: {
      t: 2.4,
      look: 4,
      hand: ['fist', 'index'],
      at: (u, c) => ({
        L: [-c.sh + 1, -5],
        R: [c.sh + 2 * c.a - 6 + 2.5 * S(u), -c.t + 2],
        h: 4,
      }),
    },
    lift: {
      t: 1.2,
      look: 3,
      hand: ['rest', 'open'],
      at: (u, c) => ({
        L: side0(c),
        R: [c.sh + 8 + 2 * S(u), -c.t - 2 * c.a + 11],
        h: -3 + 2 * S(u),
        y: -1.2 * Math.abs(S(u)),
      }),
    },
    show: {
      t: 2.6,
      look: 5,
      aide: 1,
      flip: 1,
      hand: ['rest', 'fist'],
      at: (u, c, g) => {
        const R = [c.sh + 16, -c.t + 13 + 2 * S(u)],
          a = g(340 + 9 * S(u), 706 + 5 * S(u, 2))
        return {
          L: side0(c),
          R,
          h: 3 + 2 * S(u),
          P: { stick: [...R, aim(R, a)] },
        }
      },
      mid: () => ({
        stick:
          '<path d="M-6 0H72" stroke="#8a5a36" stroke-width="2.600" stroke-linecap="round"/><circle cx="72" r="2.600" fill="#e0567a"/>',
      }),
    },
    read: {
      t: 5.5,
      n: 24,
      floor: 1,
      near: 0.78,
      hand: ['fist', 'fist'],
      at: (u, c) => {
        const k = soft((u - 0.8) / 0.18),
          y = -c.t * 0.42,
          x =
            u < 0.12
              ? mix1(-4, 18, soft(u / 0.12))
              : Math.max(-4, 18 * Math.cos(Math.PI * k))
        return {
          L: [-18, y + 5],
          R: [x, y + 5 - 4 * Math.sin(Math.PI * Math.min(1, (18 - x) / 22))],
          h:
            7 -
            4 * soft((u - 0.75) / 0.2) +
            (u < 0.12 ? -4 * (1 - u / 0.12) + 0 : 0),
          P: { page: [0, y, 0, u === 0 ? 1 : Math.cos(Math.PI * k), 1] },
        }
      },
      low: (c) =>
        `<g class="item" transform="translate(0 ${-c.t * 0.42})"><path d="M0-9Q-9-14-20-10V10Q-9 6 0 11 9 6 20 10V-10Q9-14 0-9z" fill="#e0567a"/><path d="M0-10Q-9-14-19-11V8Q-9 4 0 9 9 4 19 8V-11Q9-14 0-10z" fill="#fff"/><path d="M0-10V9M-15-6q6-2 11 1M-15-1q6-2 11 1M15-6q-6-2-11 1M15-1q-6-2-11 1" fill="none" stroke="#9fb2c8" stroke-width="1.300"/></g>`,
      mid: () => ({
        page: '<path class="item" d="M0-10Q9-14 18-11V8Q9 4 0 9z" fill="#f4f7fb" stroke="#c9d4e2" stroke-width=".8"/>',
      }),
    },
    write: {
      t: 3.6,
      n: 24,
      sit: 1,
      near: 0.78,
      hand: ['flat', 'fist'],
      at: (u) => {
        const w = u < 0.86,
          x = w ? -9 + (13 * u) / 0.86 : 4 - 13 * soft((u - 0.86) / 0.14),
          y = w
            ? -12.5 - 1.3 * Math.abs(S(u, 5))
            : -13 - 4 * Math.sin((Math.PI * (u - 0.86)) / 0.14)
        return {
          L: [-19, -11],
          R: [x + 4.5, y - 7],
          h: 9 - 2 * u,
          P: { pen: [x, y] },
        }
      },
      mid: () => ({
        pen: '<path class="item pen" d="M0 0l1.500-3.500L8-15" fill="none" stroke="#ffcf5c" stroke-width="2.200" stroke-linecap="round"/><path class="item pen" d="M0 0l1.200-2.600" stroke="#33203a" stroke-width="2" stroke-linecap="round"/>',
      }),
    },
    type: {
      t: 2.4,
      n: 24,
      side: 1,
      lean: 5,
      hand: ['flat', 'flat'],
      at: (u, c, g) => {
        const [x, y] = g(271, 427),
          on = u < 0.8
        return {
          L: [
            x + 3 + 1.5 * S(u, 2),
            y - (on ? 2.6 * Math.max(0, S(u, 5, 0.5)) : 0),
          ],
          R: [x - 1 - 1.5 * S(u, 2), y - (on ? 2.6 * Math.max(0, S(u, 5)) : 0)],
          l: g(272, 472),
          r: g(280, 472),
          h: on ? 3 : 3 - 7 * Math.sin((Math.PI * (u - 0.8)) / 0.2),
        }
      },
    },
    drive: {
      t: 1.8,
      side: 1,
      lean: 8,
      hand: ['fist', 'fist'],
      at: (u, c, g) => ({
        L: g(94, 42),
        R: g(92, 43.5),
        l: g(87, 81),
        r: g(84, 81),
        h: -3 + 2 * S(u),
      }),
    },
    hold: {
      t: 1.5,
      side: 1,
      lean: 5,
      hand: ['flat', 'flat'],
      at: (u, c, g, p) => ({
        L: g(p.hug[0] + 2, p.hug[1] - 1),
        R: g(...p.hug),
        l: g(p.peg[0] + 3, p.peg[1]),
        r: g(...p.peg),
        h: -3 + 4 * S(u),
      }),
    },
    pedal: {
      t: 1.1,
      n: 16,
      side: 1,
      lean: 14,
      hand: ['fist', 'fist'],
      at: (u, c, g) => {
        const f = (o) =>
          g(77 - 7 * S(u, 1, o) - 1, 90 + 7 * S(u, 1, o + 0.25) - 3.4)
        return {
          L: g(92, 51),
          R: g(90, 52),
          l: [...f(0.5), 6],
          r: [...f(0), 6],
          h: -9 + 1.5 * S(u, 2),
        }
      },
    },
    steer: {
      t: 1.7,
      side: 1,
      lean: 4,
      hand: ['fist', 'fist'],
      at: (u, c) => ({
        L: [17, -c.t + 1 + 1.5 * S(u)],
        R: [15, -c.t + 5 - 1.5 * S(u)],
        h: -2 + 2 * S(u),
      }),
      mid: (c) => ({
        wheel: `<path d="M12 ${-c.t + 11}L20 ${-c.t - 5}" stroke="#33203a" stroke-width="3.400" stroke-linecap="round"/>`,
      }),
    },
    feed: {
      t: 2.2,
      side: 1,
      lean: 19,
      hand: ['fist', 'fist'],
      at: (u, c, g) => {
        const k = 3 * S(u) - 1,
          m = (x, y) => g(x + k, y + k * 0.46)
        return {
          L: m(82, 184.5),
          R: m(90, 188),
          l: g(82, 221),
          r: g(74, 221),
          h: -6 + 3 * S(u),
          P: { log: m(74, 181) },
        }
      },
      mid: () => ({
        log: '<path d="M0 0L68 31" stroke="#8a5a36" stroke-width="6" stroke-linecap="round"/><path d="M6 1l54 25" stroke="#a87449" stroke-width="1.500" stroke-linecap="round"/><path d="M62 28l6 3" stroke="#ff8a3d" stroke-width="6" stroke-linecap="round"/>',
      }),
    },
    tray: {
      t: 3,
      look: -4,
      near: 0.76,
      hand: ['fist', 'fist'],
      at: (u) => {
        const y = -13 + 0.7 * S(u)
        return { L: [-20, y], R: [20, y], h: 4 + 2 * S(u), P: { tray: [0, y] } }
      },
      mid: () => ({
        tray: `<g transform="translate(-9 -11) scale(.86)">${rice}</g><g transform="translate(9 -11) scale(.86)">${rice}</g><path d="M-23-3H23L20 2H-20z" fill="#b9793f"/><path d="M-23-3H23" stroke="#8a5a36" stroke-width="1.800" stroke-linecap="round"/>`,
      }),
    },
    tie: {
      t: 2.2,
      n: 16,
      floor: 1,
      near: 0.82,
      hand: ['flat', 'fist'],
      at: (u) => {
        const R = [12 + 5 * S(u), -22 + 5 * S(u, 1, 0.25)]
        return {
          L: [-11, -5],
          R,
          h: 8 + S(u),
          P: {
            cake: [0, -5],
            string: [
              0,
              -14,
              aim([0, -14], R),
              Math.hypot(R[0], R[1] + 14) / 20,
            ],
          },
        }
      },
      low: () => `<g transform="translate(0 -5)">${rice}</g>`,
      mid: () => ({
        string: '<path d="M0 0H20" stroke="#ffe3a0" stroke-width="1.800"/>',
      }),
    },
    fold: {
      t: 2.6,
      n: 16,
      floor: 1,
      near: 0.76,
      hand: ['flat', 'flat'],
      at: (u) => {
        const q = (k) =>
            (1.05 - 2 * soft(1 - Math.abs(((u + k) % 1) * 2 - 1))) * 1,
          a = q(0),
          b = q(0.12),
          p = (s, z) => [s * (9.5 + 11 * Math.sin(z)), -13 - 11 * Math.cos(z)]
        return {
          L: p(-1, a),
          R: p(1, b),
          h: 8 + S(u),
          P: { l: [-9.5, -13, -a * 57.3], r: [9.5, -13, b * 57.3] },
        }
      },
      low: () => `<g transform="translate(0 -4)">${bundle}</g>`,
      mid: () => ({
        l: '<path d="M-1.500 1L-1-12H6L2.500 1z" fill="#4fae69"/>',
        r: '<path d="M1.500 1L1-12H-6L-2.500 1z" fill="#3f9b57"/>',
      }),
    },
    scoop: {
      t: 2.4,
      n: 16,
      floor: 1,
      near: 0.84,
      hand: ['fist', 'fist'],
      at: (u) => {
        const k = soft(u < 0.5 ? u * 2 : 2 - u * 2),
          R = [mix1(1, 16, k), -19 - 6 * Math.sin(Math.PI * k)]
        return {
          L: [-15, -8],
          R,
          h: mix1(5, 10, k),
          look: 0,
          P: {
            spoon: [...R],
            rice: [
              R[0] - 9,
              R[1] + 7,
              0,
              u > 0.06 && u < 0.44 ? 1 : 0.01,
              u > 0.06 && u < 0.44 ? 1 : 0.01,
            ],
          },
        }
      },
      low: () =>
        `<g transform="translate(9 -3) scale(.86)">${bundle}</g><path d="M-19-14H-1Q-2-4-10-4T-19-14z" fill="#fff"/><path d="M-19-14q9-6 18 0z" fill="#fff6dc"/>`,
      mid: () => ({
        spoon:
          '<path d="M3-3L-7 6" stroke="#8a5a36" stroke-width="2.200" stroke-linecap="round"/><ellipse cx="-9" cy="8" rx="4" ry="2.500" fill="#b9793f"/>',
        rice: '<ellipse rx="3.500" ry="2" fill="#fff"/>',
      }),
    },
    clap: {
      t: 0.62,
      floor: 1,
      near: 0.74,
      hand: ['flat', 'flat'],
      at: (u) => {
        const x = 2.2 + 7 * soft(1 - Math.abs(u * 2 - 1))
        return { L: [-x, -14], R: [x, -14], h: 4 * S(u), y: 0 }
      },
    },
    walk: {
      t: 1.24,
      n: 20,
      side: 1,
      lean: 2,
      hand: ['rest', 'rest'],
      at: (u, c) => {
        const y = 1.15 + 0.75 * S(u, 2, 0.25),
          q = (k) => {
            const x = 13 * S(u, 1, 0.25) * k
            return [2 + x, -1.5 - 0.018 * x * x]
          }
        return {
          l: step(u + 0.5, c.l, y),
          r: step(u, c.l, y),
          L: q(1),
          R: q(-1),
          h: S(u, 2),
          y,
        }
      },
    },
  }
const skin = '#f3c7a0',
  tan = '#dfa67c',
  ink = '#2d1c30',
  hairs = {
    bun: [
      '<circle cx="-12" cy="-14" r="6.500"/><circle cx="12" cy="-14" r="6.500"/>',
      '<path d="M-14.500 1Q-16-18 0-18T14.500 1Q12-7 7-9.500 0-5-7-9.500-12-7-14.500 1z"/>',
      '<circle cx="-9" cy="-17" r="6.500"/><path d="M12.500-7Q12-19-1-19-15.500-19-14.500-1-13 6-9 7-6 2-5-3 4-4 5-10 9-7 12.500-7z"/>',
    ],
    short: [
      '',
      '<path d="M-14.500-1Q-17-13-9-17-7-21 1-20 17-20 14.500 0 13-7 10-10 4-7-1-11-7-7-11-8-13-6-14.500-1z"/>',
      '<path d="M12.500-6Q17-15 8-19 0-22-7-18.500-16-16-14.500-1-14 6-10 9L-6 4Q-6-2-3-3 0-3 0-7 7-6 12.500-6z"/>',
    ],
    gran: [
      '<circle cy="-20" r="7"/>',
      '<path d="M-14.500 2Q-16-18 0-18T14.500 2Q12-7 0-13-12-7-14.500 2z"/>',
    ],
    tail: [
      '<g transform="translate(9 -13)"><g class="j mv" style="--ja:-6deg;--jb:10deg;--k:turn;--t:1.300s;animation-direction:alternate"><path d="M-3-3Q15-4 14 16 13 29 7 34 8 17-3 8z"/></g></g>',
      '<path d="M-14.500 3Q-17-19 0-19T14.500 3Q13-8 4-13-4-5-12-4-14-2-14.500 3z"/>',
      '<g transform="translate(-12 -11)"><g class="j mv" style="--ja:-6deg;--jb:12deg;--k:turn;--t:1.300s;animation-direction:alternate"><path d="M3-4Q-13-6-13 13-13 25-8 31-7 15 3 6z"/></g></g><path d="M12.500-7Q14-19-1-19.500-15.500-19-14.500-3-12 3-7 2-1-2 1-10 7-7 12.500-7z"/>',
    ],
    bob: [
      '<path d="M-16 13Q-20-20 0-20T16 13Q9 18 0 18T-16 13z"/>',
      '<path d="M-14.500 4Q-16-18 1-18T14.500 4Q11-5 4-12-3-3-14.500 4z"/>',
      '<path d="M12.500-6Q14-20-1-20-18-20-16.500 3-17 14-13 18-5 19 0 14 2 5 1-4 7-6 12.500-6z"/>',
    ],
  },
  helmet = (c, side) =>
    c === 'non'
      ? '<path d="M-25-3L0-27 25-3Q0 4-25-3z" fill="#f2deb0"/><path d="M0-27L25-3Q14 0 6 .5z" fill="#dcc083"/><path d="M-14-13.500Q0-9 14-13.500" fill="none" stroke="#c9a968" stroke-width="1"/>'
      : side
        ? `<path d="M-16 0Q-18-22 0-22 15-22 15-7L19-4H6Q-2-4-3 1-9 4-16 0z" fill="${c}"/><path d="M-9-15Q-5-19 1-19" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2" stroke-linecap="round"/><path d="M-4 0Q-1 11 5 15" fill="none" stroke="#33203a" stroke-width="1.300"/>`
        : `<path d="M-16-3Q-17-22 0-22T16-3Q8-7 0-7T-16-3z" fill="${c}"/><path d="M-10-14Q-7-18-1-19" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2" stroke-linecap="round"/>`,
  // Turns a list of moments into a named movement; the same list is written only once.
  // Without a page, as in a test, there is nothing to move.
  sheet = globalThis.document?.head.appendChild(
    document.createElement('style'),
  ).sheet,
  known = new Map(),
  moves = (f, n) => {
    const k = f.join('|')
    if (!known.has(k)) {
      const name = 'k' + known.size
      known.set(k, name)
      sheet?.insertRule(
        `@keyframes ${name}{${f.map((v, i) => `${+((i / n) * 100).toFixed(2)}%{transform:${v}}`).join('')}}`,
      )
    }
    return known.get(k)
  },
  deg = (v) => v.toFixed(1) + 'deg',
  joint = (x, y, q, k, inner) => {
    for (let i = 1; i < q.length; i++) {
      while (q[i] - q[i - 1] > 180) q[i] -= 360
      while (q[i] - q[i - 1] < -180) q[i] += 360
    }
    const live = q.some((v) => Math.abs(v - q[0]) > 0.3)
    return `<g transform="translate(${x} ${y})"><g class="j ${k}${live ? ' mv' : ''}" style="--ja:${deg(q[0])}${
      live
        ? `;--k:${moves(
            q.map((v) => `rotate(${deg(v)})`),
            q.length - 1,
          )}`
        : ''
    }">${inner}</g></g>`
  },
  thing = (q, svg) => {
    const T =
        (px, d) =>
        ([x = 0, y = 0, r = 0, a = 1, b = 1]) =>
          `translate(${x.toFixed(1)}${px}${px ? ',' : ' '}${y.toFixed(1)}${px}) rotate(${r.toFixed(1)}${d}) scale(${a.toFixed(2)}${px ? ',' : ' '}${(+b).toFixed(2)})`,
      f = q.map(T('px', 'deg')),
      live = f.some((v) => v !== f[0])
    return `<g transform="${T('', '')(q[0])}"${live ? ` class="pr" style="--k:${moves(f, f.length - 1)}"` : ''}>${svg}</g>`
  },
  // Two bones a and b meet the point dx, dy; s says which way the joint between them bends
  reach = (dx, dy, a, b, s) => {
    const d = Math.min(
        Math.max(Math.hypot(dx, dy), Math.abs(a - b) + 0.5),
        a + b - 0.2,
      ),
      q = Math.atan2(-dx, dy),
      k = 180 / Math.PI
    return [
      (q + s * Math.acos((a * a + d * d - b * b) / (2 * a * d))) * k,
      -s * (Math.PI - Math.acos((a * a + b * b - d * d) / (2 * a * b))) * k,
    ]
  },
  bone = (l, w, v, c, from = 0) =>
    `<path d="M${-w / 2} ${from}A${w / 2} ${w / 2} 0 0 1 ${w / 2} ${from}L${v / 2} ${l}A${v / 2} ${v / 2} 0 0 1 ${-v / 2} ${l}z" fill="${c}"/>`,
  hands = {
    rest: `<path d="M-2.700-3Q-4 3-2.200 6.500-.5 8.500 1.500 7 3.500 4 2.700-3z" fill="${skin}"/><path d="M1.800 1.500q1 1.500 .4 3" fill="none" stroke="${tan}" stroke-width=".9" stroke-linecap="round"/>`,
    flat: `<path d="M-2.600-3Q-3.800 3-2.400 6.500 0 9 2.400 6.500 3.800 3 2.600-3z" fill="${skin}"/><path d="M-.8 4v3M1 4v3" stroke="${tan}" stroke-width=".8" stroke-linecap="round"/>`,
    fist: `<rect x="-3.800" y="-3" width="7.600" height="7.400" rx="3" fill="${skin}"/><path d="M-1.600 1.500v2.500M.4 1.500v2.500M2.200 1.500v2" stroke="${tan}" stroke-width=".8" stroke-linecap="round"/>`,
    index: `<rect x="-3.600" y="-3" width="7.200" height="7" rx="3" fill="${skin}"/><path d="M-1.500 2V10" stroke="${skin}" stroke-width="2.200" stroke-linecap="round"/><path d="M.8 1.500v2M2.500 1.500v1.500" stroke="${tan}" stroke-width=".8" stroke-linecap="round"/>`,
    open: `<path d="M-2.600-3L-3.300 3Q0 5.500 3.300 3L2.600-3z" fill="${skin}"/><path d="M-2.500 2.500L-3.600 7.500M-.8 3L-1.100 9M1 3L1.400 8.800M2.600 2.500L3.800 7.200M-2.800 0L-5.800 2.800" stroke="${skin}" stroke-width="1.900" stroke-linecap="round"/>`,
  },
  face = (
    c,
    p,
    d,
  ) => `<ellipse cx="${-13.5 + d * 0.3}" cy="1.500" rx="2.500" ry="3.500" fill="${tan}"/><ellipse cx="${13.5 + d * 0.1}" cy="1.500" rx="2.500" ry="3.500" fill="${tan}"/><path d="M-13.500-3Q-13.500-16 0-16T13.500-3Q13.500 8 7 13 0 17 -7 13-13.500 8-13.500-3z" fill="${skin}"/>
<g transform="translate(${d})"><g fill="#f0a08c" opacity=".55"><circle cx="-8" cy="6" r="2.500"/><circle cx="8" cy="6" r="2.500"/></g><g class="eye" fill="${ink}"><ellipse cx="-5" cy="1" rx="1.600" ry="2.200"/><ellipse cx="5" cy="1" rx="1.600" ry="2.200"/></g><circle cx="-4.500" cy=".2" r=".6" fill="#fff"/><circle cx="5.500" cy=".2" r=".6" fill="#fff"/><path class="brow" d="M-7.500-3.800q2.500-1.600 4.600-.3M2.900-4.100q2.300-1.300 4.600.3" fill="none" stroke="${ink}" stroke-width="1.100" stroke-linecap="round"/><path d="M.3 2.500q1.500 2.800-.8 3.200" fill="none" stroke="${tan}" stroke-width="1.200" stroke-linecap="round"/>
${c.calm ? `<path class="yes" d="M-4.200 8.200q4.200 3.800 8.400 0" fill="none" stroke="#8c2f3c" stroke-width="1.500" stroke-linecap="round"/>` : '<path class="yes" d="M-4 7.800Q0 9 4 7.800 3.300 12 0 12T-4 7.800z" fill="#8c2f3c"/><path class="yes" d="M-3.300 8.100Q0 9 3.300 8.100L3 9.300H-3z" fill="#fff"/>'}${c.lash ? `<path d="M-6.600-.4l-1.700-1.100M6.600-.4l1.700-1.100" stroke="${ink}" stroke-width="1" stroke-linecap="round"/>` : ''}${c.old ? `<path d="M-9.500.5l-1.800-.8M-9.300 2.200l-1.900.4M9.500.5l1.800-.8M9.300 2.200l1.900.4M-6.500 7q-1 2 .2 3.600M6.500 7q1 2-.2 3.600M-3.500-8.500h7" fill="none" stroke="${tan}" stroke-width="1" stroke-linecap="round"/>` : ''}<ellipse class="no" cy="9.800" rx="1.700" ry="2" fill="#8c2f3c"/>${c.hair === 'bob' ? `<g fill="none" stroke="${ink}" stroke-width="1.100"><circle cx="-5" cy="1" r="4.300"/><circle cx="5" cy="1" r="4.300"/><path d="M-.9.4q.9-.8 1.800 0"/></g>` : ''}</g>`,
  // The face seen from the side, looking to the right
  profile = (c) =>
    `<path d="M-5 15Q-14 9-13.500-3-13-16 1-16 12-16 12.500-6 12.600-3 13.200-1L16 4Q16.500 5.800 13.800 6.200L14 8.200Q14.400 9.800 13 10.500 13.200 14.500 8.500 15.500 2 17-5 15z" fill="${skin}"/><circle cx="6" cy="7" r="2.600" fill="#f0a08c" opacity=".55"/><g class="eye" fill="${ink}"><ellipse cx="8.800" cy=".8" rx="1.400" ry="2.200"/></g><circle cx="9.200" cy="0" r=".6" fill="#fff"/><path class="brow" d="M6-4q2.500-1.600 5-.2" fill="none" stroke="${ink}" stroke-width="1.100" stroke-linecap="round"/>${c.calm ? '<path class="yes" d="M13.200 9.600q-3 2-5.800-.6" fill="none" stroke="#8c2f3c" stroke-width="1.400" stroke-linecap="round"/>' : '<path class="yes" d="M13.700 8.300Q10 9.300 7.400 8.300 8.400 12.200 13 11z" fill="#8c2f3c"/>'}<ellipse class="no" cx="12" cy="9.800" rx="1.500" ry="1.700" fill="#8c2f3c"/>${c.lash ? `<path d="M9.800-1l1.500-1.200" stroke="${ink}" stroke-width="1" stroke-linecap="round"/>` : ''}`,
  head = (c, p, h) => {
    const d = p.look || 0,
      [back, front, flank] = hairs[c.hair],
      tone = c.tone ? ` style="fill:${c.tone}"` : '',
      k = p.aide ? '' : 'hd'
    return joint(
      p.side ? -1 : 0,
      10,
      h,
      k,
      `<g transform="translate(${p.side ? 1 : 0} -10)">${p.side ? `${profile(c)}<g class="hair"${tone}>${flank}</g><ellipse cx="-3" cy="2.500" rx="2.600" ry="3.600" fill="${tan}"${c.hair === 'bob' ? ' opacity="0"' : ''}/>${c.hair === 'bob' ? `<path d="M0 .5h5" stroke="${ink}" stroke-width="1.100"/><circle cx="9" cy="1" r="4.200" fill="none" stroke="${ink}" stroke-width="1.100"/>` : ''}` : `<g class="hair"${tone}>${back}</g>${face(c, p, d)}<g class="hair"${tone}>${front}</g>`}${p.hat ? helmet(p.hat, p.side) : ''}</g>`,
    )
  },
  person = (who, act, more = {}) => {
    const c = cast[who],
      p = { ...acts[act], ...more },
      { t, l } = c,
      a = c.a * (p.near || 1),
      n = p.n || 12,
      w = p.side ? c.sh * 0.68 : c.sh,
      lean = +(p.lean || 0),
      [tx, ty, kx, ky = Math.abs(kx)] = p.host || [0, 0, 1],
      g = (x, y) => [(x - tx) / kx, (y - ty) / ky],
      f = [...Array(n + 1)].map((_, i) => p.at(i / n, c, g, p)),
      sx = p.side ? 0 : w - 2.5,
      sy = -t + 6,
      b = a + 1,
      back = ([x, y]) => {
        const q = (-lean * Math.PI) / 180
        return [
          x * Math.cos(q) - y * Math.sin(q),
          x * Math.sin(q) + y * Math.cos(q),
        ]
      },
      arm = (k, x, s, i) => {
        if (!p.side && (f[0][k][1] < sy - 5 || (p.flip && i))) s = -s
        const q = f.map((v) => {
            const [X, Y] = back(v[k])
            return reach(X - x, Y - sy, a, b, s)
          }),
          far = p.side ? k === 'L' : k === 'R',
          cloth = far ? c.dark : c.top,
          J = p.aide ? '' : k
        return `<g transform="rotate(${lean})">${joint(
          x,
          sy,
          q.map((v) => v[0]),
          J && 'a' + J,
          bone(a, 7, 6, c.long ? cloth : skin) +
            joint(
              0,
              a,
              q.map((v) => v[1]),
              J && 'f' + J,
              `<g transform="translate(0 ${b - 1})${i && !p.side ? ' scale(-1 1)' : ''}">${hands[(p.hand || [])[i] || 'rest']}</g>${bone(b - 2.5, 6, 4.6, skin)}${c.long ? bone(b - 5, 6.8, 6, cloth) : ''}`,
            ) +
            bone(c.long ? a : a * 0.62, 8.6, c.long ? 6.8 : 8.4, cloth),
        )}</g>`
      },
      shoe = p.side
        ? `<path d="M-4.300-3.500H3.300Q4 .2 9.500 1 12.500 2 12.300 5H-5Q-6 0-4.300-3.500z" fill="${c.shoe}"/><path d="M-5 4.500H12.300" stroke="#33203a" stroke-opacity=".35" stroke-width="1.500"/>`
        : `<path d="M-4-3.500H4Q6.800 2 5.500 5H-5.500Q-6.800 2-4-3.500z" fill="${c.shoe}"/><path d="M-5.500 4.500H5.500" stroke="#33203a" stroke-opacity=".35" stroke-width="1.500"/>`,
      leg = (k, x) => {
        const far = p.side && k === 'l',
          m = p.sit ? l * 0.36 : l,
          q = f.map((v) =>
            v[k]
              ? reach(v[k][0] - x, v[k][1], l, l, -1)
              : p.sit
                ? [x < 0 ? 4 : -4, x < 0 ? -4 : 4]
                : [0, 0],
          ),
          K = k.toUpperCase(),
          shorts = c.shin !== c.thigh
        return joint(
          x,
          0,
          q.map((v) => v[0]),
          't' + K,
          (shorts ? '' : bone(m, 10.5, 8.6, c.thigh)) +
            joint(
              0,
              m,
              q.map((v) => v[1]),
              's' + K,
              bone(l - 1, shorts ? 7 : 8.6, shorts ? 5 : 6.6, c.shin) +
                joint(
                  0,
                  l,
                  f.map((v, i) =>
                    v[k] ? (v[k][2] || 0) - q[i][0] - q[i][1] : 0,
                  ),
                  'g' + K,
                  shoe,
                ),
            ) +
            (shorts
              ? bone(m - 1, 11, 10, c.thigh) +
                `<path d="M-5 ${m - 2}h10l.5 6h-11z" fill="${c.thigh}"/>`
              : '') +
            (far ? `<path d="M-5 0H5V${m}H-5z" fill="none"/>` : ''),
        )
      },
      // Sitting on the floor with the legs crossed
      crossed = () => {
        const o = c.skirt ? skin : c.thigh,
          h = (s) =>
            `<path d="M${s * 5}-1Q${s * (w + 12)} 1 ${s * (w + 11)} 9 ${s * (w + 6)} 15 ${-s * 4} 13" fill="none" stroke="${o}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><path d="M${-s * 4} 13l${-s * 7} 1.500" stroke="${skin}" stroke-width="6.500" stroke-linecap="round"/>`
        return (
          `<ellipse cy="8" rx="${w + 6}" ry="7" fill="${o}"/>` +
          h(-1) +
          `<path d="M4 9.500Q${w + 4} 9 ${w + 9} 4" fill="none" stroke="#1b1030" stroke-opacity=".18" stroke-width="1.300"/>` +
          h(1) +
          (c.skirt
            ? `<path d="M${-w + 1}-7Q${-w - 16} 2 ${-w - 14} 8 0 13 ${w + 14} 8 ${w + 16} 2 ${w - 1}-7z" fill="${c.top}"/><path d="M${w * 0.45}-7Q${w * 0.7} 4 ${w * 0.7} 10L${w + 14} 8Q${w + 16} 2 ${w - 1}-7z" fill="${c.dark}"/>`
            : '')
        )
      },
      trunk = p.side
        ? `<path d="M-3 ${-t}Q${-w - 2} ${-t + 3} ${-w - 0.5} ${-t + 15}Q${-w + 1.5} -9 ${-w} 3 0 6 ${w} 3 ${w - 1} -9 ${w + 1} ${-t + 16} ${w} ${-t + 3} 4 ${-t}z" fill="${c.top}"/><path d="M-3 ${-t}Q${-w - 2} ${-t + 3} ${-w - 0.5} ${-t + 15}Q${-w + 1.5} -9 ${-w} 3L${-w + 5} 4.500Q${-w + 7} -10 ${-w + 5} ${-t + 15} ${-w + 4} ${-t + 4} 0 ${-t}z" fill="${c.dark}"/>${c.skirt ? `<path d="M${-w}-5Q${-w - 4} 8 ${-w - 2} 9L${w + 7} 8Q${w + 6}-3 ${w - 1}-6z" fill="${c.top}"/>` : ''}`
        : `<path d="M-5 ${-t}Q${-w} ${-t} ${-w} ${-t + 9}L${-w * 0.8} -12 ${-w * 0.86} 3Q0 6 ${w * 0.86} 3L${w * 0.8} -12 ${w} ${-t + 9}Q${w} ${-t} 5 ${-t} 0 ${-t + 4} -5 ${-t}z" fill="${c.top}"/><path d="M5 ${-t}Q${w} ${-t} ${w} ${-t + 9}L${w * 0.8}-12 ${w * 0.86} 3 ${w * 0.5} 4.200Q${w * 0.35}-14 ${w * 0.55} ${-t + 8}z" fill="${c.dark}"/>${c.skirt ? `<path d="M${-w * 0.82}-8L${-w - 4} 12Q0 16 ${w + 4} 12L${w * 0.82}-8z" fill="${c.top}"/><path d="M${w * 0.45}-7L${w * 0.6} 14Q${w} 13.500 ${w + 4} 12L${w * 0.82}-8z" fill="${c.dark}"/>` : ''}`,
      lap = p.sit
        ? `<path d="M${-w * 0.86}-4H${w * 0.86}L${w * 0.8} ${l * 0.36 + 3}Q${w * 0.4} ${l * 0.36 + 8} 1 ${l * 0.36 + 3}V6H-1V${l * 0.36 + 3}Q${-w * 0.4} ${l * 0.36 + 8} ${-w * 0.8} ${l * 0.36 + 3}z" fill="${c.thigh}"/>`
        : c.skirt || p.floor
          ? ''
          : `<path d="M${-w * 0.86} 0H${w * 0.86}L${w * 0.86} 5Q0 9 ${-w * 0.86} 5z" fill="${c.thigh}"/>`,
      hip = p.side ? 0 : w * 0.44,
      top = `<g transform="rotate(${lean})">${trunk}<path d="M-4 ${-t - 7}H4.200L4.500 ${-t + 1}Q0 ${-t + 4.5}-4.500 ${-t + 1}z" fill="${tan}"/><g transform="translate(${p.side ? 2.5 : 0} ${-t - 15 * c.hd}) scale(${c.hd})">${head(
        c,
        p,
        f.map((v) => v.h || 0),
      )}</g></g>`,
      mid = Object.entries(p.mid?.(c) || {})
        .map(([k, v]) =>
          thing(
            f.map((q) => q.P?.[k] || []),
            v,
          ),
        )
        .join(''),
      legs = p.floor ? '' : leg('l', -hip) + leg('r', hip),
      body = p.side
        ? arm('L', sx, 1, 0) +
          legs +
          (c.skirt
            ? ''
            : `<ellipse cy="1" rx="${w - 1.8}" ry="7" fill="${c.thigh}"/>`) +
          top
        : legs + lap + top + (p.floor ? crossed() : ''),
      arms =
        (p.low?.(c) || '') +
        (p.side ? '' : arm('L', -sx, 1, 0)) +
        mid +
        arm('R', sx, p.side ? 1 : -1, 1),
      y = f.map((v) => [0, v.y || 0])
    return `<g class="${p.side ? 'side' : ''}" style="--t:${p.t}s">${thing(y, (p.part !== 'arms' ? body : '') + (p.part !== 'body' ? arms : ''))}</g>`
  },
  // A person as a picture of their own: standing on the bottom edge, or from the waist up
  figure = (who, act, cls = '', bust, more) => {
    const c = cast[who],
      top = -c.t - 34 * c.hd - 5
    return `<svg class="${cls}" viewBox="${bust ? `-30 ${top} 60 ${bust}` : `-42 ${top} 84 ${2 * c.l + 5 - top}`}" aria-hidden="true"><g class="p">${person(who, act, more)}</g></svg>`
  }
export { S, joint, thing, person, figure }
