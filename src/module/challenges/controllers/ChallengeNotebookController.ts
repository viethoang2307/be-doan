import { buildResponse } from '@/exceptions/api'
import {
  ChallengeNotebook,
  NotebookCommentsDetail,
  NotebookDetail,
  NotebookInputDataset,
  NotebookInputFile,
  NotebookInputSummary,
  NotebookLogsDetail,
  NotebookOutputDetail,
  NotebookVisibility
} from '@/models/entity/challengeNotebook.entity'
import { ChallengeNotebookService } from '@/module/challenges/services/ChallengeNotebookService'
import { HTTP_STATUS, RESPONSE } from '@/utils/constants/Constant'
import { Request, Response } from 'express'

interface NotebookListItemDto {
  id: string
  challengeId: string
  title: string
  author: string
  updatedAt: string
  comments: number
  score?: string
  medal?: 'gold' | 'silver' | 'bronze'
  pinned?: boolean
  visibility: NotebookVisibility | NotebookVisibility[]
  avatarUrl?: string
  competition: string
}

interface NotebookDetailDto {
  id: string
  challengeId: string
  detail: NotebookDetail
  input: {
    summary: NotebookInputSummary | null
    files: NotebookInputFile[]
    datasets: NotebookInputDataset[]
    preview: string | null
  }
  output: NotebookOutputDetail | null
  logs: NotebookLogsDetail | null
  comments: NotebookCommentsDetail | null
}

const toListItemDto = (notebook: ChallengeNotebook): NotebookListItemDto => ({
  id: notebook.id,
  challengeId: notebook.challengeId,
  title: notebook.detail.title,
  author: notebook.detail.author,
  updatedAt: notebook.detail.updatedAt,
  comments: notebook.detail.comments,
  score: notebook.detail.score,
  medal: notebook.detail.medal,
  pinned: notebook.detail.pinned,
  visibility: notebook.detail.visibility,
  avatarUrl: notebook.detail.avatarUrl,
  competition: notebook.detail.competition
})

const toDetailDto = (notebook: ChallengeNotebook): NotebookDetailDto => ({
  id: notebook.id,
  challengeId: notebook.challengeId,
  detail: notebook.detail,
  input: {
    summary: notebook.inputSummary ?? null,
    files: notebook.inputFiles ?? [],
    datasets: notebook.inputDatasets ?? [],
    preview: notebook.inputPreview ?? null
  },
  output: notebook.outputData ?? null,
  logs: notebook.logsData ?? null,
  comments: notebook.commentsData ?? null
})

export class ChallengeNotebookController {
  private readonly notebookService = new ChallengeNotebookService()

  public listNotebooks = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params
      const notebooks = await this.notebookService.getChallengeNotebooks(id)

      buildResponse(res, {
        statusCode: HTTP_STATUS.OK,
        message: RESPONSE.NOTEBOOK.LIST_FETCHED,
        data: notebooks.map(toListItemDto)
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch notebooks'
      buildResponse(res, {
        success: false,
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message
      })
    }
  }

  public getNotebookById = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id, notebookId } = req.params
      const notebook = await this.notebookService.getChallengeNotebook(id, notebookId)

      if (!notebook) {
        buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.NOT_FOUND,
          message: RESPONSE.NOTEBOOK.NOT_FOUND
        })
        return
      }

      buildResponse(res, {
        statusCode: HTTP_STATUS.OK,
        message: RESPONSE.NOTEBOOK.DETAIL_FETCHED,
        data: toDetailDto(notebook)
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch notebook detail'
      buildResponse(res, {
        success: false,
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message
      })
    }
  }
}
