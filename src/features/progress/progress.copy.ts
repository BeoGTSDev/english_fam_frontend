import { languageOf } from '../../shared/i18n/language'

const en = {
  title: 'My progress',
  intro: 'What you practise, what you know well, and what comes next.',
  loading: 'Loading…',
  failed: 'This could not be loaded.',
  retry: 'Try again',
  streak: (days: number) =>
    days === 1 ? '1 day in a row' : `${days} days in a row`,
  noStreak: 'Start a new streak today',
  week: 'Last 14 days',
  dayLabel: (date: string, answers: number, lessons: number) =>
    `${date}: ${answers} answers, ${lessons} lessons`,
  less: 'No study',
  more: 'A lot',
  stats: {
    lessons: 'Lessons finished',
    mastered: 'Skills known well',
    learning: 'Skills in progress',
    review: 'Skills to review',
  },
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
  skillsTitle: 'Skills',
  skillsIntro:
    'A skill counts as known well after good answers on more than one day.',
  noSkills: 'Skills appear here after the first practice answers.',
  soon: 'Lessons coming later',
  soonAreas: (names: string) => `Lessons coming later: ${names}.`,
  accuracy: (percent: number, answers: number) =>
    `${percent}% right in the latest answers (${answers} in total)`,
  abilityTitle: 'English level',
  abilityIntro: 'Measured by the placement test. It is not a school mark.',
  ability: {
    NOT_ASSESSED: 'No placement result yet.',
    PROCESSING: 'The placement test is being marked.',
    RESTRICTED: 'The placement result is waiting for a check by an adult.',
    VERIFIED: '',
  },
  noBand: 'Not enough answers yet',
  confidence: {
    HIGH: 'Clear result',
    MEDIUM: 'Fairly clear result',
    LOW: 'First estimate',
  },
  coverageTitle: 'School programme',
  coverageIntro: 'How far the lessons have covered each school grade.',
  noCoverage: 'The school programme has not been approved yet.',
  grade: (value: number) => `Grade ${value}`,
  gradeLabel: 'School grade',
  current: 'current grade',
  profile: {
    title: 'My profile',
    intro: 'Who you are and how far you have come.',
    change:
      'To change your name, grade or password, ask the administrator of your family.',
  },
  guardian: {
    hello: 'Hello',
    intro: 'Follow how your students are doing in English.',
    list: 'Your students',
    none: 'No student is linked to you yet',
    noneText: 'Ask the administrator to link a student to your account.',
    back: 'All students',
    noGrade: 'School grade not set',
    last: (date: string) => `Last studied on ${date}`,
    never: 'Has not studied yet',
    alertCount: (count: number) =>
      count === 1 ? '1 thing to notice' : `${count} things to notice`,
    fine: 'On track',
    alerts: 'Worth noticing',
    noAlerts: 'Everything is on track. Nothing needs your attention.',
    results: 'Latest results',
    noResults: 'No quiz or test yet.',
    placement: 'Placement test',
    QUIZ: 'Quiz',
    MASTERY_TEST: 'Memory check',
    score: (correct: number, total: number) => `${correct} of ${total} correct`,
    passed: 'Passed',
    notPassed: 'Not passed yet',
    plan: 'Next for this student',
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
  intro: 'Bạn đang luyện gì, đã giỏi gì và sẽ học gì tiếp theo.',
  loading: 'Đang tải…',
  failed: 'Không tải được phần này.',
  retry: 'Thử lại',
  streak: (days: number) => `${days} ngày liên tiếp`,
  noStreak: 'Bắt đầu chuỗi ngày học mới từ hôm nay',
  week: '14 ngày gần đây',
  dayLabel: (date: string, answers: number, lessons: number) =>
    `${date}: ${answers} câu trả lời, ${lessons} bài học`,
  less: 'Không học',
  more: 'Học nhiều',
  stats: {
    lessons: 'Bài đã học xong',
    mastered: 'Kỹ năng đã vững',
    learning: 'Kỹ năng đang học',
    review: 'Kỹ năng cần ôn',
  },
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
  skillsTitle: 'Kỹ năng',
  skillsIntro:
    'Một kỹ năng được tính là đã vững khi trả lời tốt vào nhiều ngày khác nhau.',
  noSkills: 'Kỹ năng sẽ hiện ở đây sau những câu luyện tập đầu tiên.',
  soon: 'Bài học sẽ có sau',
  soonAreas: (names: string) => `Bài học sẽ có sau: ${names}.`,
  accuracy: (percent: number, answers: number) =>
    `Đúng ${percent}% ở các câu gần đây (tổng cộng ${answers} câu)`,
  abilityTitle: 'Trình độ tiếng Anh',
  abilityIntro: 'Đo bằng bài đánh giá đầu vào, không phải điểm ở trường.',
  ability: {
    NOT_ASSESSED: 'Chưa có kết quả đầu vào.',
    PROCESSING: 'Bài đánh giá đầu vào đang được chấm.',
    RESTRICTED: 'Kết quả đầu vào đang chờ người lớn kiểm tra.',
    VERIFIED: '',
  },
  noBand: 'Chưa đủ câu trả lời',
  confidence: {
    HIGH: 'Kết quả rõ ràng',
    MEDIUM: 'Kết quả khá rõ',
    LOW: 'Ước lượng ban đầu',
  },
  coverageTitle: 'Chương trình ở trường',
  coverageIntro: 'Các bài học đã đi được bao xa trong từng lớp.',
  noCoverage: 'Chương trình học chưa được duyệt.',
  grade: (value: number) => `Lớp ${value}`,
  gradeLabel: 'Lớp ở trường',
  current: 'lớp hiện tại',
  profile: {
    title: 'Hồ sơ của tôi',
    intro: 'Bạn là ai và bạn đã đi được bao xa.',
    change: 'Muốn đổi tên, lớp hoặc mật khẩu, hãy nhờ quản trị viên trong nhà.',
  },
  guardian: {
    hello: 'Xin chào',
    intro: 'Theo dõi việc học tiếng Anh của các con.',
    list: 'Học sinh của bạn',
    none: 'Chưa có học sinh nào được gán cho bạn',
    noneText: 'Hãy nhờ quản trị viên gán học sinh vào tài khoản của bạn.',
    back: 'Tất cả học sinh',
    noGrade: 'Chưa đặt lớp',
    last: (date: string) => `Học lần cuối ngày ${date}`,
    never: 'Chưa học lần nào',
    alertCount: (count: number) => `${count} điều cần để ý`,
    fine: 'Đang học tốt',
    alerts: 'Điều cần để ý',
    noAlerts: 'Mọi thứ đang ổn, không có gì cần bạn để ý.',
    results: 'Kết quả gần đây',
    noResults: 'Chưa có bài kiểm tra nào.',
    placement: 'Bài đánh giá đầu vào',
    QUIZ: 'Bài kiểm tra',
    MASTERY_TEST: 'Kiểm tra trí nhớ',
    score: (correct: number, total: number) => `Đúng ${correct} / ${total} câu`,
    passed: 'Đạt',
    notPassed: 'Chưa đạt',
    plan: 'Việc tiếp theo của học sinh',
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
    timeZone: 'Asia/Ho_Chi_Minh',
  })
  return (value: string) => format.format(new Date(value))
}
