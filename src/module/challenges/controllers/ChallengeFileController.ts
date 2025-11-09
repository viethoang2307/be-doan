import { buildResponse } from '@/exceptions/api'
import { getChallengeDataFileRepository, getChallengeRepository, getChallengeDataRepository } from '@/repository/challengeRepo/challenge.repository'
import { HTTP_STATUS, RESPONSE } from '@/utils/constants/Constant'
import { Request, Response } from 'express'
import path from 'path'
import fs from 'fs'
import archiver from 'archiver'

export class ChallengeFileController {
  /**
   * Upload challenge data file
   */
  static async uploadFile(req: Request, res: Response) {
    try {
      const { challengeId } = req.params
      const { description, isExpectedOutput, fileCategory } = req.body
      const file = req.file

      if (!file) {
        return buildResponse(res, {
          statusCode: HTTP_STATUS.BAD_REQUEST,
          message: 'Không có file được tải lên',
          data: null
        })
      }

      // Validate CSV file extension
      const fileExtension = file.originalname.toLowerCase().split('.').pop()
      if (fileExtension !== 'csv') {
        return buildResponse(res, {
          statusCode: HTTP_STATUS.BAD_REQUEST,
          message: 'Chỉ chấp nhận file CSV. Vui lòng tải lên file có phần mở rộng .csv',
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

      // Store relative path for download
      const downloadPath = `/api/v1/challenges/files/download/${challengeId}/${file.filename}`
      const dataRepository = getChallengeDataRepository()
      
      // Handle categorized files (training, test, exampleSubmission, expectedOutput)
      if (fileCategory && ['training', 'test', 'exampleSubmission', 'expectedOutput'].includes(fileCategory)) {
        let challengeData = await dataRepository.findOne({ where: { challengeId } })
        
        if (!challengeData) {
          // Create ChallengeData if it doesn't exist
          challengeData = dataRepository.create({
            challengeId,
            datasetDescription: null,
            dataFields: [],
            dataExplorerFiles: [],
            summary: [],
            metadata: [],
            trainingFiles: [],
            testFiles: [],
            exampleSubmissionFiles: [],
            expectedOutputFiles: []
          })
        }

        const fileEntry = {
          fileName: file.originalname,
          filePath: downloadPath,
          description: description || undefined
        }

        // Add file to appropriate category
        if (fileCategory === 'training') {
          challengeData.trainingFiles = [...(challengeData.trainingFiles || []), fileEntry]
        } else if (fileCategory === 'test') {
          challengeData.testFiles = [...(challengeData.testFiles || []), fileEntry]
        } else if (fileCategory === 'exampleSubmission') {
          challengeData.exampleSubmissionFiles = [...(challengeData.exampleSubmissionFiles || []), fileEntry]
        } else if (fileCategory === 'expectedOutput' || isExpectedOutput === 'true') {
          challengeData.expectedOutputFiles = [...(challengeData.expectedOutputFiles || []), fileEntry]
        }
        
        await dataRepository.save(challengeData)

        const categoryMessages: Record<string, string> = {
          training: 'File training đã được tải lên thành công',
          test: 'File test đã được tải lên thành công',
          exampleSubmission: 'File ví dụ submission đã được tải lên thành công',
          expectedOutput: 'File kết quả mong đợi đã được tải lên thành công'
        }

        return buildResponse(res, {
          statusCode: HTTP_STATUS.OK,
          message: categoryMessages[fileCategory] || 'File đã được tải lên thành công',
          data: {
            fileName: file.originalname,
            filePath: downloadPath,
            fileSize: file.size,
            fileType: file.mimetype,
            category: fileCategory
          }
        })
      }

      // If no category is provided, return error (all files must be categorized)
      return buildResponse(res, {
        statusCode: HTTP_STATUS.BAD_REQUEST,
        message: 'File phải được phân loại (training, test, exampleSubmission, hoặc expectedOutput)',
        data: null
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
   * Download all files as a zip
   */
  static async downloadAllFiles(req: Request, res: Response) {
    try {
      const { challengeId } = req.params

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

      // Get all files from challenge data
      const dataRepository = getChallengeDataRepository()
      const challengeData = await dataRepository.findOne({ where: { challengeId } })

      if (!challengeData) {
        return buildResponse(res, {
          statusCode: HTTP_STATUS.NOT_FOUND,
          message: 'Không tìm thấy dữ liệu thử thách',
          data: null
        })
      }

      // Collect all files
      const allFiles: Array<{ fileName: string; filePath: string; category: string }> = []

      // Add training files
      if (challengeData.trainingFiles && challengeData.trainingFiles.length > 0) {
        challengeData.trainingFiles.forEach((file) => {
          if (file.filePath) {
            allFiles.push({
              fileName: file.fileName,
              filePath: file.filePath,
              category: 'training'
            })
          }
        })
      }

      // Add test files
      if (challengeData.testFiles && challengeData.testFiles.length > 0) {
        challengeData.testFiles.forEach((file) => {
          if (file.filePath) {
            allFiles.push({
              fileName: file.fileName,
              filePath: file.filePath,
              category: 'test'
            })
          }
        })
      }

      // Add example submission files
      if (challengeData.exampleSubmissionFiles && challengeData.exampleSubmissionFiles.length > 0) {
        challengeData.exampleSubmissionFiles.forEach((file) => {
          if (file.filePath) {
            allFiles.push({
              fileName: file.fileName,
              filePath: file.filePath,
              category: 'example_submission'
            })
          }
        })
      }

      // Add expected output files
      if (challengeData.expectedOutputFiles && challengeData.expectedOutputFiles.length > 0) {
        challengeData.expectedOutputFiles.forEach((file) => {
          if (file.filePath) {
            allFiles.push({
              fileName: file.fileName,
              filePath: file.filePath,
              category: 'expected_output'
            })
          }
        })
      }

      if (allFiles.length === 0) {
        return buildResponse(res, {
          statusCode: HTTP_STATUS.BAD_REQUEST,
          message: 'Không có file nào để tải xuống',
          data: null
        })
      }

      // Extract filenames from file paths
      // Path format: /api/v1/challenges/files/download/{challengeId}/{filename}
      const challengeDir = path.join(process.cwd(), 'uploads/challenges', challengeId)

      // Set response headers for zip download
      const zipFileName = `${challengeId}-data-files.zip`
      res.setHeader('Content-Type', 'application/zip')
      res.setHeader('Content-Disposition', `attachment; filename="${zipFileName}"`)

      // Create zip archive
      const archive = archiver('zip', {
        zlib: { level: 9 } // Maximum compression
      })

      // Handle archive errors
      archive.on('error', (err) => {
        console.error('Archive error:', err)
        if (!res.headersSent) {
          return buildResponse(res, {
            statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
            message: 'Lỗi khi tạo file zip',
            error: err.message
          })
        }
      })

      // Pipe archive to response
      archive.pipe(res)

      // Add files to archive
      for (const file of allFiles) {
        // Extract filename from path
        const pathParts = file.filePath.split('/')
        const storedFilename = pathParts[pathParts.length - 1]
        const physicalPath = path.join(challengeDir, storedFilename)

        // Check if file exists
        if (fs.existsSync(physicalPath)) {
          // Create directory structure in zip: category/filename
          const zipPath = `${file.category}/${file.fileName}`
          archive.file(physicalPath, { name: zipPath })
        } else {
          console.warn(`File not found: ${physicalPath}`)
        }
      }

      // Finalize the archive
      await archive.finalize()
    } catch (error: any) {
      console.error('Error creating zip file:', error)
      if (!res.headersSent) {
        return buildResponse(res, {
          statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
          message: RESPONSE.COMMON.SERVER_ERROR,
          error: error.message
        })
      }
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

