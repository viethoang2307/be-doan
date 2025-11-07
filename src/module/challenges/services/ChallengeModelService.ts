import {
  ChallengeModelItem,
  ChallengeModelMeta
} from '@/models/entity/challengeModel.entity'
import { getChallengeModelRepository } from '@/repository/userRepo/user.repository'

type ModelVisibilityFilter = 'yours' | 'shared'

interface ModelFilters {
  search?: string
  visibility?: ModelVisibilityFilter
}

const matchesVisibility = (model: ChallengeModelItem, visibility?: ModelVisibilityFilter): boolean => {
  if (!visibility) {
    return true
  }

  if (Array.isArray(model.visibility)) {
    return model.visibility.includes(visibility)
  }

  return model.visibility === visibility
}

const matchesSearch = (model: ChallengeModelItem, search: string): boolean => {
  const normalized = search.trim().toLowerCase()
  if (!normalized) {
    return true
  }

  const fields: Array<string | undefined> = [model.name, model.owner, model.framework, model.usage]
  return fields.some((field) => typeof field === 'string' && field.toLowerCase().includes(normalized))
}

export class ChallengeModelService {
  public async getChallengeModelMeta(
    challengeId: string,
    filters: ModelFilters = {}
  ): Promise<ChallengeModelMeta> {
    const repository = getChallengeModelRepository()
    const meta = await repository.findOne({ where: { challengeId } })

    // If no meta exists, return empty structure instead of null
    if (!meta) {
      const emptyMeta = new ChallengeModelMeta()
      emptyMeta.challengeId = challengeId
      emptyMeta.description = ''
      emptyMeta.searchPlaceholder = 'Tìm kiếm model...'
      emptyMeta.tabs = []
      emptyMeta.actions = []
      emptyMeta.models = []
      return emptyMeta
    }

    const visibilityFilter = filters.visibility
    const searchFilter = filters.search?.trim().toLowerCase() ?? ''

    if (!visibilityFilter && !searchFilter) {
      return meta
    }

    const filteredModels = (meta.models ?? []).filter(
      (model) => matchesVisibility(model, visibilityFilter) && matchesSearch(model, searchFilter)
    )

    const clonedMeta = Object.assign(new ChallengeModelMeta(), meta)
    clonedMeta.models = filteredModels
    return clonedMeta
  }
}
