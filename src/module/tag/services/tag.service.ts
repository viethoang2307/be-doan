import { TagEntity } from '@/models/entity/tag.entity'
import { tagRepository } from '@/repository/tagRepo/tag.repository'
import { injectable } from 'tsyringe'

@injectable()
export class TagService {
  public async getAllTags(): Promise<TagEntity[]> {
    const tags = await tagRepository.find({
      order: { name: 'ASC' }
    })
    return tags
  }
}

