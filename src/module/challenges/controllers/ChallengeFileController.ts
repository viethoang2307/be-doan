import { buildResponse } from '@/exceptions/api'
import { getChallengeDataFileRepository, getChallengeRepository } from '@/repository/challengeRepo/challenge.repository'
import { HTTP_STATUS, RESPONSE } from '@/utils/constants/Constant'
import { Request, Response } from 'express'
import path from 'path'
import fs from 'fs'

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

      // Store relative path for download
      const downloadPath = `/api/v1/challenges/files/download/${challengeId}/${file.filename}`

      const dataFile = dataFileRepo.create({
        challengeId,
        fileName: file.originalname,
        filePath: downloadPath, // Download URL path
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
   * Download a file
   */
  static async downloadFile(req: Request, res: Response) {
    try {
      const { challengeId, filename } = req.params

      // Construct file path using process.cwd() for project root
      const filePath = path.join(process.cwd(), 'uploads/challenges', challengeId, filename)

      console.log('[ChallengeFileController] Attempting to download:', filePath)
      console.log('[ChallengeFileController] File exists:', fs.existsSync(filePath))

      // Check if file exists
      if (!fs.existsSync(filePath)) {
        return buildResponse(res, {
          statusCode: HTTP_STATUS.NOT_FOUND,
          message: 'File không tồn tại',
          data: null
        })
      }

      // Send file
      res.download(filePath, (err) => {
        if (err) {
          console.error('Error downloading file:', err)
          return buildResponse(res, {
            statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
            message: 'Không thể tải file',
            error: err.message
          })
        }
      })
    } catch (error: any) {
      console.error('Error downloading file:', error)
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

      // Extract filename from path to delete physical file
      // Path format: /api/v1/challenges/files/download/{challengeId}/{filename}
      const pathParts = file.filePath.split('/')
      const filename = pathParts[pathParts.length - 1]
      const challengeId = pathParts[pathParts.length - 2]
      const physicalPath = path.join(process.cwd(), 'uploads/challenges', challengeId, filename)

      // Delete physical file if it exists
      if (fs.existsSync(physicalPath)) {
        fs.unlinkSync(physicalPath)
      }

      // Delete database record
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

