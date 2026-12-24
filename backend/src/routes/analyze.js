import express, { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { analyzeMeeting } from '../controllers/analyzeController.js'

const router = Router()
const limits = {
  windowMs: 60_000,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { success: false, message: 'Too many analysis requests. Please retry in a minute.' },
}

// Apply limits before parsing large uploads. Both counters are local to this process.
const perClient = rateLimit({ ...limits, limit: 5 })
const perServer = rateLimit({ ...limits, limit: 20, keyGenerator: () => 'all' })
router.post('/', perClient, perServer, express.json({ limit: '22mb' }), analyzeMeeting)

export default router
