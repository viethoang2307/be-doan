import multer from 'multer'
import path from 'path'
import fs from 'fs'

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, '../../uploads/challenges')
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true })
}

// Configure local storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const challengeId = req.params.challengeId || req.params.id
    const challengeDir = path.join(uploadsDir, challengeId)
    
    // Create challenge-specific directory if it doesn't exist
    if (!fs.existsSync(challengeDir)) {
      fs.mkdirSync(challengeDir, { recursive: true })
    }
    
    cb(null, challengeDir)
  },
  filename: (req, file, cb) => {
    // Generate unique filename: timestamp-originalname
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
    const ext = path.extname(file.originalname)
    const basename = path.basename(file.originalname, ext)
    cb(null, `${basename}-${uniqueSuffix}${ext}`)
  }
})

// File filter - only accept CSV files
const fileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  // Only accept CSV files - check extension first (more reliable than MIME type)
  const fileExt = path.extname(file.originalname).toLowerCase()
  
  if (fileExt === '.csv') {
    cb(null, true)
  } else {
    cb(new Error('Chỉ chấp nhận file CSV. Vui lòng tải lên file có phần mở rộng .csv'))
  }
}

// Configure multer
const challengeFileUploadLocal = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 100 * 1024 * 1024 // 100MB max file size
  }
})

export default challengeFileUploadLocal

