import {
  ChallengeNotebook,
  NotebookVisibility
} from '@/models/entity/challengeNotebook.entity'
import { getChallengeNotebookRepository } from '@/repository/repository'

type NotebookMedalFilter = 'gold' | 'silver' | 'bronze' | 'none'
type NotebookPinnedFilter = 'pinned' | 'unpinned'

interface NotebookListFilters {
  search?: string
  visibility?: NotebookVisibility
  medals?: NotebookMedalFilter[]
  pinned?: NotebookPinnedFilter
}

const MEDAL_FILTER_VALUES: NotebookMedalFilter[] = ['gold', 'silver', 'bronze', 'none']
const PINNED_FILTER_VALUES: NotebookPinnedFilter[] = ['pinned', 'unpinned']

const normalizeMedalFilters = (medals: NotebookMedalFilter[] | undefined): NotebookMedalFilter[] =>
  Array.from(new Set(medals ?? [])).filter((medal): medal is NotebookMedalFilter =>
    MEDAL_FILTER_VALUES.includes(medal)
  )

const normalizePinnedFilter = (pinned: NotebookPinnedFilter | undefined): NotebookPinnedFilter | undefined =>
  pinned && PINNED_FILTER_VALUES.includes(pinned) ? pinned : undefined

export class ChallengeNotebookService {
  public async getChallengeNotebooks(
    challengeId: string,
    filters: NotebookListFilters = {}
  ): Promise<ChallengeNotebook[]> {
    const repository = getChallengeNotebookRepository()
    const notebooks = await repository.find({ where: { challengeId }, order: { createdAt: 'ASC' } })

    const normalizedSearch = filters.search?.trim().toLowerCase() ?? ''
    const normalizedVisibility =
      filters.visibility && filters.visibility !== 'all' ? filters.visibility : undefined
    const normalizedMedals = normalizeMedalFilters(filters.medals)
    const normalizedPinned = normalizePinnedFilter(filters.pinned)

    if (!normalizedSearch && !normalizedVisibility && !normalizedMedals.length && !normalizedPinned) {
      return notebooks
    }

    return notebooks.filter((notebook) => {
      const detail = notebook.detail

      if (normalizedVisibility) {
        const visibilityValue = detail.visibility
        if (Array.isArray(visibilityValue)) {
          if (!visibilityValue.includes(normalizedVisibility)) {
            return false
          }
        } else if (visibilityValue !== normalizedVisibility) {
          return false
        }
      }

      if (normalizedMedals.length) {
        const medalValue = (detail.medal ?? 'none') as NotebookMedalFilter
        if (!normalizedMedals.includes(medalValue)) {
          return false
        }
      }

      if (normalizedPinned === 'pinned' && !detail.pinned) {
        return false
      }

      if (normalizedPinned === 'unpinned' && detail.pinned) {
        return false
      }

      if (normalizedSearch) {
        const textFields: Array<string | undefined> = [
          detail.title,
          detail.author,
          detail.competition,
          detail.summary,
          detail.language,
          detail.score
        ]
        const tags = Array.isArray(detail.tags) ? detail.tags : []
        const hasTextMatch = textFields.some(
          (field) => typeof field === 'string' && field.toLowerCase().includes(normalizedSearch)
        )
        const hasTagMatch = tags.some((tag) => tag.toLowerCase().includes(normalizedSearch))

        if (!hasTextMatch && !hasTagMatch) {
          return false
        }
      }

      return true
    })
  }

  public async getChallengeNotebook(challengeId: string, notebookId: string): Promise<ChallengeNotebook | null> {
    const repository = getChallengeNotebookRepository()

    return repository.findOne({ where: { challengeId, id: notebookId } })
  }
}
