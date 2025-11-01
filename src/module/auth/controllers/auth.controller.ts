import { buildResponse } from '@/exceptions/api'
import { except } from '@/exceptions/index'
import { AuthService } from '@/module/auth/services/auth.service'
import { Request, Response } from 'express'
import { inject, injectable } from 'tsyringe'
@injectable()
export class AuthController {
  constructor(
    @inject(AuthService)
    private authService: AuthService
  ) {}
  public loginOAuth = async (req: Request, res: Response) => {
    try {
      const data = req.body
      if (!data) throw new Error()
      const user = await this.authService.loginOAuth(data)
      buildResponse(res, { data: user, message: 'Dang nhap thanh cong' })
    } catch (error) {
      new except.UnauthorizedException(res, { message: 'Khong xac thuc' }).sendResponse()
    }
  }
}
