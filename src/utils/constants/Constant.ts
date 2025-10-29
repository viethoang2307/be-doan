// Các hằng số dùng chung trong dự án
const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  PAYLOAD_TOO_LARGE: 413,
  INTERNAL_SERVER_ERROR: 500
} as const

const RESPONSE = {
  // ==== Xác thực / Authentication ====
  AUTH: {
    EMAIL_EXISTS: 'Email đã tồn tại',
    USERNAME_EXISTS: 'Username đã tồn tại',
    REGISTER_SUCCESS: 'Tạo tài khoản thành công',
    LOGIN_SUCCESS: 'Đăng nhập thành công',
    LOGOUT_SUCCESS: 'Đăng xuất thành công',
    INVALID_CREDENTIALS: 'Thông tin đăng nhập không chính xác',
    USER_NOT_FOUND: 'Không tìm thấy người dùng',
    UNAUTHORIZED: 'Bạn chưa được xác thực, vui lòng đăng nhập',
    TOKEN_EXPIRED: 'Phiên đăng nhập đã hết hạn',
    REFRESH_TOKEN_EXPIRED: 'Refresh Token đã hết hạn',
    PASSWORD_CHANGED: 'Đổi mật khẩu thành công',
    PASSWORD_INCORRECT: 'Mật khẩu hiện tại không đúng',
    RESET_PASSWORD_EMAIL_SENT: 'Đã gửi email đặt lại mật khẩu',
    ACCOUNT_LOCKED: 'Tài khoản của bạn đã bị khóa, vui lòng liên hệ quản trị',
    REFRESH_SUCCESS: 'Refresh token hợp lệ, tạo access token thành công'
  },

  // ==== Người dùng / User ====
  USER: {
    CREATE_SUCCESS: 'Tạo người dùng mới thành công',
    UPDATE_SUCCESS: 'Cập nhật thông tin người dùng thành công',
    DELETE_SUCCESS: 'Xóa người dùng thành công',
    NOT_FOUND: 'Người dùng không tồn tại',
    AVATAR_UPDATED: 'Cập nhật ảnh đại diện thành công',
    PROFILE_FETCHED: 'Lấy thông tin hồ sơ thành công'
  },

  // ==== Thử thách / Challenges ====
  CHALLENGE: {
    LIST_FETCHED: 'Lấy danh sách thử thách thành công',
    DETAIL_FETCHED: 'Lấy thông tin thử thách thành công',
    CREATED: 'Tạo thử thách thành công',
    NOT_FOUND: 'Không tìm thấy thử thách',
    OVERVIEW_FETCHED: 'Lấy thông tin tổng quan thử thách thành công',
    OVERVIEW_NOT_FOUND: 'Không tìm thấy tổng quan thử thách',
    DATA_FETCHED: 'Lấy thông tin dữ liệu thử thách thành công',
    DATA_NOT_FOUND: 'Không tìm thấy dữ liệu thử thách',
    CODE_FETCHED: 'Lấy thông tin code thử thách thành công',
    CODE_NOT_FOUND: 'Không tìm thấy thông tin code thử thách',
    MODEL_FETCHED: 'Lấy thông tin model thử thách thành công',
    MODEL_NOT_FOUND: 'Không tìm thấy thông tin model thử thách',
    DISCUSSION_FETCHED: 'Lấy danh sách thảo luận thành công',
    DISCUSSION_NOT_FOUND: 'Không tìm thấy thảo luận cho thử thách này',
    LEADERBOARD_FETCHED: 'Lấy leaderboard thử thách thành công',
    LEADERBOARD_NOT_FOUND: 'Không tìm thấy leaderboard cho thử thách này',
    RULES_FETCHED: 'Lấy thông tin điều lệ thử thách thành công',
    RULES_NOT_FOUND: 'Không tìm thấy điều lệ thử thách',
    SUBMISSION_FETCHED: 'Lấy danh sách submission thành công',
    TEAM_FETCHED: 'Lấy thông tin đội thi thành công',
    TEAM_NOT_FOUND: 'Không tìm thấy đội thi cho thử thách này'
  },

  NOTEBOOK: {
    LIST_FETCHED: 'Lấy danh sách notebook thành công',
    DETAIL_FETCHED: 'Lấy thông tin notebook thành công',
    NOT_FOUND: 'Không tìm thấy notebook cho thử thách này'
  },

  // ==== Upload / File ====
  FILE: {
    UPLOAD_SUCCESS: 'Tải tệp lên thành công',
    UPLOAD_FAILED: 'Tải tệp thất bại',
    FILE_TOO_LARGE: 'Dung lượng tệp vượt quá giới hạn cho phép',
    UNSUPPORTED_TYPE: 'Định dạng tệp không được hỗ trợ'
  },

  // ==== Chung / Common ====
  COMMON: {
    SERVER_ERROR: 'Đã xảy ra lỗi hệ thống',
    BAD_REQUEST: 'Yêu cầu không hợp lệ',
    FORBIDDEN: 'Bạn không có quyền truy cập',
    NOT_FOUND: 'Không tìm thấy tài nguyên',
    ACTION_SUCCESS: 'Thao tác thành công',
    ACTION_FAILED: 'Thao tác thất bại'
  },

  // ==== Thông báo hệ thống / Notification ====
  NOTIFY: {
    NEW_MESSAGE: 'Bạn có tin nhắn mới',
    NEW_ORDER: 'Có đơn hàng mới',
    SYSTEM_MAINTENANCE: 'Hệ thống đang bảo trì, vui lòng thử lại sau'
  }
} as const

const FILTER = {
  FILTER: {
    PAGE: 1,
    LIMIT: 10
  }
}
export { FILTER, HTTP_STATUS, RESPONSE }
