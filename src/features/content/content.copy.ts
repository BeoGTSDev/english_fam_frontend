import { AppError } from '../../shared/errors/app-error'
import { languageOf } from '../../shared/i18n/language'

const en = {
  loading: 'Loading…',
  failed: 'This could not be loaded.',
  retry: 'Try again',
  cancel: 'Not yet',
  close: 'Close',
  level: 'Level',
  allLevels: 'All levels',
  show: 'Show',
  waiting: 'Waiting for you',
  everything: 'Everything',
  answer: 'Correct answer',
  accepted: 'Answers that count as right',
  status: {
    DRAFT: 'Waiting for you',
    PENDING_REVIEW: 'In review',
    APPROVED: 'Approved',
    PUBLISHED: 'Published',
    DEPRECATED: 'No longer used',
  },
  area: {
    VOC: 'Vocabulary',
    GRM: 'Grammar',
    REA: 'Reading',
    VOCABULARY: 'Vocabulary',
    GRAMMAR: 'Grammar',
    READING: 'Reading',
    LIS: 'Listening',
    LISTENING: 'Listening',
    PRO: 'Pronunciation',
    PRONUNCIATION: 'Pronunciation',
    SPK: 'Speaking',
    SPEAKING: 'Speaking',
    WRI: 'Writing',
    WRITING: 'Writing',
  } as Record<string, string>,
  questions: {
    title: 'Placement questions',
    intro:
      'Read the questions, then approve them. Students see them only after you open the placement test.',
    area: 'Subject',
    approve: (n: number) => `Approve these ${n} questions`,
    confirm: (n: number) =>
      `You have read these ${n} questions and they are right? An approved question can no longer be changed.`,
    yes: 'Yes, approve',
    approved: (n: number) => `${n} questions approved.`,
    none: 'Nothing is waiting here.',
    noneHint: 'Choose another subject or level, or show everything.',
  },
  placement: {
    title: 'Placement test',
    closed: 'Not open yet',
    open: 'Open to students',
    hint: 'All three subjects must be complete before you can open the test.',
    ready: 'All questions are approved. You can open the test.',
    openText: 'Each student starts at the level of their school grade.',
    action: 'Open the placement test',
    confirm:
      'Every student who has not taken the placement test can start it from now on. Open it?',
    yes: 'Yes, open it',
    done: 'The placement test is open.',
  },
  lessons: {
    title: 'Lessons',
    intro:
      'Read each lesson as your child will see it. Students see a lesson only after you publish it.',
    done: 'Published',
    read: 'Read and decide',
    view: 'Read',
    practice: 'Practice',
    quiz: 'Short quiz',
    publish: 'Publish to students',
    published: 'Published:',
    next: 'The next lesson is open below.',
    none: 'No lesson is waiting here.',
    noneHint: 'Choose another level, or show everything.',
    all: (n: number) => `Publish these ${n} lessons`,
    allConfirm: (n: number) =>
      `Publish ${n} lessons with all their exercises? A published lesson can no longer be changed, only replaced.`,
    allYes: 'Yes, publish all',
    allDone: (n: number) => `${n} lessons published.`,
    progress: (n: number, all: number) => `Publishing ${n} of ${all}…`,
  },
  curriculum: {
    title: 'Curriculum',
    intro:
      'What students should be able to do in each grade, following the national programme of 2018. It is written in our own short words.',
    grade: 'Grade',
    skills: 'Skills',
    approve: 'Approve the curriculum',
    confirm:
      'Approve all grades? The curriculum is then used to show how much of a grade each student has covered.',
    yes: 'Yes, approve',
    done: 'The curriculum is approved.',
    note: 'Grades 10 to 12 share the same goals because the programme describes them together.',
    empty: 'No curriculum has been added yet.',
  },
  errors: {
    conflict: 'Something changed in the meantime. The list has been refreshed.',
    forbidden: 'Your account is not allowed to do this.',
    uncertain:
      'The server did not confirm this. Press the same button again to check. It will not be done twice.',
    other: 'This could not be done. Please try again.',
  },
}
export type ContentCopy = typeof en

const vi: ContentCopy = {
  loading: 'Đang tải…',
  failed: 'Không tải được nội dung này.',
  retry: 'Thử lại',
  cancel: 'Để sau',
  close: 'Đóng',
  level: 'Cấp độ',
  allLevels: 'Tất cả cấp độ',
  show: 'Hiển thị',
  waiting: 'Đang chờ bạn',
  everything: 'Tất cả',
  answer: 'Đáp án đúng',
  accepted: 'Các câu trả lời được tính là đúng',
  status: {
    DRAFT: 'Đang chờ bạn',
    PENDING_REVIEW: 'Đang duyệt',
    APPROVED: 'Đã duyệt',
    PUBLISHED: 'Đã đăng',
    DEPRECATED: 'Không dùng nữa',
  },
  area: {
    VOC: 'Từ vựng',
    GRM: 'Ngữ pháp',
    REA: 'Đọc hiểu',
    VOCABULARY: 'Từ vựng',
    GRAMMAR: 'Ngữ pháp',
    READING: 'Đọc hiểu',
    LIS: 'Nghe',
    LISTENING: 'Nghe',
    PRO: 'Phát âm',
    PRONUNCIATION: 'Phát âm',
    SPK: 'Nói',
    SPEAKING: 'Nói',
    WRI: 'Viết',
    WRITING: 'Viết',
  },
  questions: {
    title: 'Câu hỏi đầu vào',
    intro:
      'Bạn đọc các câu hỏi rồi duyệt. Học sinh chỉ thấy câu hỏi sau khi bạn mở bài đầu vào.',
    area: 'Phần',
    approve: (n) => `Duyệt ${n} câu này`,
    confirm: (n) =>
      `Bạn đã đọc ${n} câu này và thấy đúng chứ? Câu đã duyệt thì không sửa được nữa.`,
    yes: 'Đúng, duyệt',
    approved: (n) => `Đã duyệt ${n} câu hỏi.`,
    none: 'Không có gì đang chờ ở đây.',
    noneHint: 'Chọn phần khác, cấp độ khác hoặc hiển thị tất cả.',
  },
  placement: {
    title: 'Bài đánh giá đầu vào',
    closed: 'Chưa mở',
    open: 'Đang mở cho học sinh',
    hint: 'Cả ba phần phải đủ câu thì bạn mới mở được bài.',
    ready: 'Tất cả câu hỏi đã được duyệt. Bạn có thể mở bài.',
    openText: 'Mỗi học sinh bắt đầu ở mức của lớp đang học.',
    action: 'Mở bài đầu vào',
    confirm:
      'Từ bây giờ mọi học sinh chưa làm bài đầu vào đều có thể bắt đầu. Bạn muốn mở chứ?',
    yes: 'Đúng, mở bài',
    done: 'Bài đầu vào đã mở.',
  },
  lessons: {
    title: 'Bài học',
    intro:
      'Bạn đọc bài đúng như con sẽ thấy. Học sinh chỉ thấy bài học sau khi bạn đăng.',
    done: 'Đã đăng cho học sinh',
    read: 'Đọc và quyết định',
    view: 'Đọc bài',
    practice: 'Luyện tập',
    quiz: 'Kiểm tra ngắn',
    publish: 'Đăng cho học sinh',
    published: 'Đã đăng:',
    next: 'Bài tiếp theo đã mở bên dưới.',
    none: 'Không có bài nào đang chờ ở đây.',
    noneHint: 'Chọn cấp độ khác hoặc hiển thị tất cả.',
    all: (n) => `Đăng ${n} bài này`,
    allConfirm: (n) =>
      `Đăng ${n} bài cùng toàn bộ bài tập? Bài đã đăng thì không sửa được, chỉ thay bằng bản mới.`,
    allYes: 'Đúng, đăng hết',
    allDone: (n) => `Đã đăng ${n} bài học.`,
    progress: (n, all) => `Đang đăng ${n}/${all}…`,
  },
  curriculum: {
    title: 'Chương trình học',
    intro:
      'Những điều học sinh cần làm được ở mỗi lớp, theo chương trình phổ thông 2018. Nội dung được viết lại ngắn gọn bằng lời của mình.',
    grade: 'Lớp',
    skills: 'Kỹ năng',
    approve: 'Duyệt chương trình',
    confirm:
      'Duyệt tất cả các lớp? Sau đó chương trình được dùng để cho biết mỗi học sinh đã học được bao nhiêu phần của lớp mình.',
    yes: 'Đúng, duyệt',
    done: 'Chương trình đã được duyệt.',
    note: 'Lớp 10 đến 12 có mục tiêu giống nhau vì chương trình gốc mô tả chung.',
    empty: 'Chưa có chương trình nào.',
  },
  errors: {
    conflict: 'Có thay đổi trong lúc bạn đang xem. Danh sách đã được tải lại.',
    forbidden: 'Tài khoản của bạn không được làm việc này.',
    uncertain:
      'Máy chủ chưa xác nhận. Hãy bấm lại đúng nút đó để kiểm tra. Việc này sẽ không bị làm hai lần.',
    other: 'Chưa làm được. Hãy thử lại.',
  },
}

export const contentCopy = (locale: string): ContentCopy =>
  languageOf(locale) === 'vi' ? vi : en

export function contentError(error: unknown, c: ContentCopy): string {
  if (!(error instanceof AppError)) return c.errors.other
  if (error.kind === 'conflict') return c.errors.conflict
  if (error.kind === 'forbidden') return c.errors.forbidden
  if (error.kind === 'retryable-dependency' || error.kind === 'unknown')
    return c.errors.uncertain
  return c.errors.other
}
