import type { NewAccount } from '../accounts.types'

type Role = NewAccount['role']

/** A phone picture of the app, taken from made-up accounts. */
export interface GuidePicture {
  /** The name of the file in the folder "pictures". */
  name: string
  /** Where to press: left, top, width and height in a picture of 390 × 640. */
  mark?: readonly [number, number, number, number]
  text: string
}
export interface GuideSection {
  title: string
  pictures?: GuidePicture[]
  steps: string[]
}

const signIn = (role: Role): GuideSection => ({
  title: 'Đăng nhập lần đầu',
  pictures: [
    {
      name: role === 'STUDENT' ? 'student-sign-in' : 'guardian-sign-in',
      mark: [37, 499, 316, 52],
      text: 'Nhập email và mật khẩu, rồi bấm Đăng nhập.',
    },
    role === 'STUDENT'
      ? {
          name: 'student-details',
          mark: [37, 557, 316, 44],
          text: 'Điền ngày sinh, giới tính và lớp, rồi bấm Bắt đầu.',
        }
      : {
          name: 'guardian-details',
          mark: [37, 471, 316, 44],
          text: 'Điền ngày sinh và giới tính, rồi bấm Bắt đầu.',
        },
  ],
  steps: [
    'Mở trang web ở khung trên bằng điện thoại, máy tính bảng hoặc máy tính.',
    'Email viết hoa hay thường đều được, còn mật khẩu phải đúng từng ký tự.',
    'Thông tin của bạn chỉ cần điền một lần. Chỗ ở có thể điền sau.',
    'Mỗi lần mở lại hoặc tải lại trang, bạn cần đăng nhập lại để giữ an toàn cho tài khoản.',
  ],
})
const changePassword = (role: Role): GuideSection => {
  const own = role === 'STUDENT' ? 'student' : 'guardian'
  return {
    title: 'Đổi mật khẩu',
    pictures: [
      {
        name: `${own}-menu`,
        mark: [330, 8, 44, 44],
        text: 'Bấm nút ba gạch ở góc phải phía trên để mở menu.',
      },
      {
        name: `${own}-account`,
        mark: [145, 477, 226, 44],
        text: 'Bấm dấu ba chấm cạnh tên của bạn ở cuối menu, rồi chọn Xem hồ sơ.',
      },
      {
        name: `${own}-password`,
        mark: role === 'STUDENT' ? [190, 551, 163, 44] : [190, 542, 163, 44],
        text: 'Bấm Mật khẩu, nhập mật khẩu hiện tại và mật khẩu mới.',
      },
    ],
    steps: [
      'Mật khẩu mới cần ít nhất 12 ký tự. Quản trị viên của gia đình xem được nó, nên đừng dùng chung với tài khoản khác.',
      'Cũng ở trang hồ sơ này, bấm vào từng dòng để đổi thông tin của bạn.',
    ],
  }
}
const help: GuideSection = {
  title: 'Khi cần giúp',
  steps: [
    'Quên mật khẩu thì hỏi quản trị viên của gia đình.',
    'Nhập sai nhiều lần thì tài khoản bị khóa tạm. Hãy đợi một lúc rồi thử lại, hoặc nhờ quản trị viên đặt mật khẩu mới.',
  ],
}

/** The guide is in Vietnamese for everyone, whatever language the app uses. */
export const guideSections = (role: Role): GuideSection[] =>
  role === 'STUDENT'
    ? [
        signIn(role),
        {
          title: 'Làm bài đánh giá đầu vào',
          pictures: [
            {
              name: 'student-home',
              mark: [16, 241, 358, 90],
              text: 'Ở trang chủ, bấm Làm bài đánh giá đầu vào.',
            },
            {
              name: 'student-placement',
              mark: [37, 596, 161, 44],
              text: 'Thử âm thanh và micro, rồi bấm Bắt đầu đánh giá.',
            },
            {
              name: 'student-speak',
              mark: [37, 282, 86, 44],
              text: 'Câu cần nói: bấm Nói, rồi nói tiếng Anh.',
            },
          ],
          steps: [
            'Đây là việc làm trước khi học. Bài giúp tìm điểm bắt đầu phù hợp, không có đậu hay rớt.',
            'Bài có đủ bảy kỹ năng, nhiều nhất 45 câu trong 75 phút. Có câu cần nghe, nói hoặc gõ chữ.',
            'Chọn chỗ yên tĩnh và có mạng ổn định. Đồng hồ vẫn chạy khi mất mạng.',
            'Tự làm một mình, từng câu một. Trả lời thật giúp bài học vừa sức hơn.',
          ],
        },
        {
          title: 'Học theo lộ trình',
          pictures: [
            {
              name: 'student-path',
              mark: [40, 266, 313, 44],
              text: 'Mở Lộ trình học trong menu, rồi bấm Bắt đầu hoặc Học tiếp.',
            },
            {
              name: 'student-lesson',
              mark: [16, 596, 358, 44],
              text: 'Đọc xong thì bấm nút ở cuối trang để luyện tập.',
            },
          ],
          steps: [
            'Bài được xếp theo lớp của bạn, dựa trên chương trình tiếng Anh phổ thông.',
            'Mỗi bài có ba phần: Học, Luyện tập, rồi Kiểm tra. Bấm hình cái loa để nghe.',
            'Vào Ôn tập để làm lại những phần cần nhớ lâu hơn.',
            'Vào Tiến bộ của tôi để xem bạn đã nắm được những gì.',
          ],
        },
        changePassword(role),
        help,
      ]
    : [
        signIn(role),
        {
          title: 'Theo dõi việc học của con',
          pictures: [
            {
              name: 'guardian-students',
              mark: [16, 241, 358, 142],
              text: 'Ở trang chủ, bấm vào tên con.',
            },
            {
              name: 'guardian-student',
              text: 'Xem điều cần để ý, bài đã học và phần cần ôn lại.',
            },
          ],
          steps: [
            'Chưa thấy con thì nhờ quản trị viên gán con cho bạn.',
            'Mục Điều cần để ý cho biết lúc nào con cần bạn giúp.',
            'Bạn chỉ xem, không làm thay con được.',
          ],
        },
        changePassword(role),
        {
          title: 'Giúp con làm bài đánh giá đầu vào',
          steps: [
            'Con làm bài này trước khi học, bằng tài khoản của con. Bài giúp tìm điểm bắt đầu phù hợp, không có đậu hay rớt.',
            'Dành khoảng 75 phút ở chỗ yên tĩnh, mạng ổn định. Bật âm thanh và cho phép dùng micro, vì có câu cần nghe và nói.',
            'Hãy để con tự trả lời. Nếu được nhắc đáp án, các bài học sau sẽ khó quá sức con.',
          ],
        },
        {
          title: 'Chương trình học',
          steps: [
            'Bài học xếp theo lớp, dựa trên chương trình tiếng Anh phổ thông từ lớp 1 đến lớp 12.',
            'Mỗi bài có phần giải thích, luyện tập và câu hỏi cuối bài. Học đều mỗi ngày một ít tốt hơn học dồn.',
          ],
        },
        help,
      ]
