import { Router } from 'express'
import { analyzeMeeting } from '../controllers/analyzeController.js'

const router = Router()
router.post('/', analyzeMeeting)

export default router
