import fs from 'fs'
import path from 'path'

// Đọc file text
export function readFile(filePath: string): string {
  return fs.readFileSync(filePath, 'utf-8')
}

// Ghi file
export function writeFile(filePath: string, data: string): void {
  fs.writeFileSync(filePath, data, { encoding: 'utf-8' })
}

// Xóa file
export function deleteFile(filePath: string): void {
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath)
  }
}

// Lấy extension của file
export function getFileExtension(fileName: string): string {
  return path.extname(fileName).toLowerCase()
}
