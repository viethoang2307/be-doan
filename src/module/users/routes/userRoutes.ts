import { UserController } from '@/module/users/controllers/UserController'
import { Router } from 'express'

const router = Router()
const userController = new UserController()

router.get('/', userController.listUsers)

export default router
