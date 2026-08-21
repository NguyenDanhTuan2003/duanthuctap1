export const ALL_CUSTOM_RPC_ERRORS = {
  // =========================================================================
  //  1. AUTH SERVICE
  // =========================================================================
  AUTH_ACCOUNT_LOCKED: {
    statusCode: 4011,
    message: 'Tài khoản không tồn tại hoặc đã bị khóa',
  },
  AUTH_TOKEN_INVALID: {
    statusCode: 4012,
    message: 'Token không hợp lệ hoặc đã hết hạn', // Gộp chung lỗi Access/Refresh token
  },
  AUTH_WRONG_CREDENTIALS: {
    statusCode: 4013,
    message: 'Tài khoản hoặc mật khẩu không chính xác',
  },
  AUTH_EMAIL_EXISTS: {
    statusCode: 4091,
    message: 'Email này đã tồn tại',
  },

  // =========================================================================
  //  2. USERS SERVICE
  // =========================================================================
  USER_NOT_FOUND: {
    statusCode: 4041,
    message: 'Người dùng không tồn tại',
  },
  USER_ACCOUNT_DELETED: {
    statusCode: 4042,
    message: 'Tài khoản không tồn tại hoặc đã bị xóa. Vui lòng liên hệ hỗ trợ!',
  },
  USER_WRONG_OLD_PASSWORD: {
    statusCode: 4014,
    message: 'Mật khẩu cũ không đúng',
  },

  // =========================================================================
  //  3. APPROVAL SERVICE
  // =========================================================================
  APPROVAL_FORBIDDEN: {
    statusCode: 4031,
    message: 'Bạn không có quyền duyệt đơn này',
  },
  APPROVAL_ALREADY_PROCESSED: {
    statusCode: 4001,
    message: 'Đơn đã được duyệt rồi, không được duyệt nữa',
  },
  APPROVAL_NOT_FOUND: {
    statusCode: 4043,
    message: 'Không tìm thấy đơn duyệt theo ID được yêu cầu', // Chỉnh lại để không bị hardcode ${id}
  },

  // =========================================================================
  //  4. VALIDATION PIPES
  // =========================================================================
  VALIDATION_ERROR: {
    statusCode: 4002,
    message: 'Dữ liệu đầu vào không hợp lệ (Validation Error)',
  },
} as const;
