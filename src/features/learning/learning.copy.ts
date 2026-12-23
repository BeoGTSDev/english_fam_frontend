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
    intro: 'Lessons in the best order for you. Finish one to open the next.',
    next: 'Up next',
    later: 'After that',
    done: 'Finished lessons',
    all: (count: number) => `Show all ${count} lessons`,
    start: 'Start',
    resume: 'Continue',
    again: 'Open again',
    locked: 'Opens after an earlier lesson',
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
    check: 'Check',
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
    intro: 'Short questions from earlier lessons, at the right moment.',
    empty: 'Nothing to review today',
    emptyText: 'Questions come back here some days after you practise.',
    more: 'More reviews',
    home: 'Back to home',
  },
}
const vi: typeof en = {
  loading: 'Đang tải…',
  failed: 'Không tải được phần này.',
  retry: 'Thử lại',
  level: 'Mức',
  listen: 'Nghe',
  errors: {
    network:
      'Mất kết nối. Bạn có thể gửi lại câu trả lời mà không sợ bị trùng.',
    gone: 'Phần này không còn nữa. Hãy quay lại lộ trình học.',
    other: 'Có lỗi xảy ra. Vui lòng thử lại.',
  },
  path: {
    title: 'Lộ trình học',
    intro:
      'Các bài xếp theo thứ tự hợp với bạn. Học xong một bài để mở bài tiếp theo.',
    next: 'Học tiếp',
    later: 'Sau đó',
    done: 'Bài đã học xong',
    all: (count: number) => `Xem cả ${count} bài`,
    start: 'Bắt đầu',
    resume: 'Học tiếp',
    again: 'Mở lại',
    locked: 'Mở sau khi xong bài trước',
    empty: 'Lộ trình của bạn chưa sẵn sàng',
    emptyText: 'Hãy làm bài đánh giá đầu vào trước để biết nên bắt đầu từ đâu.',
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
    check: 'Kiểm tra',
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
    intro: 'Những câu ngắn từ các bài đã học, đúng lúc cần nhớ lại.',
    empty: 'Hôm nay không có gì cần ôn',
    emptyText: 'Vài ngày sau khi luyện tập, câu hỏi sẽ quay lại đây.',
    more: 'Ôn thêm',
    home: 'Về trang chủ',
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
