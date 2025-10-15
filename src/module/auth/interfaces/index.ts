export interface IJwtPayload {
  iss?: string // Issuer: bên phát hành token (vd: "api.myapp.com")
  iat?: number // Issued At: thời điểm token được tạo (Unix timestamp, giây)
  exp?: number // Expiration Time: thời điểm token hết hạn (Unix timestamp)
  jti?: number // JWT ID: mã định danh duy nhất cho token (dùng cho one-time token)
  sub: string // Subject: đối tượng mà token đại diện (thường là userId)
  uav?: number // User Auth Version: version xác thực của user (đổi pass/logout all => tăng version để vô hiệu token cũ)
}
export interface ITokenPayload {
  accessToken: string
  refreshToken: string
}
export interface ILoginResponse {}
