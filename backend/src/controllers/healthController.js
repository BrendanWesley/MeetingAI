export function getHealth(req, res) {
  res.json({
    success: true,
    message: 'MeetingAI backend is running',
    status: 'healthy',
  })
}
