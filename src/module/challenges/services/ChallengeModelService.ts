import {
  ChallengeModelItem,
  ChallengeModelMeta
} from '@/models/entity/challengeModel.entity'
import { getChallengeModelRepository } from '@/repository/challengeRepo/challenge.repository'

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

  public async createModel(challengeId: string, modelData: ChallengeModelItem): Promise<ChallengeModelItem> {
    const repository = getChallengeModelRepository()
    
    // Get or create meta
    let meta = await repository.findOne({ where: { challengeId } })
    
    if (!meta) {
      meta = repository.create({
        challengeId,
        description: '',
        searchPlaceholder: 'Tìm kiếm model...',
        tabs: [],
        actions: [],
        models: []
      })
      await repository.save(meta)
    }

    // Generate ID if not provided
    if (!modelData.id) {
      const timestamp = Date.now()
      modelData.id = `${challengeId}-model-${timestamp}`
    }

    // Set default values
    if (!modelData.updatedAt) {
      modelData.updatedAt = new Date().toLocaleString('vi-VN')
    }
    if (!modelData.visibility) {
      modelData.visibility = 'yours'
    }
    if (!modelData.filePath) {
      modelData.filePath = null
    }
    if (!modelData.fileName) {
      modelData.fileName = null
    }

    // Add model to the array
    const models = meta.models || []
    models.push(modelData)
    meta.models = models

    // Update the updated_at timestamp
    meta.updatedAt = new Date()

    await repository.save(meta)

    return modelData
  }
}
