import { figure, person } from '../../shared/people/people.js'
import { elephant } from './elephant.js'

const hero = document.querySelector('.hero'),
  wait = (ms) => new Promise((r) => setTimeout(r, ms)),
  $ = (i) => document.getElementById(i),
  ear = (t) =>
    `<button class="ear" data-say="${t}" aria-label="Nghe: ${t}"><svg aria-hidden="true"><use href="#ear"/></svg></button>`

// Registered as colours so the whole scene can fade from one sky to the next
for (const v of 's1 s2 s3 s4 ink on-sky bg band act on-act far near deep on-deep wall side room room2 orb'.split(
  ' ',
))
  window.CSS?.registerProperty?.({
    name: '--' + v,
    syntax: '<color>',
    inherits: true,
    initialValue: '#000',
  })

const crowd = ['be', 'an', 'chi', 'me']
for (const e of document.querySelectorAll('[data-who]')) {
  const d = e.dataset,
    nums = (s) => s?.match(/-?[\d.]+/g).map(Number)
  e.innerHTML = person(d.who, d.do, {
    hat: d.hat,
    part: d.part,
    hug: nums(d.hug),
    peg: nums(d.peg),
    host: nums((e.closest('[transform]') || e).getAttribute('transform')),
  })
}
$('ella').innerHTML = elephant()

// Sky: follows Vietnam time until the visitor picks one
const skies = [
  ['sang', 'Sáng', 5, '#eaf5ff'],
  ['trua', 'Trưa', 11, '#1546c8'],
  ['chieu', 'Chiều', 15, '#fff3c4'],
  ['toi', 'Tối', 18, '#101b3a'],
]
const h = +new Intl.DateTimeFormat('en', {
  hour: 'numeric',
  hourCycle: 'h23',
  timeZone: 'Asia/Ho_Chi_Minh',
}).format()
const now = (skies.findLast((s) => h >= s[2]) || skies[3])[0]
// The strip around the clock on phones takes the colour of the sky
const paint = (t) => {
  document.body.dataset.t = t
  document
    .querySelector('meta[name="theme-color"]')
    .setAttribute('content', skies.find((s) => s[0] === t)[3])
}
paint(now)
$('sky').innerHTML = skies
  .map(
    ([v, n]) =>
      `<label><input type="radio" name="sky" id="sky-${v}" value="${v}"${v === now ? ' checked' : ''}>${n}</label>`,
  )
  .join('')
const looks = (on) => {
  $('looks').hidden = !on
  $('lookb').setAttribute('aria-expanded', on)
}
$('lookb').onclick = () => looks($('looks').hidden)
document.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('#look')) looks(false)
})
$('look').onkeydown = (e) => {
  if (e.key === 'Escape') {
    looks(false)
    $('lookb').focus()
  }
}
$('sky').onchange = (e) => paint(e.target.value)

// Real questions from the lessons. o: [answer, why it is wrong]; no reason = right answer
const L = [
  {
    who: 'Mầm non',
    t: 'Sáu màu sắc',
    ask: 'Nghe, rồi chạm vào hình đúng màu.',
    en: 'It is blue.',
    say: 'It is blue.',
    pic: ['berry', 'chick', 'whale'],
    o: [
      ['quả dâu', 'Quả dâu màu đỏ, là *red*. Con tìm *blue* nhé.'],
      ['gà con', 'Gà con màu vàng, là *yellow*. Con tìm *blue* nhé.'],
      ['cá voi'],
    ],
    ok: '*Blue* là xanh dương, như con cá voi này.',
    said: 'It is blue!',
    x: 240,
    head: [214, 677],
  },
  {
    who: 'Lớp 4',
    t: 'Hôm qua mình đã làm gì?',
    ask: 'Câu nào kể việc đã làm xong?',
    o: [
      [
        'Yesterday I clean my room.',
        'Có *yesterday* thì *clean* phải thêm *-ed*.',
      ],
      ['I cleaned my room.'],
      [
        'I clean my room every day.',
        'Câu này kể việc ngày nào cũng làm, chưa phải việc đã làm xong.',
      ],
    ],
    ok: '*cleaned* có đuôi *-ed*, nên việc đã làm xong.',
    said: 'I cleaned my room.',
    x: 249,
    head: [249, 524],
  },
  {
    who: 'Lớp 11',
    t: 'Fact hay opinion?',
    ask: 'Câu này là sự thật hay ý kiến?',
    en: 'Hanoi is the most beautiful city in Vietnam.',
    say: 'Hanoi is the most beautiful city in Vietnam.',
    o: [
      [
        'Fact: sự thật, kiểm chứng được',
        '“Đẹp nhất” thì đo bằng gì? Mỗi người sẽ trả lời khác nhau.',
      ],
      ['Opinion: ý kiến của người viết'],
    ],
    ok: '*most beautiful* là đánh giá riêng, không kiểm chứng được.',
    said: 'It is an opinion.',
    x: 276,
    head: [300, 380],
  },
  {
    who: 'Người lớn',
    t: 'Đảo ngữ để nhấn mạnh',
    ask: 'Chọn từ còn thiếu.',
    en: 'Never ___ such a beautiful sunset.',
    o: [
      ['I have seen', '*Never* đứng đầu câu thì *have* phải lên trước *I*.'],
      ['have I seen'],
      ['I saw', 'Câu này cần *have*, và *have* đứng trước *I*.'],
    ],
    ok: '*Never have I seen*: đảo lên để nhấn mạnh.',
    said: 'Never have I seen such a beautiful sunset.',
    x: 238,
    head: [238, 238],
  },
]
// One sample for each school grade, written for this page (not taken from the placement tests)
L.push(
  ...[
    [
      'Số nào là “three”?',
      'three',
      [['2', '2 là *two*.'], ['3'], ['5', '5 là *five*.']],
      '*three* là số 3.',
    ],
    [
      'Từ nào nghĩa là “con cá”?',
      '',
      [['bird', '*bird* là con chim.'], ['fish'], ['dog', '*dog* là con chó.']],
      '*fish* là con cá.',
    ],
    [
      'Chọn từ còn thiếu.',
      'This is my mother. ___ is a teacher.',
      [
        ['He', '*He* dùng cho nam.'],
        ['It', '*It* dùng cho đồ vật, con vật.'],
        ['She'],
      ],
      'Mẹ là nữ nên dùng *She*.',
    ],
    [
      'Chọn từ còn thiếu.',
      'I get up ___ six o’clock.',
      [
        ['at'],
        ['on', '*on* dùng với ngày, như *on Monday*.'],
        ['in', '*in* dùng với buổi, tháng, năm.'],
      ],
      'Giờ cụ thể thì dùng *at*.',
    ],
    [
      'Chọn từ còn thiếu.',
      'She ___ to school by bike every day.',
      [
        ['go', 'Với *She*, *go* phải thêm *-es*.'],
        ['goes'],
        ['going', '*going* cần có *is* đứng trước.'],
      ],
      'Việc hằng ngày, với *She*: *go* thành *goes*.',
    ],
    [
      'Chọn từ còn thiếu.',
      'There ___ two books on the table.',
      [
        ['is', '*is* dùng khi chỉ có một vật.'],
        ['be', '*be* phải đổi theo câu.'],
        ['are'],
      ],
      '*two books* là nhiều, nên dùng *are*.',
    ],
    [
      'Chọn từ còn thiếu.',
      'My room is ___ than yours.',
      [
        ['bigger'],
        ['big', 'Có *than* thì phải dùng dạng so sánh hơn.'],
        ['biggest', '*biggest* là to nhất, không đi với *than*.'],
      ],
      'So sánh hơn: *big* thành *bigger*.',
    ],
    [
      'Chọn từ còn thiếu.',
      'I enjoy ___ to music.',
      [
        ['listen', 'Sau *enjoy* cần dạng có đuôi *-ing*.'],
        ['listening'],
        ['to listen', '*enjoy* không đi với *to*.'],
      ],
      'Sau *enjoy*, động từ thêm *-ing*.',
    ],
    [
      'Chọn từ còn thiếu.',
      'I wish I ___ a bird.',
      [
        ['am', 'Sau *wish* phải lùi về quá khứ.'],
        ['will be', 'Ước về hiện tại không dùng *will*.'],
        ['were'],
      ],
      'Điều ước trái với hiện tại: *wish* đi với *were*.',
    ],
    [
      'Chọn từ còn thiếu.',
      'The letter ___ yesterday.',
      [
        ['was sent'],
        ['sent', 'Lá thư không tự gửi, cần thể bị động.'],
        ['is sent', 'yesterday là hôm qua, phải dùng *was*.'],
      ],
      'Bị động ở quá khứ: *was sent*.',
    ],
    [
      'Chọn từ còn thiếu.',
      'He asked me where ___.',
      [
        ['did I live', 'Câu hỏi gián tiếp không đảo *did* lên trước.'],
        ['I lived'],
        ['do I live', 'Phải lùi thì và không đảo *do* lên trước.'],
      ],
      'Câu hỏi gián tiếp giữ thứ tự: *I lived*.',
    ],
    [
      'Chọn từ còn thiếu.',
      'If I had known, I ___ you.',
      [
        ['will call', 'Việc đã qua rồi, không dùng *will*.'],
        ['would call', 'Việc ở quá khứ, còn thiếu *have*.'],
        ['would have called'],
      ],
      'Điều không có thật trong quá khứ: *would have called*.',
    ],
  ].map(([ask, en, o, ok], i) => ({
    grade: i + 1,
    who: `Lớp ${i + 1}`,
    ask,
    en,
    say: i ? '' : en,
    o,
    ok,
  })),
)
let cur = 1
const next = () => (cur < 4 ? (cur + 1) % 4 : 4 + ((cur - 3) % 12))
const en = (t) => t.replace(/\*(.+?)\*/g, '<b lang="en">$1</b>')
const draw = () => {
  const l = L[cur]
  $('grades').innerHTML = L.slice(4)
    .map(
      (l, i) =>
        `<button data-i="${i + 4}" aria-label="${l.who}" aria-pressed="${i + 4 === cur}">${l.grade}</button>`,
    )
    .join('')
  $('who').innerHTML = L.slice(0, 4)
    .map(
      (l, i) =>
        `<button data-i="${i}" aria-pressed="${i === cur}">${figure(crowd[i], i === cur ? 'lift' : 'stand', '', 68)}<span><b>${l.who}</b><small>${l.t}</small></span></button>`,
    )
    .join('')
  $('card').innerHTML =
    `${figure(crowd[cur < 4 ? cur : cur < 9 ? 1 : 2], 'wave', 'star')}<p${l.en ? '' : ' class="q"'}>${l.ask}</p>${l.en ? `<div class="row"><span class="q" lang="en">${l.en}</span>${l.say ? ear(l.say) : ''}</div>` : ''}<div class="opts${l.pic ? ' pic' : ''}">${l.o.map(([t], i) => `<button class="opt" data-o="${i}">${l.pic ? `<svg viewBox="0 0 100 80" aria-hidden="true"><use href="#${l.pic[i]}"/></svg>` : ''}${t}</button>`).join('')}</div><div class="note" id="note">Chọn sai cũng không sao, bạn sẽ được giảng lại.</div>`
}
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches
const burst = (host, x, y, n, size, hue) => {
  if (calm) return
  for (let i = 0; i < n; i++) {
    const e = document.createElement('i'),
      a = (i / n) * 6.3,
      d = size * (0.45 + Math.random() * 0.55)
    e.className = hue ? 'spark' : 'bit'
    e.style.cssText = `left:${x}px;top:${y}px;color:${hue ?? ['#ffcf5c', '#e0567a', '#4a9bee', '#ff8a4c', '#5fd08a'][i % 5]};--a:${a}rad;--d:${d}px;--x:${Math.cos(a) * d}px;--y:${Math.sin(a) * d}px;--r:${Math.random() * 700}deg`
    e.onanimationend = () => e.remove()
    host.append(e)
  }
}
const party = (b) =>
  burst(
    $('card'),
    b.offsetLeft + b.offsetWidth / 2,
    b.offsetTop + b.offsetHeight / 2,
    26,
    240,
  )
const pick = (i) => {
  cur = i
  draw()
  if ($('room').open) go(i)
}
$('who').onclick = (e) => {
  const b = e.target.closest('button')
  if (b) {
    pick(+b.dataset.i)
    $('who').children[cur].focus()
  }
}
$('grades').onclick = (e) => {
  const b = e.target.closest('button')
  if (b) {
    pick(+b.dataset.i)
    $('grades').children[cur - 4].focus()
  }
}

// Walk in: the tapped floor grows to fill the screen, then the camera moves from floor to floor
const house = document.querySelector('.house'),
  helped = new Set(),
  wide = () => innerWidth > 900
$('scene').innerHTML = house.innerHTML
  .replace(/<g class="bub">.*?<\/g>|<text.*?<\/text>/gs, '')
  .replace(/<(\/?)a\b/g, '<$1g')
let box,
  view,
  shot = 0
const cut = () =>
  parseFloat(getComputedStyle($('room')).getPropertyValue('--cut')) / 100
const full = (i) => {
  const w = document.documentElement.clientWidth,
    h = innerHeight * (wide() ? 1 : cut() + 0.04),
    vw = (118 * w) / h,
    x = L[i].x - vw * (wide() ? 0.28 : 0.5)
  return [
    [0, 0, w, h],
    [wide() ? Math.max(124, Math.min(x, 470 - vw)) : x, 642 - 142 * i, vw, 118],
  ]
}
const show = () => {
  const c = $('scene').style
  ;[c.left, c.top, c.width, c.height] = box.map((v) => v + 'px')
  $('scene').setAttribute('viewBox', view.join(' '))
  $('scene').setAttribute('preserveAspectRatio', 'xMidYMid slice')
}
const move = (b, v, ms) =>
  new Promise((done) => {
    const id = ++shot,
      b0 = box,
      v0 = view,
      t0 = performance.now(),
      mix = (p, q, k) => p.map((n, i) => n + (q[i] - n) * k)
    const f = (t) => {
      if (id !== shot) return done()
      const k = calm ? 1 : Math.min(1, Math.max(0, (t - t0) / ms)),
        e = k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2
      box = mix(b0, b, e)
      view = mix(v0, v, e)
      show()
      if (k < 1) requestAnimationFrame(f)
      else done()
    }
    f(t0)
  })
const mood = (m) => {
  for (const x of [$('scene'), document.querySelector('.star')]) {
    x.classList.remove('ask', 'joy', 'hmm')
    if (m) x.classList.add(m)
  }
}
const crew = (n) =>
  ($('helped').innerHTML = L.slice(0, 4)
    .map(
      (l, i) =>
        `<button data-i="${i}" aria-current="${i === cur}" aria-label="Phòng ${l.who}${helped.has(i) ? ', đã giúp' : ''}" class="${helped.has(i) ? 'y' : ''}${i === n ? ' new' : ''}">${figure(crowd[i], 'stand', 'still', 62)}</button>`,
    )
    .join(''))
$('helped').onclick = (e) => {
  const b = e.target.closest('button')
  if (b && +b.dataset.i !== cur) pick(+b.dataset.i)
}
// The bubble sits above the head of the person who speaks, and stays on the screen
const talkTo = (t) => {
  const e = $('said'),
    [, , w, h] = box,
    [x, y, vw, vh] = view,
    [hx, hy] = L[cur].head
  e.textContent = t
  const half = e.offsetWidth / 2,
    px = ((hx - x) / vw) * w,
    edge = wide() ? $('card').offsetLeft - 12 : w,
    cx = Math.min(Math.max(px, half + 12), edge - half - 12)
  e.style.left = cx + 'px'
  e.style.top = Math.max(12, ((hy - y) / vh) * h - 26 - e.offsetHeight) + 'px'
  e.style.setProperty('--at', px - cx + half + 'px')
}
const go = async (i) => {
  mood()
  $('said').textContent = ''
  crew()
  await move(...full(i), 900)
  if (cur === i) {
    talkTo('Help me, please!')
    mood('ask')
    setTimeout(() => $('scene').classList.remove('ask'), 3200)
  }
}
const floor = (i) => {
  const q = house.querySelector(`a[data-i="${i}"]>rect`).getBoundingClientRect()
  return [
    [q.x, q.y, q.width, q.height],
    [136, 642 - 142 * i, 268, 126],
  ]
}
// Both drawings of the house keep the same beat, so nothing jumps when one replaces the other
const beat = () => {
  const q = '.p,.j,.pr,.tail,.leaf,.swim',
    a = house.querySelectorAll(q)
  $('scene')
    .querySelectorAll(q)
    .forEach((x, i) => {
      const p = x.getAnimations()[0],
        o = a[i].getAnimations()[0]
      if (p && o && o.animationName === p.animationName)
        p.currentTime = o.currentTime
    })
}
const enter = async (i) => {
  const m = $('room')
  ;[box, view] = floor(i)
  show()
  m.classList.add('moving')
  m.append($('card'))
  m.showModal()
  beat()
  $('out').focus()
  pick(i)
  await wait(calm ? 0 : 900)
  m.classList.remove('moving')
}
const leave = async () => {
  const m = $('room')
  if (!m.open || m.classList.contains('moving')) return
  stop()
  m.classList.add('moving')
  const q = floor(cur)[0]
  if (q[1] < 0 || q[1] + q[3] > innerHeight)
    house.scrollIntoView({ block: 'center', behavior: 'instant' })
  mood()
  beat()
  await move(...floor(cur), 700)
  m.close()
}
for (const t of ['wheel', 'touchmove'])
  $('room').addEventListener(
    t,
    (e) => {
      if (!e.target.closest('.card')) e.preventDefault()
    },
    { passive: false },
  )
$('room').oncancel = (e) => {
  e.preventDefault()
  leave()
}
$('room').onclose = () => {
  document.querySelector('.try').append($('card'))
  $('room').classList.remove('moving')
}
$('out').onclick = leave
$('enter').onclick = () => enter(0)
house.onclick = (e) => {
  const a = e.target.closest('a')
  if (a) {
    e.preventDefault()
    enter(+a.dataset.i)
  }
}
addEventListener('resize', () => {
  if ($('room').open) {
    ;[box, view] = full(cur)
    show()
    talkTo($('said').textContent)
  }
})

// Everyone helped: night falls and fireworks go up. New Year wishes on 31 December and 1 January
const day = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
  }).format(new Date()),
  eve = day.endsWith('12-31'),
  newYear = eve || day.endsWith('01-01')
const fireworks = async () => {
  const q = house.getBoundingClientRect(),
    o = hero.getBoundingClientRect()
  for (let i = 0; i < 14; i++) {
    burst(
      hero,
      q.x - o.x + q.width * (-0.15 + Math.random() * 1.15),
      q.y - o.y + q.height * (-0.02 + Math.random() * 0.3),
      34,
      (130 + Math.random() * 110) * Math.min(1, q.width / 480),
      ['#ffcf5c', '#ff8fb0', '#8fc4ff', '#ffb27a', '#8ff0b4'][i % 5],
    )
    await wait(420)
  }
}
const finale = async () => {
  if (!document.body.matches('[data-t=toi]')) {
    $('sky-toi').click()
    await wait(calm ? 0 : 800)
  }
  await leave()
  if ($('cheer').parentNode.getBoundingClientRect().top < 0)
    house.scrollIntoView({
      block: 'start',
      behavior: calm ? 'instant' : 'smooth',
    })
  $('cheer').textContent =
    document.body.dataset.tet === '1'
      ? 'Chúc mừng năm mới!'
      : newYear
        ? `Happy New Year ${+day.slice(0, 4) + eve}!`
        : 'Cả nhà giỏi quá!'
  helped.clear()
  fireworks()
}

$('card').onclick = (e) => {
  const b = e.target.closest('[data-o]')
  if (e.target.closest('.next'))
    return cur < 4 && helped.size === 4 ? finale() : pick(next())
  if (!b) return
  const l = L[cur],
    why = l.o[b.dataset.o][1]
  for (const x of $('card').querySelectorAll('.opt'))
    x.classList.remove('w', 'r')
  b.classList.add(why ? 'w' : 'r')
  mood(why ? 'hmm' : 'joy')
  if (!why) {
    party(b)
    if (cur < 4) helped.add(cur)
    if ($('room').open) {
      crew(cur)
      talkTo(l.said)
      speak(l.said)
    }
  }
  $('note').innerHTML = why
    ? `<strong>Chưa đúng, thử lại nhé</strong>${en(why)}`
    : `<strong>Đúng rồi</strong>${en(l.ok)}<br><button class="next">${cur < 4 && helped.size === 4 ? 'Cả nhà xong bài rồi, ra ngoài xem nhé' : ($('room').open ? 'Sang phòng ' : 'Thử câu của ') + L[next()].who}</button>`
  if ($('room').open)
    requestAnimationFrame(() => {
      const c = $('card'),
        n =
          $('note').getBoundingClientRect().bottom +
          16 -
          c.getBoundingClientRect().bottom
      if (n > 0) c.scrollTop += n
    })
}
draw()

$('stairs').innerHTML = [
  ['Khởi động', 'Nhớ lại điều đã biết.'],
  ['Gặp trong đời thật', 'Nghe một đoạn trò chuyện ngắn.'],
  ['Hiểu từng ý nhỏ', 'Mỗi lần một ý, có câu hỏi kiểm tra.'],
  ['Luyện tập', 'Có gợi ý trước, tự làm sau.'],
  ['Tự dùng', 'Nói hoặc viết câu của mình.'],
  ['Tổng kết', 'Từ khó sẽ quay lại để ôn.'],
]
  .map(
    ([b, s], i) =>
      `<li style="--i:${i}">${[figure('be', 'lift', 'up'), '', figure('an', 'cheer', 'up'), '', figure('chi', 'point', 'up'), figure('me', 'wave', 'up')][i]}<b>${b}</b><span>${s}</span></li>`,
  )
  .join('')

// Story: every word opens its meaning
const D = {
  ella: 'tên của bạn voi',
  is: 'là',
  a: 'một',
  big: 'to, lớn',
  elephant: 'con voi',
  she: 'cô ấy, bạn ấy',
  wants: 'muốn',
  new: 'mới',
  shoes: 'đôi giày',
  the: 'chỉ thứ đã nhắc tới',
  red: 'màu đỏ',
  green: 'màu xanh lá',
  are: 'thì, là',
  too: 'quá; cũng vậy',
  small: 'nhỏ, chật',
  her: 'của cô ấy',
  friends: 'những người bạn',
  make: 'làm ra',
  four: 'bốn',
  yellow: 'màu vàng',
}
$('story').innerHTML =
  'Ella is a big elephant. She wants new shoes. The red shoes are too small. The green shoes are too small, too. Her friends make four big yellow shoes.'.replace(
    /(\w+)([.,]?)/g,
    (_, w, p) =>
      `<span class="nb"><button aria-pressed="false">${w}</button>${p}</span>`,
  )
const words = $('story').querySelectorAll('button'),
  mean = (b) => {
    for (const x of words) x.setAttribute('aria-pressed', x === b)
    const w = b.textContent
    $('mean').innerHTML =
      `${ear(w)}<span><b lang="en">${w}</b>${D[w.toLowerCase()]}</span>`
  }
$('story').onclick = (e) => {
  if (e.target.matches('button')) mean(e.target)
}
mean(words[4])

const tick =
  '<svg viewBox="0 0 20 20" aria-label="có học"><path d="M3 11q3 1 5 5 2-8 10-13" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg>'
$('days').innerHTML = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
  .map(
    (d, i) =>
      `<span style="--i:${i}"${i === 3 || i === 5 ? '' : ' class="y"'}>${d}<i>${i === 3 || i === 5 ? '' : tick}</i></span>`,
  )
  .join('')

// Sections start moving when they come into view
const seen = new IntersectionObserver(
    (es) => {
      for (const e of es)
        if (e.isIntersecting) {
          e.target.classList.add('on')
          seen.unobserve(e.target)
        }
    },
    { threshold: 0.25 },
  ),
  lit = new IntersectionObserver(
    ([e]) => {
      if (e.isIntersecting) {
        e.target.classList.add('on')
        lit.disconnect()
      }
    },
    { threshold: 0.6 },
  )
lit.observe(document.querySelector('.house'))
document
  .querySelectorAll('#cach-hoc,#doc-truyen,#bo-me')
  .forEach((x) => seen.observe(x))

// Device voice, as in the app
const speak = (t, done) => {
  const v = window.speechSynthesis
  if (!v) return
  const u = new SpeechSynthesisUtterance(t)
  u.lang = 'en-US'
  u.rate = 0.85
  u.onend = done
  v.speak(u)
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-say]')
  if (!b) return
  stop()
  b.classList.add('now')
  setTimeout(() => b.classList.remove('now'), 1400)
  speak(b.dataset.say)
})

// Read along: speaks one sentence at a time and lights its words in turn
let run = 0
const mark = (w) => {
  for (const x of words) x.classList.toggle('now', x === w)
}
const stop = () => {
  run++
  window.speechSynthesis?.cancel()
  mark()
  $('read').textContent = 'Nghe cả truyện'
}
$('read').onclick = async () => {
  const on = $('read').textContent === 'Dừng'
  stop()
  if (on) return
  const me = run
  $('read').textContent = 'Dừng'
  for (const x of words) x.setAttribute('aria-pressed', false)
  for (let i = 0; i < words.length; ) {
    const line = []
    do line.push(words[i++])
    while (!line.at(-1).parentNode.textContent.endsWith('.'))
    let over = !window.speechSynthesis
    speak(
      line.map((w) => w.parentNode.textContent).join(' '),
      () => (over = true),
    )
    await wait(250)
    for (const w of line) {
      if (me !== run) return
      mark(w)
      await wait(240 + w.textContent.length * 32)
    }
    for (let k = 0; k < 15 && !over && me === run; k++) await wait(100)
    if (me !== run) return
  }
  stop()
}

// Street: two lanes, and the people in each vehicle chat. A line is [who speaks, from 0 back to 100 front; English; Vietnamese]
const wd = (l) =>
  new Intl.DateTimeFormat(l, {
    weekday: 'long',
    timeZone: 'Asia/Ho_Chi_Minh',
  }).format()
const cars = [
  {
    id: 'moto',
    w: 122,
    at: 0,
    name: 'scooter|xe máy',
    say: [
      [28, 'Are we there yet?', 'Mình đến nơi chưa ạ?'],
      [50, 'Almost! Five minutes.', 'Sắp rồi! Năm phút nữa.'],
      [28, 'I am hungry!', 'Con đói rồi!'],
      [50, 'Let’s have some pho!', 'Mình ăn phở nhé!'],
      [28, 'Yay! I love pho!', 'Hay quá! Con thích phở!'],
    ],
  },
  {
    id: 'bus',
    w: 210,
    at: 0.5,
    name: 'school bus|xe buýt trường',
    say: [
      [38, 'What day is it today?', 'Hôm nay thứ mấy?'],
      [60, `It’s ${wd('en-US')}!`, wd('vi') + '!'],
      [17, 'Did you do your homework?', 'Cậu làm bài tập chưa?'],
      [60, 'Oops! I forgot.', 'Ôi! Tớ quên mất.'],
      [83, 'Sit down, please!', 'Các em ngồi xuống nhé!'],
    ],
  },
  {
    id: 'bike',
    w: 112,
    at: 0.15,
    l: 1,
    name: 'bicycle|xe đạp',
    say: [
      [50, 'Look! A cat on the roof!', 'Nhìn kìa! Con mèo trên mái nhà!'],
      [26, 'Where? I can’t see it.', 'Đâu? Tớ không thấy.'],
      [50, 'Next to the water tank.', 'Cạnh bồn nước ấy.'],
      [26, 'Oh, it is so cute!', 'Ồ, dễ thương quá!'],
    ],
  },
  {
    id: 'car',
    w: 158,
    at: 0.65,
    l: 1,
    name: 'car|ô tô',
    say: [
      [38, 'Where are we going?', 'Mình đi đâu thế ạ?'],
      [64, 'To Grandma’s house.', 'Đến nhà bà.'],
      [38, 'Can I sing a song?', 'Con hát một bài nhé?'],
      [64, 'Sure! Sing in English!', 'Được chứ! Hát tiếng Anh nhé!'],
    ],
  },
]
const feast = {
  n: 0,
  say: [
    [53, 'The cakes are almost done!', 'Bánh sắp chín rồi!'],
    [91, 'It smells so good!', 'Thơm quá bà ơi!'],
    [39, 'Dad, more wood, please!', 'Bố ơi, thêm củi nhé!'],
    [80, 'Can I stay up all night?', 'Con thức cả đêm được không ạ?'],
    [67, 'The whole family is here!', 'Cả nhà mình đông đủ rồi!'],
  ],
  els: [document.querySelector('.feast .talk')],
}
cars.push(feast)
// At the feast the bubble sits over the speaker's head and leaves the girl who stands free
const seat = (t, x) => {
  const W = t.closest('.set').offsetWidth,
    w = t.offsetWidth,
    px = (W * x) / 100,
    cx = x < 45 ? px : Math.min(Math.max(px, W * 0.45 + w / 2), W - w / 2)
  t.style.left = cx + 'px'
  t.style.setProperty('--y', x < 45 ? '88%' : '62%')
  t.style.setProperty('--at', px - cx + w / 2 + 'px')
}
const line = (c) => {
  const [x, en, vi] = c.say[c.n % c.say.length]
  for (const t of c.els) {
    t.style.setProperty('--at', (c.l ? 100 - x : x) + '%')
    t.innerHTML = `<span lang="en">${en}</span><small>${vi}</small>`
    if (c === feast) seat(t, x)
    t.classList.remove('new')
    void t.offsetWidth
    t.classList.add('new')
  }
}
const park = (c, home) => {
  const e = document.createElement('button')
  e.className = 'car' + (c.l ? ' l' : '')
  e.style.cssText = `--w:${c.w}px;--b:${c.l ? 0.54 : 0.06};--s:calc(var(--T)*${-c.at} - 2s)`
  e.setAttribute('aria-label', 'Nghe ' + c.name.split('|')[1])
  e.innerHTML = `<svg viewBox="${$(c.id).getAttribute('viewBox')}" aria-hidden="true"><g>${c.id === 'moto' ? '<g class="tet pop"><path d="M24 72Q4 40 8 6m4 34q-14-8-16-22m20 30Q26 20 22 0" fill="none" stroke="#6b3f2a" stroke-width="4" stroke-linecap="round"/><g fill="#ff7fa0"><circle cx="8" cy="4" r="8"/><circle cx="-6" cy="18" r="8"/><circle cx="22" cy="-2" r="7"/><circle cx="10" cy="24" r="8"/><circle cx="0" cy="36" r="7"/><circle cx="20" cy="16" r="6"/></g></g>' : ''}${$(c.id).innerHTML}</g></svg><span class="talk" aria-hidden="true"></span>`
  ;(c.els ??= []).push(e.lastChild)
  e.onclick = () => {
    const [, en] = c.say[c.n % c.say.length]
    stop()
    speak(en)
  }
  home.append(e)
}
for (const [who, l, , from, hat, word] of [
  ['co', '', 0, -0.36, 'non', 'conical hat|nón lá'],
  ['chu', ' l', 0, -0.6, '', 'neighbor|chú hàng xóm'],
]) {
  const e = document.createElement('div')
  e.className = 'walker' + l
  e.dataset.word = word
  e.dataset.at = from
  e.innerHTML = figure(who, 'walk', '', 0, { hat })
  hero.append(e)
}
cars.forEach((c, i) => {
  if (c === feast) return
  c.n = i
  park(c, hero)
})
park(cars[0], document.querySelector('.end'))
cars.forEach(line)
setInterval(() => {
  if (!document.hidden)
    cars.forEach((c, i) => {
      c.n++
      setTimeout(line, i * 350, c)
    })
}, 3400)
// A bubble waits while it would cover the ground floor's label, the family's sign, or the vehicle in front
const clear = [
  house.querySelector('[data-i="0"] .bub'),
  house.querySelector('.sign'),
  document.querySelector('.set>svg'),
  document.querySelector('.fam'),
]
setInterval(() => {
  if (document.hidden) return
  const t = [...clear, ...document.querySelectorAll('.talk')].map((e) => [
    e,
    e.getBoundingClientRect(),
  ])
  t.forEach(([e, a], i) =>
    e.classList.toggle(
      'hush',
      t.some(
        ([f, b], j) =>
          j < i &&
          !(f === clear[2] && e === feast.els[0]) &&
          a.left < b.right + 6 &&
          b.left < a.right + 6 &&
          a.top < b.bottom &&
          b.top < a.bottom &&
          b.width &&
          b.right > 0 &&
          b.left < innerWidth,
      ),
    ),
  )
}, 160)
// Traffic light: on red, whoever comes up to the crossing stops, and the next one queues behind
const light = $('light'),
  phases = [
    ['go', 10],
    ['slow', 2],
    ['stop', 7],
  ],
  halt = (e, on) => {
    e.style.animationPlayState = on ? 'paused' : ''
    e.classList.toggle('wait', on)
  }
let phase = 0,
  left = phases[0][1]
const show1 = () => {
  light.dataset.on = phases[phase][0]
  $('left').textContent = left
}
show1()
if (!calm)
  setInterval(() => {
    if (document.hidden || hero.classList.contains('idle')) return
    if (!--left) {
      phase = (phase + 1) % 3
      left = phases[phase][1]
      if (!phase)
        [...hero.querySelectorAll('.car.wait')]
          .map((e) => [
            e,
            Math.abs(
              e.getBoundingClientRect().x - light.getBoundingClientRect().x,
            ),
          ])
          .sort((a, b) => a[1] - b[1])
          .forEach(([e], i) => setTimeout(halt, i * 900, e, false))
    }
    show1()
  }, 1000)
if (!calm)
  setInterval(() => {
    if (light.dataset.on !== 'stop' || document.hidden) return
    const z = hero.querySelector('.zebra').getBoundingClientRect(),
      q = [...hero.querySelectorAll('.car')].map((e) => ({
        e,
        b: e.getBoundingClientRect(),
        l: e.classList.contains('l'),
      }))
    for (const c of q) {
      if (c.e.classList.contains('wait')) continue
      const gap = c.l ? c.b.left - z.right : z.left - c.b.right,
        near = q.some(
          (o) =>
            o !== c &&
            o.l === c.l &&
            o.e.classList.contains('wait') &&
            ((g) => g > -6 && g < 20)(
              c.l ? c.b.left - o.b.right : o.b.left - c.b.right,
            ),
        )
      if ((gap > -4 && gap < 20) || near) halt(c.e, true)
    }
  }, 120)
const lanes = () => {
  const d = Math.max(innerWidth + 20, 820)
  document.body.style.setProperty('--D', d + 'px')
  document.body.style.setProperty('--T', (d + 260) / 78 + 's')
  for (const e of document.querySelectorAll('.walker')) {
    const t =
      (innerWidth + 90) /
      ((e.offsetHeight * 52) / 1.24 / e.firstChild.viewBox.baseVal.height)
    e.style.setProperty('--long', t + 's')
    e.style.setProperty('--from', t * e.dataset.at + 's')
  }
}
lanes()
addEventListener('resize', lanes)

// Tap a thing around the house to hear its English word
hero.addEventListener(
  'click',
  (e) => {
    if (e.target.closest('button,label,.look,nav a,.say a')) return
    const t = document
      .elementsFromPoint(e.clientX, e.clientY)
      .map((x) => x.closest('[data-word]'))
      .find(Boolean)
    if (!t || (e.target.closest('.house a') && !t.closest('.tet'))) return
    e.preventDefault()
    e.stopPropagation()
    let [en, vi] = t.dataset.word.split('|')
    if (en === 'sun' && document.body.dataset.t === 'toi')
      [en, vi] = ['moon', 'mặt trăng']
    const o = hero.getBoundingClientRect(),
      w = document.createElement('span')
    hero.querySelector('.word')?.remove()
    w.className = 'word'
    w.style.top = Math.max(e.clientY - o.y, 60) + 'px'
    w.innerHTML = `<b lang="en">${en}</b>${vi}`
    hero.append(w)
    const half = w.offsetWidth / 2 + 10
    w.style.left =
      Math.min(Math.max(e.clientX - o.x, half), o.width - half) + 'px'
    setTimeout(() => w.remove(), 2200)
    stop()
    speak(en)
  },
  true,
)

// Tết: comes on by itself from two weeks before the lunar new year to the tenth day after it
const moon = Object.fromEntries(
  new Intl.DateTimeFormat('en-u-ca-chinese', {
    month: 'numeric',
    day: 'numeric',
    timeZone: 'Asia/Ho_Chi_Minh',
  })
    .formatToParts()
    .map((p) => [p.type, +p.value]),
)
let off
const tet = (on) => {
  clearTimeout(off)
  const d = document.body.dataset
  if (on) d.tet = 1
  else if (d.tet) {
    d.tet = 'out'
    off = setTimeout(() => delete d.tet, calm ? 0 : 850)
  }
  $('tet').setAttribute('aria-pressed', on)
  if (on) line(feast)
}
$('petals').innerHTML = [...Array(16)]
  .map((_, i) => `<i style="--i:${i};left:${((i * 37 + 11) % 100) + 4}%"></i>`)
  .join('')
tet(
  (moon.month === 12 && moon.day >= 16) || (moon.month === 1 && moon.day <= 10),
)
$('tet').onclick = () => tet(document.body.dataset.tet !== '1')

// Headline words, stars, and scenery that follows the mouse
let nth = 0
for (const l of document.querySelectorAll('h1 span'))
  l.innerHTML = l.textContent
    .split(' ')
    .map((w) => `<i style="--i:${nth++}">${w}</i>`)
    .join(' ')
$('stars').innerHTML = [
  [4, 12],
  [11, 40],
  [17, 8],
  [24, 62],
  [31, 20],
  [38, 6],
  [43, 48],
  [49, 16],
  [55, 34],
  [61, 8],
  [67, 56],
  [72, 14],
  [79, 70],
  [94, 60],
  [97, 14],
  [8, 74],
  [52, 72],
]
  .map(
    ([x, y], i) =>
      `<circle style="--i:${i % 7}" cx="${x}%" cy="${y}%" r="${1.4 + (i % 3) * 0.7}"/>`,
  )
  .join('')
hero.onpointermove = (e) =>
  e.pointerType === 'mouse' &&
  hero.style.setProperty('--px', ((e.clientX / innerWidth) * 2 - 1).toFixed(2))
const rest = new IntersectionObserver((es) => {
  for (const e of es) e.target.classList.toggle('idle', !e.isIntersecting)
})
document
  .querySelectorAll('.hero,main>section,.end')
  .forEach((x) => rest.observe(x))
if (!window.speechSynthesis)
  document.head.insertAdjacentHTML(
    'beforeend',
    '<style>.ear{display:none}</style>',
  )
