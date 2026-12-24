import type { NewAccount } from '../accounts.types'

export interface GuideSection {
  title: string
  steps: string[]
}

const signIn: GuideSection = {
  title: 'Đăng nhập',
  steps: [
    'Mở trang web ở khung trên bằng điện thoại, máy tính bảng hoặc máy tính.',
    'Nhập email và mật khẩu rồi bấm Đăng nhập. Email viết hoa hay thường đều được, còn mật khẩu phải đúng từng ký tự.',
    'Mỗi lần mở lại hoặc tải lại trang, bạn cần đăng nhập lại. Đây là cách giữ an toàn cho tài khoản.',
  ],
}
const changePassword: GuideSection = {
  title: 'Đổi mật khẩu',
  steps: [
    'Mở menu. Trên điện thoại, đó là nút ba gạch ở góc phải phía trên.',
    'Bấm dấu ba chấm cạnh tên của bạn, rồi chọn Xem hồ sơ.',
    'Ở phần Đổi mật khẩu, nhập mật khẩu hiện tại và mật khẩu mới, ít nhất 12 ký tự.',
    'Quản trị viên của gia đình xem được mật khẩu này, nên đừng dùng chung với tài khoản khác.',
  ],
}
const forgotten: GuideSection = {
  title: 'Khi cần giúp',
  steps: [
    'Quên mật khẩu thì hỏi quản trị viên của gia đình.',
    'Nhập sai nhiều lần thì tài khoản bị khóa tạm. Hãy đợi một lúc rồi thử lại, hoặc nhờ quản trị viên đặt mật khẩu mới.',
  ],
}

/** The guide is in Vietnamese for everyone, whatever language the app uses. */
export const guideSections = (role: NewAccount['role']): GuideSection[] =>
  role === 'STUDENT'
    ? [
        signIn,
        changePassword,
        {
          title: 'Làm bài đánh giá đầu vào',
          steps: [
            'Đây là việc làm trước khi học. Bài giúp tìm điểm bắt đầu phù hợp, không có đậu hay rớt.',
            'Chọn chỗ yên tĩnh, có mạng ổn định và bật âm thanh, vì có câu cần nghe.',
            'Trả lời từng câu một và tự làm một mình. Đồng hồ vẫn chạy khi mất mạng.',
            'Câu nào không biết thì chọn đáp án bạn thấy đúng nhất. Trả lời thật giúp bài học vừa sức hơn.',
          ],
        },
        {
          title: 'Học theo lộ trình',
          steps: [
            'Lộ trình học xếp bài theo lớp của bạn, dựa trên chương trình tiếng Anh phổ thông.',
            'Trong mỗi bài, đọc phần giải thích, luyện tập, rồi trả lời câu hỏi cuối bài.',
            'Vào Ôn tập để làm lại những phần cần nhớ lâu hơn.',
            'Vào Tiến bộ của tôi để xem bạn đã nắm được những gì.',
          ],
        },
        forgotten,
      ]
    : [
        signIn,
        changePassword,
        {
          title: 'Theo dõi việc học của con',
          steps: [
            'Trang chủ hiện những học sinh mà quản trị viên đã gán cho bạn. Chưa thấy con thì nhờ quản trị viên gán.',
            'Bấm vào tên con để xem bài đã học, phần đã nắm và phần cần ôn lại.',
          ],
        },
        {
          title: 'Giúp con làm bài đánh giá đầu vào',
          steps: [
            'Con làm bài này trước khi học, bằng tài khoản của con. Bài giúp tìm điểm bắt đầu phù hợp, không có đậu hay rớt.',
            'Chuẩn bị chỗ yên tĩnh, mạng ổn định và bật âm thanh, vì có câu cần nghe.',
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
        forgotten,
      ]
