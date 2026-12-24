export interface LoginCopy {
  brandName: string
  title: string
  subtitle: string
  usernameLabel: string
  usernamePlaceholder: string
  passwordLabel: string
  passwordPlaceholder: string
  showPassword: string
  hidePassword: string
  submit: string
  submitting: string
  waking: string
  keep: string
  opening: string
  openingFailed: string
  retry: string
  signInAgain: string
  usernameRequired: string
  passwordRequired: string
  invalidCredentials: string
  unavailable: string
  switchToTheme: string
}

export const englishLoginCopy: LoginCopy = {
  brandName: 'EnglishFam',
  title: 'Sign in',
  subtitle: 'Forgot your password? Ask the administrator.',
  usernameLabel: 'Username',
  usernamePlaceholder: 'Enter your username',
  passwordLabel: 'Password',
  passwordPlaceholder: 'Enter your password',
  showPassword: 'Show password',
  hidePassword: 'Hide password',
  submit: 'Sign in',
  submitting: 'Signing in…',
  waking:
    'The server is waking up. The first time each day can take up to a minute.',
  keep: 'Stay signed in for 30 days (students only)',
  opening: 'Opening…',
  openingFailed: 'EnglishFam could not be opened.',
  retry: 'Try again',
  signInAgain: 'Sign in with an account',
  usernameRequired: 'Enter your username.',
  passwordRequired: 'Enter your password.',
  invalidCredentials: 'Invalid login credentials.',
  unavailable: 'Sign-in is temporarily unavailable. Please try again.',
  switchToTheme: 'Switch to theme',
}

export const vietnameseLoginCopy: LoginCopy = {
  brandName: 'EnglishFam',
  title: 'Đăng nhập',
  subtitle: 'Quên mật khẩu? Hỏi quản trị viên nhé.',
  usernameLabel: 'Tên đăng nhập',
  usernamePlaceholder: 'Nhập tên đăng nhập',
  passwordLabel: 'Mật khẩu',
  passwordPlaceholder: 'Nhập mật khẩu',
  showPassword: 'Hiện mật khẩu',
  hidePassword: 'Ẩn mật khẩu',
  submit: 'Đăng nhập',
  submitting: 'Đang đăng nhập…',
  waking: 'Máy chủ đang khởi động. Lần đầu trong ngày có thể mất tới một phút.',
  keep: 'Giữ đăng nhập 30 ngày (chỉ học sinh)',
  opening: 'Đang mở…',
  openingFailed: 'Chưa mở được EnglishFam.',
  retry: 'Thử lại',
  signInAgain: 'Đăng nhập bằng tài khoản',
  usernameRequired: 'Vui lòng nhập tên đăng nhập.',
  passwordRequired: 'Vui lòng nhập mật khẩu.',
  invalidCredentials: 'Thông tin đăng nhập không chính xác.',
  unavailable: 'Tạm thời không thể đăng nhập. Vui lòng thử lại.',
  switchToTheme: 'Chuyển sang giao diện',
}

/** Accounts sign in with an email address. */
export const emailLoginCopy = {
  en: {
    ...englishLoginCopy,
    usernameLabel: 'Email',
    usernamePlaceholder: 'Enter your account email',
    usernameRequired: 'Enter your account email.',
  },
  vi: {
    ...vietnameseLoginCopy,
    usernameLabel: 'Email',
    usernamePlaceholder: 'Nhập email của tài khoản',
    usernameRequired: 'Vui lòng nhập email của tài khoản.',
  },
}
