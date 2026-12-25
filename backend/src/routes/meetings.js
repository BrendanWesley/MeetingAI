import express from 'express'
import * as controller from '../controllers/meetingController.js'

const router = express.Router()
router.get('/', controller.list)
router.post('/', express.json({ limit: '32mb' }), controller.save)
router.get('/:id', controller.get)
router.patch('/:id', express.json({ limit: '8kb' }), controller.rename)
router.delete('/:id', controller.remove)
router.use(controller.handleMeetingError)
export default router
