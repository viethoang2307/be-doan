import { AuthController } from '@/module/auth/controllers/auth.controller'
import express from 'express'
import { container } from 'tsyringe'
const router = express.Router()

const authController = container.resolve(AuthController) // ✅ tsyringe inject AuthService tự động

// Routes
router.post('/auth/login-firebase', authController.loginOAuth)

export default router
