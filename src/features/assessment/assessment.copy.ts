import { languageOf } from '../../shared/i18n/language'

const copy = {
  en: {
    title: 'Placement test',
    skills: {
      VOCABULARY: 'Vocabulary',
      GRAMMAR: 'Grammar',
      READING: 'Reading',
      LISTENING: 'Listening',
      PRONUNCIATION: 'Pronunciation',
      SPEAKING: 'Speaking',
      WRITING: 'Writing',
    } as Record<string, string>,
    intro:
      'It finds the right place for you to start. Answer one question at a time. The clock keeps running if you leave.',
    start: 'Start placement',
    toPath: 'Open your learning path',
    excused:
      'You do not need to take the placement test. Your administrator has excused you.',
    resume: 'Resume assessment',
    retry: 'Reload the test',
    answer: 'Submit answer',
    retryAnswer: 'Retry the same answer',
    choose: 'Choose one answer',
    question: 'Question',
    remaining: 'Time left',
    working: 'Working…',
    error:
      'The assessment is unavailable. Retry or ask your administrator for help.',
    conflict: 'The test has moved on. Reload it to continue.',
    permission: 'This action is not available for your account.',
    pending:
      'It is not clear whether your answer arrived. Send it again or reload the test.',
    result: 'Placement result',
    /** What the student reads, for each state of the test. */
    states: {
      VERIFIED: 'Your lessons follow these levels.',
      FLAGGED_FOR_REVIEW:
        'Your test has arrived. The administrator looks at it first.',
      RETEST_REQUIRED:
        'There were too few answers to find your level. You may take the test again.',
      INVALIDATED:
        'This test does not count. Ask the administrator whether you may take it again.',
      other: 'Your test is being marked.',
    } as Record<string, string>,
    refresh: 'Check again',
    startAgain: 'Take the test again',
    confidence: {
      HIGH: 'Certain',
      MEDIUM: 'Fairly certain',
      LOW: 'Not certain yet',
    },
    timeout: 'Time ran out; every answer you sent was kept.',
    level: 'Level',
    score: (right: number, all: number) => `${right} of ${all} correct`,
    reviewTitle: 'Placement results',
    empty: 'Nothing is waiting for review.',
    open: 'Open review',
    reason: 'Why? Only administrators see this.',
    more: 'Load more',
    refreshQueue: 'Reload',
    back: 'All tests waiting',
    /** The state of a test, and what speaks for it. */
    adminStates: {
      VERIFIED: 'Accepted',
      FLAGGED_FOR_REVIEW: 'Waiting for you',
      RETEST_REQUIRED: 'May take it again',
      INVALIDATED: 'Not accepted',
      other: 'Being marked',
    } as Record<string, string>,
    noLevels:
      'No skill has enough answers to find a level, so another try is best.',
    someLevels: (known: number, all: number) =>
      `${known} of ${all} skills have a level.`,
    noSigns: 'No sign of cheating.',
    signs: (count: number, score: number) =>
      `Left the page, copied or pasted: ${count} times. Honesty score ${score}/100.`,
    choices: {
      verify: [
        'Accept the result',
        'The student sees these levels and the lessons open.',
      ],
      'authorize-retest': [
        'Allow another try',
        'The student starts again. This result is kept.',
      ],
      invalidate: [
        'Do not accept',
        'The test does not count, and the lessons stay closed.',
      ],
    },
    confirmInvalidate: 'Not accept this test?',
    cancel: 'Cancel',
    technical: 'Technical details',
    reference: 'Test reference',
    openByReference: 'Open an older test',
    saveRetry: 'Retry review decision',
    eventCount: 'Times leaving, copying or pasting',
    history: 'Earlier decisions',
    events: {
      FULLSCREEN_EXIT: 'Exited fullscreen',
      WINDOW_DEPARTURE: 'Left the assessment window',
      CLIPBOARD_PASTE_ATTEMPT: 'Paste attempt',
      CLIPBOARD_COPY_ATTEMPT: 'Copy attempt',
      SESSION_REFRESH: 'Assessment page reloaded',
    },
    microphone:
      'Some questions are for speaking. Try the microphone here, so the browser asks for permission before the test starts.',
    sound:
      'Some questions are for listening. Turn the sound on and try it here first.',
    fullscreen: 'Enter fullscreen',
    retention:
      'The test notes when you leave the page. It never records video or sound.',
  },
  vi: {
    title: 'Bài đầu vào',
    skills: {
      VOCABULARY: 'Từ vựng',
      GRAMMAR: 'Ngữ pháp',
      READING: 'Đọc hiểu',
      LISTENING: 'Nghe',
      PRONUNCIATION: 'Phát âm',
      SPEAKING: 'Nói',
      WRITING: 'Viết',
    },
    intro:
      'Bài này giúp tìm chỗ bắt đầu hợp với bạn. Trả lời từng câu một. Đồng hồ vẫn chạy khi bạn thoát ra.',
    start: 'Bắt đầu làm bài',
    toPath: 'Mở lộ trình học',
    excused: 'Bạn không cần làm bài đầu vào. Quản trị viên đã miễn cho bạn.',
    resume: 'Làm tiếp',
    retry: 'Tải lại bài',
    answer: 'Gửi câu trả lời',
    retryAnswer: 'Gửi lại câu trả lời',
    choose: 'Chọn một đáp án',
    question: 'Câu',
    remaining: 'Còn lại',
    working: 'Đang xử lý…',
    error: 'Bài đầu vào chưa sẵn sàng. Hãy thử lại hoặc liên hệ quản trị viên.',
    conflict: 'Bài đã thay đổi. Hãy tải lại bài để làm tiếp.',
    permission: 'Tài khoản của bạn không được thực hiện thao tác này.',
    pending: 'Chưa chắc câu trả lời đã tới nơi. Hãy gửi lại hoặc tải lại bài.',
    result: 'Kết quả bài đầu vào',
    states: {
      VERIFIED: 'Bài học của bạn đi theo các cấp độ này.',
      FLAGGED_FOR_REVIEW: 'Bài của bạn đã tới nơi. Quản trị viên sẽ xem trước.',
      RETEST_REQUIRED:
        'Bài trước chưa đủ câu trả lời để biết trình độ. Bạn được làm lại.',
      INVALIDATED:
        'Bài này không được tính. Hỏi quản trị viên xem bạn có được làm lại không nhé.',
      other: 'Bài của bạn đang được chấm.',
    },
    refresh: 'Xem lại lần nữa',
    startAgain: 'Làm lại bài',
    confidence: {
      HIGH: 'Chắc chắn',
      MEDIUM: 'Khá chắc chắn',
      LOW: 'Chưa chắc chắn',
    },
    timeout: 'Bài đã hết giờ, các câu đã gửi vẫn được giữ.',
    level: 'Cấp độ',
    score: (right: number, all: number) => `Đúng ${right}/${all} câu`,
    reviewTitle: 'Kết quả đầu vào',
    empty: 'Không có bài nào đang chờ duyệt.',
    open: 'Mở bài',
    reason: 'Lý do (chỉ quản trị viên xem được)',
    more: 'Tải thêm',
    refreshQueue: 'Tải lại',
    back: 'Tất cả bài đang chờ',
    adminStates: {
      VERIFIED: 'Đã công nhận',
      FLAGGED_FOR_REVIEW: 'Đang chờ bạn',
      RETEST_REQUIRED: 'Được thi lại',
      INVALIDATED: 'Không công nhận',
      other: 'Đang chấm',
    },
    noLevels:
      'Chưa kỹ năng nào đủ câu trả lời để biết cấp độ, nên cho thi lại là hợp nhất.',
    someLevels: (known: number, all: number) =>
      `${known}/${all} kỹ năng đã có cấp độ.`,
    noSigns: 'Không có dấu hiệu gian lận.',
    signs: (count: number, score: number) =>
      `Rời trang, sao chép hoặc dán ${count} lần. Mức nghiêm túc ${score}/100.`,
    choices: {
      verify: [
        'Công nhận kết quả',
        'Học sinh thấy các cấp độ này và bài học được mở.',
      ],
      'authorize-retest': [
        'Cho thi lại',
        'Học sinh làm lại từ đầu. Kết quả lần này vẫn được lưu.',
      ],
      invalidate: [
        'Không công nhận',
        'Bài này không được tính, bài học vẫn chưa mở.',
      ],
    },
    confirmInvalidate: 'Không công nhận bài này?',
    cancel: 'Hủy',
    technical: 'Chi tiết kỹ thuật',
    reference: 'Mã bài',
    openByReference: 'Mở một bài cũ',
    saveRetry: 'Gửi lại quyết định',
    eventCount: 'Lần rời trang, sao chép hoặc dán',
    history: 'Các quyết định trước',
    events: {
      FULLSCREEN_EXIT: 'Thoát toàn màn hình',
      WINDOW_DEPARTURE: 'Rời trang làm bài',
      CLIPBOARD_PASTE_ATTEMPT: 'Thao tác dán',
      CLIPBOARD_COPY_ATTEMPT: 'Thao tác sao chép',
      SESSION_REFRESH: 'Tải lại trang làm bài',
    },
    microphone:
      'Có một số câu cần nói. Hãy thử micro ở đây để trình duyệt xin phép trước khi vào bài.',
    sound: 'Có một số câu cần nghe. Hãy bật âm thanh và nghe thử ở đây trước.',
    fullscreen: 'Mở toàn màn hình',
    retention:
      'Bài có ghi lại lúc bạn rời trang, nhưng không quay hình hay thu âm.',
  },
}
export type AssessmentCopy = typeof copy.en
export const assessmentCopy = (locale: string): AssessmentCopy =>
  copy[languageOf(locale)]
