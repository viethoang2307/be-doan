import { buildResponse } from '@/exceptions/api'
import { getChallengeDataFileRepository, getChallengeRepository, getChallengeDataRepository } from '@/repository/challengeRepo/challenge.repository'
import { ChallengeDataFileType } from '@/models/entity/challengeDataFile.entity'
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
        // Ensure ChallengeData exists
        let challengeData = await dataRepository.findOne({ where: { challengeId } })
        if (!challengeData) {
          challengeData = dataRepository.create({
            challengeId,
            datasetDescription: null,
            dataFields: []
          })
          await dataRepository.save(challengeData)
        }

        const dataFileRepository = getChallengeDataFileRepository()
        
        // Map fileCategory to enum
        let category: ChallengeDataFileType
        if (fileCategory === 'training') {
          category = ChallengeDataFileType.TRAINING
        } else if (fileCategory === 'test') {
          category = ChallengeDataFileType.TEST
          // Delete existing test file (single file only)
          await dataFileRepository.delete({ challengeId, category: ChallengeDataFileType.TEST })
        } else if (fileCategory === 'exampleSubmission') {
          category = ChallengeDataFileType.EXAMPLE_SUBMISSION
          // Delete existing example submission file (single file only)
          await dataFileRepository.delete({ challengeId, category: ChallengeDataFileType.EXAMPLE_SUBMISSION })
        } else if (fileCategory === 'expectedOutput' || isExpectedOutput === 'true') {
          category = ChallengeDataFileType.EXPECTED_OUTPUT
          // Delete existing expected output file (single file only)
          await dataFileRepository.delete({ challengeId, category: ChallengeDataFileType.EXPECTED_OUTPUT })
          
          // Select 30% of rows randomly for scoring
          try {
            const actualFilePath = path.join(process.cwd(), 'uploads/challenges', challengeId, file.filename)
            if (fs.existsSync(actualFilePath)) {
              const rowIndices = await ChallengeFileController.selectScoringRows(actualFilePath, 0.3)
              challengeData.scoringRowIndices = rowIndices
              await dataRepository.save(challengeData)
            }
          } catch (error) {
            console.error('Error selecting scoring rows:', error)
          }
        } else {
          category = ChallengeDataFileType.TRAINING // default
        }

        // Create file record in challenge_data_file table
        const dataFile = dataFileRepository.create({
          challengeId,
          fileName: file.originalname,
          filePath: downloadPath,
          description: description || null,
          fileSize: file.size || null,
          fileType: file.mimetype || null,
          category
        })
        await dataFileRepository.save(dataFile)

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
        order: { createdAt: 'ASC' }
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

      // Collect all files from challenge_data_file table
      const dataFileRepo = getChallengeDataFileRepository()
      const dataFiles = await dataFileRepo.find({
        where: { challengeId },
        order: { createdAt: 'ASC' }
      })

      const allFiles: Array<{ fileName: string; filePath: string; category: string }> = []

      // Map files from challenge_data_file table
      dataFiles.forEach((file) => {
        if (file.filePath && file.category) {
          allFiles.push({
            fileName: file.fileName,
            filePath: file.filePath,
            category: file.category
          })
        }
      })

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

  /**
   * Select random rows from CSV file for scoring (30% of total rows)
   */
  private static async selectScoringRows(csvFilePath: string, percentage: number = 0.3): Promise<number[]> {
    try {
      // Read CSV file to count total rows (excluding header)
      const fileContent = fs.readFileSync(csvFilePath, 'utf-8')
      const lines = fileContent.split('\n').filter(line => line.trim().length > 0)
      
      if (lines.length < 2) {
        // Only header or empty file, return empty array
        return []
      }
      
      // Total data rows (excluding header)
      const totalRows = lines.length - 1
      const numRowsToSelect = Math.max(1, Math.floor(totalRows * percentage))
      
      // Generate array of all row indices (0-indexed, excluding header)
      const allIndices = Array.from({ length: totalRows }, (_, i) => i)
      
      // Shuffle and select first N indices
      for (let i = allIndices.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [allIndices[i], allIndices[j]] = [allIndices[j], allIndices[i]]
      }
      
      // Select first numRowsToSelect indices and sort them
      const selectedIndices = allIndices.slice(0, numRowsToSelect).sort((a, b) => a - b)
      
      return selectedIndices
    } catch (error) {
      console.error('Error selecting scoring rows:', error)
      throw error
    }
  }
}

