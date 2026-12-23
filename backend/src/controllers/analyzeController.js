export function analyzeMeeting(req, res) {
  const { meetingTitle, transcript } = req.body ?? {}

  if (typeof transcript !== 'string' || !transcript.trim()) {
    return res.status(400).json({
      success: false,
      message: 'Please provide a non-empty transcript.',
    })
  }
  if (meetingTitle !== undefined && typeof meetingTitle !== 'string') {
    return res.status(400).json({ success: false, message: 'Meeting title must be text.' })
  }

  // Count without allocating an array of every word in a large transcript.
  const word = /\S+/g
  let wordCount = 0
  while (word.test(transcript)) wordCount++

  res.json({
    success: true,
    message: 'Transcript received successfully.',
    wordCount,
    characterCount: transcript.length,
  })
}
