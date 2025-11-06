import admin from 'firebase-admin'
import { readFileSync } from 'fs'
import path from 'path'

// SỬA TẠI ĐÂY: Thay đổi '../serviceAccountKey.json' thành './serviceAccountKey.json'
// Hoặc đơn giản hơn là 'serviceAccountKey.json' vì nó cùng cấp với __dirname
const serviceAccountPath = path.resolve(__dirname, 'serviceAccountKey.json')

const serviceAccount = JSON.parse(readFileSync(serviceAccountPath, 'utf8'))

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
})

export const auth = admin.auth()
export const db = admin.firestore()
