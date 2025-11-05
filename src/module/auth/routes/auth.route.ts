import { AuthController } from '@/module/auth/controllers/auth.controller'
import express from 'express'
import { container } from 'tsyringe'
const router = express.Router()

const authController = container.resolve(AuthController) // ✅ tsyringe inject AuthService tự động

/**
 * @swagger
 * /auth/login-firebase:
 *   post:
 *     summary: Login with Firebase
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               idToken:
 *                 type: string
 *                 description: Firebase ID token
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: object
 *                   properties:
 *                     token:
 *                       type: string
 *                       description: JWT token
 *                     user:
 *                       type: object
 *                       description: User information
 *                 message:
 *                   type: string
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 */
router.post('/auth/login-firebase', authController.loginOAuth)

export default router
