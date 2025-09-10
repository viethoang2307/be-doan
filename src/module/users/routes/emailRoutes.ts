import { EmailController } from '@/module/users/controllers/EmailController'
import express from 'express'

const router = express.Router()
const emailController = new EmailController()

// Routes
// router.post('/email', cloudinary.array('attachment'), emailController.sendEmail);
// router.get('/email', emailController.getAllEmails);

export default router
