import { AppError } from '../../shared/errors/app-error'
import { languageOf } from '../../shared/i18n/language'

const en = {
  loading: 'Loading…',
  failed: 'This could not be loaded.',
  retry: 'Try again',
  level: 'Level',
  listen: 'Listen',
  errors: {
    network: 'The connection was lost. Your answer is safe to send again.',
    gone: 'This is not available any more. Go back to your learning path.',
    other: 'Something went wrong. Please try again.',
  },
  path: {
    title: 'Learning path',
    later: 'After that',
    done: 'Studied lessons',
    notPassed: 'Test not passed yet',
    more: (left: number) => `Show ${left} more`,
    start: 'Start',
    resume: 'Continue',
    again: 'Open again',
    locked: 'Opens after the lessons before it',
    empty: 'Your path is not ready yet',
    emptyText: 'Take the placement test first, so we know where to start.',
    emptyLink: 'Go to the home page',
    allDone: 'You have finished every lesson that is ready',
    allDoneText: 'Keep your skills fresh with reviews. New lessons will come.',
    reasons: {
      BLOCKING_REMEDIATION: 'Helps you with later lessons',
      DUE_REVIEW: 'Good to review',
      DIAGNOSTIC: 'Let us check this together',
      ACTIVE_CONTINUITY: 'You have started this',
      CURRICULUM_PRIORITY: 'Matches your school grade',
      PROGRESSION: 'Your next step',
    } as Record<string, string>,
  },
  lesson: {
    back: 'Learning path',
    steps: ['Learn', 'Practise', 'Quiz'],
    stepsLabel: 'Parts of this lesson',
    finish: 'I have read it. Practise now',
    goPractice: 'Go to practice',
    readFirst: 'Read the lesson first, then come back here.',
    toLesson: 'Read the lesson',
    noPractice: 'This lesson has no practice questions.',
    toQuiz: 'Take the quiz',
  },
  run: {
    progress: (current: number, total: number) =>
      `Question ${current} of ${total}`,
    choose: 'Choose one answer',
    check: 'Answer',
    next: 'Next question',
    finish: 'See how it went',
    right: 'Correct!',
    wrong: 'Not quite.',
    answer: 'The correct answer is',
    yours: 'Your answer',
    score: (correct: number, total: number) => `${correct} of ${total} correct`,
    great: 'Excellent work!',
    good: 'Well done, keep going!',
    more: 'Good try. A little more practice will help.',
    again: 'Practise again',
  },
  quiz: {
    QUIZ: 'Quiz',
    MASTERY_TEST: 'Do you still remember?',
    intro: {
      QUIZ: 'Answer every question, then send them all together.',
      MASTERY_TEST:
        'It has been a while since you practised. Show what you still remember.',
    },
    last: (correct: number, total: number) =>
      `Last time: ${correct} of ${total} correct`,
    left: (count: number) =>
      count === 1 ? '1 question left' : `${count} questions left`,
    send: 'Send my answers',
    passed: { QUIZ: 'You passed the quiz!', MASTERY_TEST: 'You remember it!' },
    failed: {
      QUIZ: 'Not passed this time. Look at the answers and try again.',
      MASTERY_TEST: 'Some of it has faded. Read the lesson once more.',
    },
    tomorrow: 'Come back tomorrow to check that you still remember it.',
    again: 'Try again',
    review: 'Your answers',
    none: 'This lesson has no quiz right now.',
    changed: 'The questions have changed. Please answer them again.',
  },
  review: {
    title: 'Review',
    empty: 'No questions to review',
    questions: 'Questions',
    emptyText:
      'None is waiting. What you practised comes back after a few days.',
    more: 'More reviews',
    words: 'Review vocabulary',
    wordsDue: (count: number) =>
      count === 1 ? '1 word is waiting' : `${count} words are waiting`,
    home: 'Back to home',
    tabs: { due: 'Due now', mistakes: 'Mistakes', tests: 'Tests' },
  },
  mistakes: {
    redo: (count: number) =>
      count === 1 ? 'Put 1 mistake right' : `Put ${count} mistakes right`,
    rest: (count: number) => `${count} more after these`,
    empty: 'No mistakes left',
    emptyText: 'A question you get wrong is kept here until you get it right.',
    back: 'Back to my mistakes',
  },
  tests: {
    grade: (level: number) => `Grade ${level}`,
    size: (count: number) => `${count} questions`,
    minutes: (count: number) => (count === 1 ? '1 minute' : `${count} minutes`),
    before: 'The time starts right away and keeps running if you leave.',
    time: (left: string) => `${left} left`,
    over: 'Time is up',
    answered: (count: number, total: number) => `${count} of ${total} answered`,
    sure: (left: number) =>
      left === 1
        ? '1 question has no answer. Hand in now?'
        : `${left} questions have no answer. Hand in now?`,
    handIn: 'Hand in',
    result: 'Your result',
    goOn: 'Keep going',
    unsaved: 'The last answers are not saved yet. Please check the internet.',
    notReady: 'There are not enough questions for this grade yet.',
    points: (mark: string) => `${mark} out of 10`,
    lessons: 'Lessons to look at again',
    done: 'Finished tests',
    back: 'Back to the tests',
  },
}
const vi: typeof en = {
  loading: 'Đang tải…',
  failed: 'Không tải được phần này.',
  retry: 'Thử lại',
  level: 'Cấp độ',
  listen: 'Nghe',
  errors: {
    network:
      'Mất kết nối. Bạn có thể gửi lại câu trả lời mà không sợ bị trùng.',
    gone: 'Phần này không còn nữa. Hãy quay lại lộ trình học.',
    other: 'Có lỗi xảy ra. Vui lòng thử lại.',
  },
  path: {
    title: 'Lộ trình học',
    later: 'Sau đó',
    done: 'Bài đã học',
    notPassed: 'Chưa qua bài kiểm tra',
    more: (left: number) => `Xem thêm ${left} bài`,
    start: 'Bắt đầu',
    resume: 'Học tiếp',
    again: 'Mở lại',
    locked: 'Mở khi học xong bài trước',
    empty: 'Lộ trình của bạn chưa sẵn sàng',
    emptyText: 'Hãy làm bài đầu vào trước để biết nên bắt đầu từ đâu.',
    emptyLink: 'Về trang chủ',
    allDone: 'Bạn đã học xong tất cả các bài hiện có',
    allDoneText: 'Hãy ôn tập để nhớ lâu. Sẽ có thêm bài mới.',
    reasons: {
      BLOCKING_REMEDIATION: 'Giúp bạn học các bài sau dễ hơn',
      DUE_REVIEW: 'Nên ôn lại',
      DIAGNOSTIC: 'Cùng kiểm tra lại phần này',
      ACTIVE_CONTINUITY: 'Bạn đang học dở',
      CURRICULUM_PRIORITY: 'Đúng với lớp của bạn',
      PROGRESSION: 'Bước tiếp theo của bạn',
    },
  },
  lesson: {
    back: 'Lộ trình học',
    steps: ['Học', 'Luyện tập', 'Kiểm tra'],
    stepsLabel: 'Các phần của bài này',
    finish: 'Đã đọc xong, luyện tập thôi',
    goPractice: 'Đến phần luyện tập',
    readFirst: 'Hãy đọc bài học trước rồi quay lại đây.',
    toLesson: 'Đọc bài học',
    noPractice: 'Bài này không có câu luyện tập.',
    toQuiz: 'Làm bài kiểm tra',
  },
  run: {
    progress: (current: number, total: number) => `Câu ${current} / ${total}`,
    choose: 'Chọn một đáp án',
    check: 'Trả lời',
    next: 'Câu tiếp theo',
    finish: 'Xem kết quả',
    right: 'Chính xác!',
    wrong: 'Chưa đúng.',
    answer: 'Đáp án đúng là',
    yours: 'Bạn chọn',
    score: (correct: number, total: number) => `Đúng ${correct} / ${total} câu`,
    great: 'Xuất sắc!',
    good: 'Làm tốt lắm, cố lên nhé!',
    more: 'Cố gắng tốt đấy. Luyện thêm một chút nữa nhé.',
    again: 'Luyện tập lại',
  },
  quiz: {
    QUIZ: 'Bài kiểm tra',
    MASTERY_TEST: 'Bạn còn nhớ không?',
    intro: {
      QUIZ: 'Trả lời hết các câu rồi gửi một lần.',
      MASTERY_TEST:
        'Đã một thời gian từ lần luyện tập trước. Hãy cho thấy bạn vẫn còn nhớ.',
    },
    last: (correct: number, total: number) =>
      `Lần trước: đúng ${correct} / ${total} câu`,
    left: (count: number) => `Còn ${count} câu`,
    send: 'Gửi bài',
    passed: {
      QUIZ: 'Bạn đã đạt bài kiểm tra!',
      MASTERY_TEST: 'Bạn vẫn nhớ tốt!',
    },
    failed: {
      QUIZ: 'Lần này chưa đạt. Xem lại đáp án rồi thử lại nhé.',
      MASTERY_TEST: 'Bạn quên một ít rồi. Đọc lại bài thêm một lần nhé.',
    },
    tomorrow: 'Ngày mai hãy quay lại để xem mình còn nhớ không nhé.',
    again: 'Làm lại',
    review: 'Bài làm của bạn',
    none: 'Bài này chưa có phần kiểm tra.',
    changed: 'Câu hỏi đã thay đổi. Hãy trả lời lại nhé.',
  },
  review: {
    title: 'Ôn tập',
    empty: 'Không có câu hỏi cần ôn',
    questions: 'Câu hỏi',
    emptyText: 'Chưa có câu nào cần ôn. Câu đã luyện sẽ quay lại sau vài ngày.',
    more: 'Ôn thêm',
    words: 'Ôn từ vựng',
    wordsDue: (count: number) => `Có ${count} từ đang chờ`,
    home: 'Về trang chủ',
    tabs: { due: 'Đến lúc ôn', mistakes: 'Câu sai', tests: 'Làm đề' },
  },
  mistakes: {
    redo: (count: number) => `Làm lại ${count} câu sai`,
    rest: (count: number) => `Sau đó còn ${count} câu nữa`,
    empty: 'Không còn câu sai nào',
    emptyText: 'Câu làm sai sẽ được giữ ở đây cho tới khi bạn làm đúng.',
    back: 'Về các câu sai',
  },
  tests: {
    grade: (level: number) => `Lớp ${level}`,
    size: (count: number) => `${count} câu`,
    minutes: (count: number) => `${count} phút`,
    before: 'Bấm là tính giờ ngay, thoát ra đồng hồ vẫn chạy.',
    time: (left: string) => `Còn ${left}`,
    over: 'Hết giờ',
    answered: (count: number, total: number) =>
      `Đã làm ${count} / ${total} câu`,
    sure: (left: number) => `Còn ${left} câu chưa làm. Nộp luôn?`,
    handIn: 'Nộp bài',
    result: 'Kết quả',
    goOn: 'Làm tiếp',
    unsaved: 'Chưa lưu được các câu vừa làm. Bạn xem lại mạng nhé.',
    notReady: 'Chưa có đủ câu hỏi cho lớp này.',
    points: (mark: string) => `${mark} / 10 điểm`,
    lessons: 'Bài nên xem lại',
    done: 'Đề đã làm',
    back: 'Về phần làm đề',
  },
}
export type LearningCopy = typeof en
export const learningCopy = (locale: string) =>
  languageOf(locale) === 'vi' ? vi : en

export const learningError = (error: unknown, c: LearningCopy) => {
  const kind = error instanceof AppError ? error.kind : 'unknown'
  return kind === 'retryable-dependency'
    ? c.errors.network
    : kind === 'not-found'
      ? c.errors.gone
      : c.errors.other
}
