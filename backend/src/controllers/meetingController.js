import { z } from 'zod'
import * as meetings from '../services/meetingService.js'

const text = z.string().refine(value => value.trim() && !value.includes('\0'))
const title = z.string().trim().min(1).max(300).refine(value => !value.includes('\0'))
// Strip client verification flags and offsets. Only the server can set them.
const evidence = z.string().nullish()
const saveSchema = z.object({
  saveId: z.uuid(),
  title: title.default('Untitled Meeting'),
  meetingDate: z.iso.date().nullish(),
  sourceType: z.enum(['PASTE', 'TXT', 'PDF', 'DOCX']),
  originalFileName: z.string().max(512).regex(/^[^/\\\0]+$/).nullish(),
  transcript: text,
  analysis: z.object({
    summary: text,
    decisions: z.array(z.object({ decision: text, evidence })),
    actionItems: z.array(z.object({ task: text, assignee: text.nullable(), deadline: text.nullable(), evidence })),
    openQuestions: z.array(text),
  }),
})
const listSchema = z.object({
  page: z.coerce.number().int().min(1).max(1000000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  search: z.string().trim().max(300).default(''),
  sort: z.enum(['asc', 'desc']).default('desc'),
})

export async function save(req, res) {
  const meeting = await meetings.saveMeeting(saveSchema.parse(req.body))
  if (!meeting) return res.status(409).json({ success: false, message: 'This save ID is already in use.' })
  res.status(meeting.alreadySaved ? 200 : 201).json({ success: true, meeting })
}

export async function list(req, res) {
  const data = await meetings.listMeetings(listSchema.parse(req.query))
  res.json({ success: true, ...data })
}

function missing(res) {
  return res.status(404).json({ success: false, message: 'Meeting not found.' })
}

export async function get(req, res) {
  const meeting = await meetings.getMeeting(z.uuid().parse(req.params.id))
  if (!meeting) return missing(res)
  res.json({ success: true, meeting })
}

export async function rename(req, res) {
  const input = z.strictObject({ title }).parse(req.body)
  const meeting = await meetings.renameMeeting(z.uuid().parse(req.params.id), input.title)
  res.json({ success: true, meeting })
}

export async function remove(req, res) {
  await meetings.deleteMeeting(z.uuid().parse(req.params.id))
  res.sendStatus(204)
}

export function handleMeetingError(error, req, res, next) {
  if (error instanceof z.ZodError) {
    return res.status(400).json({ success: false, message: 'Invalid meeting data, ID or search options.' })
  }
  if (error.code === 'P2025') return missing(res)
  if (error.status && error.type) return next(error)
  res.status(503).json({ success: false, message: 'Meeting storage is unavailable. Check the database connection and migrations.' })
}
