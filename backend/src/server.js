import { fileURLToPath } from 'node:url'
import { existsSync } from 'node:fs'
import path from 'node:path'
import dotenv from 'dotenv'
import express from 'express'
import analyzeRoutes from './routes/analyze.js'
import healthRoutes from './routes/health.js'

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)), quiet: true })

const app = express()
const port = Number(process.env.PORT || 5000)
const production = process.env.NODE_ENV === 'production'
app.disable('x-powered-by')

// Render terminates incoming connections at its reverse proxy.
if (process.env.RENDER === 'true') app.set('trust proxy', 1)

app.use('/api/analyze', analyzeRoutes)
app.use('/api/health', healthRoutes)
app.use('/api', (req, res) => {
  res.status(404).json({ success: false, message: 'API route not found.' })
})

if (production) {
  const dist = fileURLToPath(new URL('../../frontend/dist/', import.meta.url))
  const index = path.join(dist, 'index.html')
  if (!existsSync(index)) throw new Error('Missing frontend build. Run npm run build first.')

  app.use(express.static(dist))
  app.get('/{*path}', (req, res, next) => {
    // Only client-side page navigations should receive the React shell.
    const hidden = req.params.path?.some(part => part.startsWith('.'))
    if (hidden || req.path.startsWith('/assets/') || path.extname(req.path) || !req.accepts('html')) {
      return next()
    }
    res.sendFile(index)
  })
}

app.use((req, res) => res.status(404).send('Not found'))
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err)
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ success: false, message: 'Transcript too large. Please shorten it and retry.' })
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Invalid JSON request.' })
  }
  if (err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({ success: false, message: 'Invalid request.' })
  }
  res.status(500).json({ success: false, message: 'Unable to process the request. Please retry.' })
})

const hosts = production ? ['0.0.0.0'] : ['127.0.0.1', '::1']
for (const host of hosts) {
  app.listen(port, host, (error) => {
    if (error) throw error
    console.log(`MeetingAI listening on ${host} port ${port}`)
  })
}
