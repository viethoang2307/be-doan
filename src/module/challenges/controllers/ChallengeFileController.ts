import { buildResponse } from '@/exceptions/api'
import { getChallengeDataFileRepository, getChallengeRepository } from '@/repository/userRepo/user.repository'
import { HTTP_STATUS, RESPONSE } from '@/utils/constants/Constant'
import { Request, Response } from 'express'

export class ChallengeFileController {
  /**
   * Upload challenge data file
   */
  static async uploadFile(req: Request, res: Response) {
    try {
      const { challengeId } = req.params
      const { description } = req.body
      const file = req.file

      if (!file) {
        return buildResponse(res, {
          statusCode: HTTP_STATUS.BAD_REQUEST,
          message: 'Không có file được tải lên',
          data: null
        })
      }

      // Verify challenge exists
      const challengeRepo = getChallengeRepository()
      const challenge = await challengeRepo.findOne({ where: { id: challengeId } })

      if (!challenge) {
        return buildResponse(res, {
          statusCode: HTTP_STATUS.NOT_FOUND,
          message: RESPONSE.CHALLENGE.NOT_FOUND,
          data: null
        })
      }

      // Save file metadata to database
      const dataFileRepo = getChallengeDataFileRepository()

      // Get max display order
      const existingFiles = await dataFileRepo.find({ where: { challengeId } })
      const maxOrder = existingFiles.length > 0 ? Math.max(...existingFiles.map((f) => f.displayOrder)) : -1

      const dataFile = dataFileRepo.create({
        challengeId,
        fileName: file.originalname,
        filePath: (file as any).path, // Cloudinary path
        description: description || null,
        fileSize: file.size,
        fileType: file.mimetype,
        displayOrder: maxOrder + 1
      })

      await dataFileRepo.save(dataFile)

      return buildResponse(res, {
        statusCode: HTTP_STATUS.OK,
        message: RESPONSE.FILE.UPLOAD_SUCCESS,
        data: {
          id: dataFile.id,
          fileName: dataFile.fileName,
          filePath: dataFile.filePath,
          description: dataFile.description,
          fileSize: dataFile.fileSize,
          fileType: dataFile.fileType
        }
      })
    } catch (error: any) {
      console.error('Error uploading file:', error)
      return buildResponse(res, {
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message: RESPONSE.COMMON.SERVER_ERROR,
        error: error.message
      })
    }
  }

  /**
   * Get all files for a challenge
   */
  static async getFiles(req: Request, res: Response) {
    try {
      const { challengeId } = req.params

      const dataFileRepo = getChallengeDataFileRepository()
      const files = await dataFileRepo.find({
        where: { challengeId },
        order: { displayOrder: 'ASC' }
      })

      return buildResponse(res, {
        statusCode: HTTP_STATUS.OK,
        message: 'Lấy danh sách file thành công',
        data: files
      })
    } catch (error: any) {
      console.error('Error fetching files:', error)
      return buildResponse(res, {
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message: RESPONSE.COMMON.SERVER_ERROR,
        error: error.message
      })
    }
  }

  /**
   * Delete a file
   */
  static async deleteFile(req: Request, res: Response) {
    try {
      const { fileId } = req.params

      const dataFileRepo = getChallengeDataFileRepository()
      const file = await dataFileRepo.findOne({ where: { id: parseInt(fileId) } })

      if (!file) {
        return buildResponse(res, {
          statusCode: HTTP_STATUS.NOT_FOUND,
          message: RESPONSE.COMMON.NOT_FOUND,
          data: null
        })
      }

      await dataFileRepo.remove(file)

      return buildResponse(res, {
        statusCode: HTTP_STATUS.OK,
        message: RESPONSE.COMMON.ACTION_SUCCESS,
        data: null
      })
    } catch (error: any) {
      console.error('Error deleting file:', error)
      return buildResponse(res, {
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message: RESPONSE.COMMON.SERVER_ERROR,
        error: error.message
      })
    }
  }
}

