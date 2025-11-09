import { ItemController } from '@/module/challenges/controllers/ItemController'
import { Router } from 'express'

const router = Router()
const itemController = new ItemController()

router.get('/', itemController.listItems)
router.get('/:id', itemController.getItemById)

export default router

