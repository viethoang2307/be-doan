import { buildResponse } from '@/exceptions/api'
import { except } from '@/exceptions/index'
import { TagService } from '@/module/tag/services/tag.service'
import { Request, Response } from 'express'
import { inject, injectable } from 'tsyringe'

@injectable()
export class TagController {
  constructor(
    @inject(TagService)
    private readonly tagService: TagService
  ) {}

  public getAllTags = async (req: Request, res: Response) => {
    try {
      const tags = await this.tagService.getAllTags()
      buildResponse(res, { data: tags, message: 'Lay danh sach tags thanh cong' })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Khong the lay danh sach tags'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }
}

