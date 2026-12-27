import { languageOf } from '../../shared/i18n/language'

const copy = {
  en: {
    title: 'Placement test',
    none: 'No test yet',
    noneText: 'You will see it here when the administrator plans one.',
    when: (time: string, minutes: number) => [
      time,
      `, ${minutes} minutes to work`,
    ],
    checks: {
      sound: ['Speakers', 'Play a sound'],
      mic: ['Microphone', 'Say hello'],
      camera: ['Camera', 'Turn on'],
      screen: ['Screen', 'Share'],
    },
    listening: 'Listening…',
    ready: 'Ready',
    notice:
      'Your camera and screen are recorded for the administrator, and deleted when the results are out. In a test of the IELTS kind, your voice in the Speaking part is recorded too. Please close everything private first.',
    second: 'You have a second screen. Please switch it off for the test.',
    parents:
      'On a computer with a camera. Camera and screen are recorded for the administrator and deleted once the result is out. In a test of the IELTS kind, the voice in the Speaking part is recorded too.',
    enter: 'Start the test',
    back: 'Back to the test',
    opens: (time: string) => `Opens at ${time}`,
    recording: 'Recording',
    size: 'Text size',
    timeLeft: 'Time left',
    minutes: (count: number) => `${count} min`,
    handIn: 'Hand in',
    question: (n: number) => `Question ${n}`,
    saved: 'Saved',
    flag: 'Flag',
    previous: 'Previous',
    next: 'Next',
    review: 'Check again',
    left: (n: number) =>
      n
        ? `${n} question${n > 1 ? 's' : ''} without an answer`
        : 'You answered every question',
    reviewText:
      'Press a number to open that question. After handing in you cannot change anything.',
    done: 'Answered',
    open: 'Not answered',
    flagged: 'Flagged',
    keepGoing: 'Keep going',
    offline: 'No network. Keep going, your answers are sent when it is back.',
    sharingOff: 'You stopped sharing',
    sharingText:
      'Share again to go on. Your answers are kept, and the clock keeps running.',
    fullOff: 'Back to full screen',
    fullText: 'The test goes on in full screen. The clock keeps running.',
    fullButton: 'Full screen',
    locked: 'You were away too long',
    lockedText:
      'The administrator has to let you back in. Stay on this page, it opens by itself.',
    other: 'Your test is open on another computer',
    otherText: 'Close it there first. Then this page opens by itself.',
    handed: 'Handed in',
    handedText:
      'Your camera and screen are off. You will see your result here when it is out.',
    home: 'Back to the home page',
    listenHint: 'Press a sentence to mark it.',
    problem: {
      camera:
        'The camera did not turn on. Allow it in the browser, and close other apps that use it.',
      screen: 'The screen is not shared. Press the button and choose it again.',
      part: 'Please choose the whole screen, not one window or tab.',
      sound: 'The sound did not play. Turn the volume up and try again.',
      mic: 'Nothing was heard. Allow the microphone and say something again.',
    },
    retry: 'Try again',
    working: 'Loading…',
    early:
      'Come back up to an hour before, to try the sound, camera and screen.',
    computer:
      'Take it on a computer with a camera. A phone or tablet cannot share its screen.',
    error: 'It did not work. Please try again.',
    errors: {
      TEST_OTHER_COMPUTER: 'Your test is open on another computer.',
      TEST_LOCKED_OUT: 'The administrator has to let you back in.',
      TEST_SESSION_NOT_OPEN: 'The test is not open for you now.',
      TEST_NOT_SHARED: 'Share the camera and the whole screen first.',
    } as Record<string, string>,
  },
  vi: {
    title: 'Bài đầu vào',
    none: 'Chưa có bài kiểm tra',
    noneText: 'Quản trị viên hẹn giờ thì bạn sẽ thấy ở đây.',
    when: (time: string, minutes: number) => [
      time,
      `, làm bài trong ${minutes} phút`,
    ],
    checks: {
      sound: ['Loa', 'Nghe thử'],
      mic: ['Micro', 'Nói thử'],
      camera: ['Camera', 'Bật'],
      screen: ['Màn hình', 'Chia sẻ'],
    },
    listening: 'Đang nghe…',
    ready: 'Xong',
    notice:
      'Camera và màn hình được quay lại cho quản trị viên xem, và xóa khi có kết quả. Bài kiểu IELTS còn ghi âm giọng nói ở phần Speaking. Bạn nhớ đóng những gì riêng tư trước nhé.',
    second: 'Máy đang có màn hình thứ hai. Bạn tắt đi trong lúc thi nhé.',
    parents:
      'Cần máy tính có camera. Camera và màn hình được quay lại cho quản trị viên xem, và xóa khi có kết quả. Bài kiểu IELTS còn ghi âm giọng nói ở phần Speaking.',
    enter: 'Vào thi',
    back: 'Vào thi tiếp',
    opens: (time: string) => `Mở lúc ${time}`,
    recording: 'Đang quay',
    size: 'Cỡ chữ',
    timeLeft: 'Thời gian còn lại',
    minutes: (count: number) => `${count} phút`,
    handIn: 'Nộp bài',
    question: (n: number) => `Câu ${n}`,
    saved: 'Đã lưu',
    flag: 'Gắn cờ',
    previous: 'Câu trước',
    next: 'Câu sau',
    review: 'Kiểm tra lại',
    left: (n: number) =>
      n ? `Còn ${n} câu chưa làm` : 'Bạn đã làm hết các câu',
    reviewText: 'Bấm vào số để mở câu đó. Nộp rồi thì không sửa được nữa.',
    done: 'Đã làm',
    open: 'Chưa làm',
    flagged: 'Gắn cờ',
    keepGoing: 'Làm tiếp',
    offline: 'Mất mạng. Bạn cứ làm tiếp, câu trả lời sẽ tự gửi khi có mạng.',
    sharingOff: 'Bạn đã ngừng chia sẻ',
    sharingText:
      'Chia sẻ lại để làm tiếp nhé. Câu đã làm vẫn còn, đồng hồ vẫn chạy.',
    fullOff: 'Quay lại toàn màn hình',
    fullText: 'Bài thi làm ở chế độ toàn màn hình. Đồng hồ vẫn chạy.',
    fullButton: 'Toàn màn hình',
    locked: 'Bạn đã rời bài quá lâu',
    lockedText:
      'Quản trị viên cần cho bạn vào lại. Bạn cứ để trang này, bài sẽ tự mở.',
    other: 'Bài đang mở ở máy khác',
    otherText: 'Bạn đóng bài ở máy kia trước, trang này sẽ tự mở.',
    handed: 'Đã nộp bài',
    handedText:
      'Camera và màn hình đã tắt. Có kết quả thì bạn sẽ xem được ở đây.',
    home: 'Về trang chủ',
    listenHint: 'Bấm vào một câu để tô màu.',
    problem: {
      camera:
        'Camera chưa bật được. Bạn cho phép trong trình duyệt và đóng ứng dụng khác đang dùng camera nhé.',
      screen: 'Màn hình chưa được chia sẻ. Bạn bấm nút và chọn lại nhé.',
      part: 'Bạn chọn cả màn hình nhé, không phải một cửa sổ hay một thẻ.',
      sound: 'Chưa phát được tiếng. Bạn tăng âm lượng rồi thử lại nhé.',
      mic: 'Chưa nghe thấy gì. Bạn cho phép dùng micro rồi nói lại nhé.',
    },
    retry: 'Thử lại',
    working: 'Đang tải…',
    early:
      'Bạn vào đây trước tối đa một tiếng để thử loa, micro, camera và màn hình nhé.',
    computer:
      'Bài này làm trên máy tính có camera. Điện thoại và máy tính bảng không chia sẻ màn hình được.',
    error: 'Chưa làm được. Bạn thử lại nhé.',
    errors: {
      TEST_OTHER_COMPUTER: 'Bài đang mở ở máy khác.',
      TEST_LOCKED_OUT: 'Quản trị viên cần cho bạn vào lại.',
      TEST_SESSION_NOT_OPEN: 'Bài chưa mở cho bạn lúc này.',
      TEST_NOT_SHARED: 'Bạn bật camera và chia sẻ cả màn hình trước nhé.',
    } as Record<string, string>,
  },
}
export const testCopy = (locale: string) => copy[languageOf(locale)]
export type TestCopy = (typeof copy)['en']
