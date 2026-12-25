import { readFileSync } from 'node:fs'
import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { verifyEvidence } from './analysisSchema.js'
import { model, promptVersion } from './geminiService.js'

// Trust Supabase's public CA only for its own PostgreSQL endpoints.
// pg connection URL options otherwise override the explicit TLS configuration.
function connectionOptions(connectionString) {
  const url = new URL(connectionString)
  if (!url.hostname.endsWith('.pooler.supabase.com') && !url.hostname.endsWith('.supabase.co')) {
    return { connectionString }
  }
  for (const key of ['ssl', 'sslmode', 'sslrootcert', 'sslkey', 'sslcert']) {
    url.searchParams.delete(key)
  }
  const ca = readFileSync(new URL('../../certs/supabase-root-2021.crt', import.meta.url), 'utf8')
  return { connectionString: url.href, ssl: { ca, rejectUnauthorized: true } }
}

let client
function database() {
  if (!process.env.DATABASE_URL) throw new Error('Missing database configuration')
  if (!client) {
    const adapter = new PrismaPg({
      ...connectionOptions(process.env.DATABASE_URL),
      max: 3,
      connectionTimeoutMillis: 5000,
      statement_timeout: 15000,
    }, { schema: 'meetingai' })
    client = new PrismaClient({ adapter, log: [] })
  }
  return client
}

export async function saveMeeting(input) {
  const { saveId, title, sourceType, originalFileName, meetingDate, transcript } = input
  const analysis = verifyEvidence(input.analysis, transcript)
  let wordCount = 0
  const word = /\S+/g
  while (word.test(transcript)) wordCount++

  // The UUID belongs to this analysis, so concurrent or repeated saves collide
  // on the primary key. Prisma nested writes run as one atomic transaction.
  const db = database()
  try {
    return await db.meeting.create({
      data: {
        id: saveId, title, sourceType, originalFileName, wordCount,
        meetingDate: meetingDate ? new Date(meetingDate) : null,
        characterCount: transcript.length,
        transcript: { create: { content: transcript } },
        analysis: { create: {
          summary: analysis.summary, modelName: model, promptVersion,
          decisions: { create: analysis.decisions.map(({ decision, ...evidence }, position) =>
            ({ position, decisionText: decision, ...evidence })) },
          actionItems: { create: analysis.actionItems.map((item, position) => ({ position, ...item })) },
          openQuestions: { create: analysis.openQuestions.map((question, position) => ({ position, question })) },
        } },
      },
      select: { id: true, title: true, createdAt: true },
    })
  } catch (error) {
    if (error.code !== 'P2002') throw error
    const existing = await db.meeting.findUnique({
      where: { id: saveId }, select: { id: true, title: true, createdAt: true, transcript: { select: { content: true } } },
    })
    if (!existing || existing.transcript?.content !== transcript) return null
    const { transcript: ignored, ...meeting } = existing
    return { ...meeting, alreadySaved: true }
  }
}

export async function listMeetings({ page, limit, search, sort }) {
  const db = database()
  const where = search ? { title: { contains: search.replace(/[\\%_]/g, '\\$&'), mode: 'insensitive' } } : {}
  const [total, meetings] = await db.$transaction([
    db.meeting.count({ where }),
    db.meeting.findMany({
      where, orderBy: [{ createdAt: sort }, { id: sort }],
      skip: (page - 1) * limit, take: limit,
      select: {
        id: true, title: true, createdAt: true,
        analysis: { select: { summary: true, _count: { select: {
          decisions: true, actionItems: true, openQuestions: true,
        } } } },
      },
    }),
  ], { isolationLevel: 'RepeatableRead' })
  return {
    page, limit, total,
    meetings: meetings.map(({ analysis, ...meeting }) =>
      ({ ...meeting, summary: analysis.summary, counts: analysis._count })),
  }
}

export async function getMeeting(id) {
  const ordered = { orderBy: { position: 'asc' } }
  const meeting = await database().meeting.findUnique({
    where: { id },
    include: { transcript: true, analysis: { include: {
      decisions: ordered, actionItems: ordered, openQuestions: ordered,
    } } },
  })
  if (!meeting) return null
  const { transcript, analysis, ...fields } = meeting
  return {
    ...fields, transcript: transcript.content,
    analysis: {
      ...analysis,
      decisions: analysis.decisions.map(({ decisionText, ...item }) => ({ ...item, decision: decisionText })),
      openQuestions: analysis.openQuestions.map(item => item.question),
    },
  }
}

export function renameMeeting(id, title) {
  return database().meeting.update({ where: { id }, data: { title }, select: { id: true, title: true } })
}

export function deleteMeeting(id) {
  // The database cascades this single delete to the transcript and all results.
  return database().meeting.delete({ where: { id }, select: { id: true } })
}
