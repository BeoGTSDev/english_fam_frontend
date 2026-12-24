import { familyTimeZone, languageOf } from '../../shared/i18n/language'

const en = {
  title: 'My progress',
  loading: 'Loading…',
  failed: 'This could not be loaded.',
  retry: 'Try again',
  more: (count: number) => `Show ${count} more`,
  streak: (days: number) =>
    days === 1 ? '1 day in a row' : `${days} days in a row`,
  noStreak: 'Start a new streak today',
  week: 'Last 14 days',
  dayLabel: (date: string, answers: number, lessons: number) =>
    `${date}: ${answers} answers, ${lessons} lessons`,
  areas: {
    VOC: 'Vocabulary',
    GRM: 'Grammar',
    REA: 'Reading',
    LIS: 'Listening',
    SPK: 'Speaking',
    WRI: 'Writing',
    PRO: 'Pronunciation',
    VOCABULARY: 'Vocabulary',
    GRAMMAR: 'Grammar',
    READING: 'Reading',
    LISTENING: 'Listening',
    SPEAKING: 'Speaking',
    WRITING: 'Writing',
    PRONUNCIATION: 'Pronunciation',
  } as Record<string, string>,
  states: {
    MASTERED: 'Known well',
    LEARNING: 'In progress',
    NEEDS_REVIEW: 'Review again',
    NOT_LEARNED: 'Not started',
  },
  goal: {
    title: 'Daily goal',
    today: 'Today',
    points: (value: number, goal: number) =>
      value > goal ? `${value} points` : `${value} of ${goal} points`,
    reached: 'Goal reached! You earned a star.',
    stars: (count: number) => (count === 1 ? '1 star' : `${count} stars`),
    change: 'Change the goal',
    label: 'Points for each day',
    close: 'Close',
    options: ['Easy', 'Medium', 'A lot'],
    each: (goal: string) => `${goal} points`,
    how: [
      ['One answer or one word', '1 point'],
      ['One game', '2 points'],
      ['One finished lesson', '5 points'],
      ['One text you hand in', '10 points'],
    ],
    failed: 'The goal was not changed. Please try again.',
  },
  badges: {
    title: 'Badges',
    earned: 'earned',
    names: {
      FIRST_LESSON: 'First lesson',
      STREAK_3: '3 days in a row',
      FIRST_TEXT: 'First text',
      WORDS_50: '50 word reviews',
      STREAK_7: '7 days in a row',
      LESSONS_10: '10 lessons',
      STARS_10: '10 stars',
      CORRECT_100: '100 right answers',
      WORDS_300: '300 word reviews',
      STREAK_30: '30 days in a row',
      STARS_50: '50 stars',
      CORRECT_500: '500 right answers',
    },
  },
  weeks: {
    title: 'The week',
    choose: 'Week',
    dayNames: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'],
    current: 'This week',
    last: 'Last week',
    days: 'Days of study',
    lessons: 'Lessons finished',
    answers: 'Right answers',
    stars: 'Stars',
    learned: 'Finished',
    texts: (count: number) =>
      count === 1 ? '1 text handed in' : `${count} texts handed in`,
    words: (count: number) =>
      count === 1 ? '1 word reviewed' : `${count} words reviewed`,
    strong: 'Went well',
    practise: 'Needs practice',
    quiet: 'No study in this week.',
  },
  skillsTitle: 'Skills',
  noSkills: 'Skills appear here after the first practice answers.',
  soon: 'Lessons coming later',
  soonAreas: (names: string) => `Lessons coming later: ${names}.`,
  accuracy: (percent: number, answers: number) =>
    `${percent}% right · ${answers} answers`,
  abilityTitle: 'English level',
  abilityIntro: 'Not a school mark',
  noBand: 'Not enough answers yet',
  confidence: {
    HIGH: 'Clear result',
    MEDIUM: 'Fairly clear result',
    LOW: 'First estimate',
  },
  coverageTitle: 'School programme',
  grade: (value: number) => `Grade ${value}`,
  gradeLabel: 'School grade',
  guardian: {
    hello: 'Hello',
    list: 'Your students',
    none: 'No student is linked to you yet',
    noneText: 'Ask the administrator to link a student to your account.',
    back: 'All students',
    noGrade: 'School grade not set',
    last: (date: string) => `Last studied on ${date}`,
    today: 'Studied today',
    yesterday: 'Studied yesterday',
    never: 'Has not studied yet',
    alertCount: (count: number) =>
      count === 1 ? '1 thing to notice' : `${count} things to notice`,
    alerts: 'Worth noticing',
    noAlerts: 'Everything is on track. Nothing needs your attention.',
    failedTest: (title: string) =>
      `The quiz “${title}” was not passed yet. Reading the lesson once more helps.`,
    results: 'Latest results',
    noResults: 'No quiz or test yet.',
    placement: 'Placement test',
    QUIZ: 'Quiz',
    MASTERY_TEST: 'Memory check',
    score: (correct: number, total: number) => `${correct} of ${total} correct`,
    passed: 'Passed',
    notPassed: 'Not passed yet',
    status: {
      IN_PROGRESS: 'In progress',
      PROCESSING: 'Being marked',
      COMPLETED: 'Finished',
      UNDER_REVIEW: 'Being checked by the administrator',
      NOT_COUNTED: 'Not counted; can be taken again',
    },
    steps: {
      PLACEMENT: 'Can take the placement test',
      PLACEMENT_NOT_OPEN: 'Waiting for the placement test to open',
      WAITING_RESULT: 'Waiting for the placement result',
      UNDER_REVIEW: 'The placement result is being checked',
      NO_LESSONS: 'Waiting for lessons',
      LEARN: 'Learning',
    },
    alert: {
      PLACEMENT_WAITING: () =>
        'The placement test has not been finished. Lessons open after it.',
      PLACEMENT_UNDER_REVIEW: () =>
        'The administrator needs to check the placement result before lessons open.',
      NOT_STARTED: () =>
        'Lessons are ready, but none has been started. A few minutes together is a good start.',
      INACTIVE: (value: number) =>
        `No study for ${value} days. Ten minutes today would help.`,
      LOW_ACCURACY: (value: number) =>
        value === 1
          ? 'One skill is hard at the moment. Reading its lesson together helps:'
          : `${value} skills are hard at the moment. Reading their lessons together helps:`,
      SKILLS_NEED_REVIEW: (value: number) =>
        value === 1
          ? 'One skill has faded and needs review:'
          : `${value} skills have faded and need review:`,
      REVIEWS_OVERDUE: (value: number) =>
        `${value} review questions are waiting.`,
    },
  },
  covered: 'Parts known well',
  outcome: {
    MASTERED: 'Known well',
    IN_PROGRESS: 'In progress',
    NOT_STARTED: 'Not started',
  },
}
const vi: typeof en = {
  title: 'Tiến bộ của tôi',
  loading: 'Đang tải…',
  failed: 'Không tải được phần này.',
  retry: 'Thử lại',
  more: (count: number) => `Xem thêm ${count}`,
  streak: (days: number) => `${days} ngày liên tiếp`,
  noStreak: 'Bắt đầu chuỗi ngày học mới từ hôm nay',
  week: '14 ngày gần đây',
  dayLabel: (date: string, answers: number, lessons: number) =>
    `${date}: ${answers} câu trả lời, ${lessons} bài học`,
  areas: {
    VOC: 'Từ vựng',
    GRM: 'Ngữ pháp',
    REA: 'Đọc',
    LIS: 'Nghe',
    SPK: 'Nói',
    WRI: 'Viết',
    PRO: 'Phát âm',
    VOCABULARY: 'Từ vựng',
    GRAMMAR: 'Ngữ pháp',
    READING: 'Đọc',
    LISTENING: 'Nghe',
    SPEAKING: 'Nói',
    WRITING: 'Viết',
    PRONUNCIATION: 'Phát âm',
  },
  states: {
    MASTERED: 'Đã vững',
    LEARNING: 'Đang học',
    NEEDS_REVIEW: 'Cần ôn lại',
    NOT_LEARNED: 'Chưa học',
  },
  goal: {
    title: 'Mục tiêu mỗi ngày',
    today: 'Hôm nay',
    points: (value: number, goal: number) =>
      value > goal ? `${value} điểm` : `${value} / ${goal} điểm`,
    reached: 'Đạt mục tiêu rồi! Bạn được 1 sao.',
    stars: (count: number) => `${count} sao`,
    change: 'Đổi mục tiêu',
    label: 'Số điểm mỗi ngày',
    close: 'Đóng',
    options: ['Nhẹ', 'Vừa', 'Nhiều'],
    each: (goal: string) => `${goal} điểm`,
    how: [
      ['1 câu trả lời hoặc 1 từ', '1 điểm'],
      ['1 trò chơi', '2 điểm'],
      ['1 bài học', '5 điểm'],
      ['1 bài viết đã nộp', '10 điểm'],
    ],
    failed: 'Chưa đổi được mục tiêu. Bạn thử lại nhé.',
  },
  badges: {
    title: 'Huy hiệu',
    earned: 'đã đạt',
    names: {
      FIRST_LESSON: 'Bài học đầu tiên',
      STREAK_3: '3 ngày liên tiếp',
      FIRST_TEXT: 'Bài viết đầu tiên',
      WORDS_50: '50 lượt ôn từ',
      STREAK_7: '7 ngày liên tiếp',
      LESSONS_10: '10 bài học',
      STARS_10: '10 sao',
      CORRECT_100: '100 câu đúng',
      WORDS_300: '300 lượt ôn từ',
      STREAK_30: '30 ngày liên tiếp',
      STARS_50: '50 sao',
      CORRECT_500: '500 câu đúng',
    },
  },
  weeks: {
    title: 'Tổng kết tuần',
    choose: 'Tuần',
    dayNames: ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'],
    current: 'Tuần này',
    last: 'Tuần trước',
    days: 'Ngày có học',
    lessons: 'Bài học xong',
    answers: 'Câu đúng',
    stars: 'Sao',
    learned: 'Đã học xong',
    texts: (count: number) => `${count} bài viết đã nộp`,
    words: (count: number) => `${count} lượt ôn từ vựng`,
    strong: 'Làm tốt',
    practise: 'Cần luyện thêm',
    quiet: 'Tuần này chưa học.',
  },
  skillsTitle: 'Kỹ năng',
  noSkills: 'Kỹ năng sẽ hiện ở đây sau những câu luyện tập đầu tiên.',
  soon: 'Bài học sẽ có sau',
  soonAreas: (names: string) => `Bài học sẽ có sau: ${names}.`,
  accuracy: (percent: number, answers: number) =>
    `Đúng ${percent}% · ${answers} câu`,
  abilityTitle: 'Trình độ tiếng Anh',
  abilityIntro: 'Không phải điểm ở trường',
  noBand: 'Chưa đủ câu trả lời',
  confidence: {
    HIGH: 'Kết quả rõ ràng',
    MEDIUM: 'Kết quả khá rõ',
    LOW: 'Ước lượng ban đầu',
  },
  coverageTitle: 'Chương trình ở trường',
  grade: (value: number) => `Lớp ${value}`,
  gradeLabel: 'Lớp ở trường',
  guardian: {
    hello: 'Xin chào',
    list: 'Học sinh của bạn',
    none: 'Chưa có học sinh nào được gán cho bạn',
    noneText: 'Hãy nhờ quản trị viên gán học sinh vào tài khoản của bạn.',
    back: 'Tất cả học sinh',
    noGrade: 'Chưa đặt lớp',
    last: (date: string) => `Học lần cuối ngày ${date}`,
    today: 'Học hôm nay',
    yesterday: 'Học hôm qua',
    never: 'Chưa học lần nào',
    alertCount: (count: number) => `${count} điều cần để ý`,
    alerts: 'Điều cần để ý',
    noAlerts: 'Mọi thứ đang ổn, không có gì cần bạn để ý.',
    failedTest: (title: string) =>
      `Bài kiểm tra “${title}” chưa đạt. Con đọc lại bài rồi làm lại nhé.`,
    results: 'Kết quả gần đây',
    noResults: 'Chưa có bài kiểm tra nào.',
    placement: 'Bài đầu vào',
    QUIZ: 'Bài kiểm tra',
    MASTERY_TEST: 'Kiểm tra trí nhớ',
    score: (correct: number, total: number) => `Đúng ${correct} / ${total} câu`,
    passed: 'Đạt',
    notPassed: 'Chưa đạt',
    status: {
      IN_PROGRESS: 'Đang làm',
      PROCESSING: 'Đang chấm',
      COMPLETED: 'Đã xong',
      UNDER_REVIEW: 'Quản trị viên đang kiểm tra',
      NOT_COUNTED: 'Không tính; có thể làm lại',
    },
    steps: {
      PLACEMENT: 'Có thể làm bài đầu vào',
      PLACEMENT_NOT_OPEN: 'Chờ mở bài đầu vào',
      WAITING_RESULT: 'Chờ kết quả đầu vào',
      UNDER_REVIEW: 'Kết quả đầu vào đang được kiểm tra',
      NO_LESSONS: 'Chờ có bài học',
      LEARN: 'Đang học',
    },
    alert: {
      PLACEMENT_WAITING: () =>
        'Chưa làm xong bài đầu vào. Làm xong thì bài học mới mở.',
      PLACEMENT_UNDER_REVIEW: () =>
        'Quản trị viên cần kiểm tra kết quả đầu vào trước khi mở bài học.',
      NOT_STARTED: () =>
        'Bài học đã sẵn sàng nhưng con chưa học bài nào. Hãy cùng con học vài phút nhé.',
      INACTIVE: (value: number) =>
        `Đã ${value} ngày chưa học. Chỉ cần 10 phút hôm nay là tốt rồi.`,
      LOW_ACCURACY: (value: number) =>
        `Có ${value} kỹ năng con đang thấy khó. Hãy cùng con đọc lại bài:`,
      SKILLS_NEED_REVIEW: (value: number) =>
        `Có ${value} kỹ năng bị quên bớt, cần ôn lại:`,
      REVIEWS_OVERDUE: (value: number) => `Có ${value} câu ôn tập đang chờ.`,
    },
  },
  covered: 'Phần đã vững',
  outcome: {
    MASTERED: 'Đã vững',
    IN_PROGRESS: 'Đang học',
    NOT_STARTED: 'Chưa học',
  },
}
export type ProgressCopy = typeof en
export const progressCopy = (locale: string) =>
  languageOf(locale) === 'vi' ? vi : en

/** Dates follow the family's calendar day, wherever the page is opened. */
export const dayFormat = (locale: string) => {
  const format = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
    timeZone: familyTimeZone,
  })
  return (value: string) => format.format(new Date(value))
}
