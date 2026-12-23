import dotenv from 'dotenv'
import express from 'express'
import cors from 'cors'
import analyzeRoutes from './routes/analyze.js'
import healthRoutes from './routes/health.js'

dotenv.config({ quiet: true })

const app = express()
const port = Number(process.env.PORT || 5000)

app.use(cors({ origin: 'http://localhost:5173' }))
// Allow room for JSON escaping in text extracted from 10 MB uploads.
app.use(express.json({ limit: '22mb' }))
app.use('/api/analyze', analyzeRoutes)
app.use('/api/health', healthRoutes)

app.use((err, req, res, next) => {
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ success: false, message: 'Transcript too large. Please shorten it and retry.' })
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Invalid JSON request.' })
  }
  res.status(500).json({ success: false, message: 'Unable to receive the transcript. Please retry.' })
})

// Bind both localhost addresses explicitly to keep the API local.
for (const host of ['127.0.0.1', '::1']) {
  app.listen(port, host, (error) => {
    if (error) throw error
    console.log(`MeetingAI backend listening on ${host} port ${port}`)
  })
}
