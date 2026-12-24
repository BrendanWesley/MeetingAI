// Synthetic PDF extraction with a correction, speaker turns and wrapped text.
export function longTranscript() {
  const lines = [
    '[09:00:00] Mei: I said fifty nodes earlier. Correction: the limit is fifteen nodes, not fifty.',
    '[09:00:15] Eli: We agreed to keep the “Cafe\u0301”\r\n   cluster at\u00a0fifteen nodes.',
    '[09:00:30] Jo: I’ll\tsend the\n   rollout plan by next Friday.',
    '[09:00:45] Mei: We might add another region later. It is only a suggestion.',
    '[09:01:00] Eli: Who will review the failover test? That is still open.',
  ]
  const systems = ['cache', 'proxy', 'event bus', 'read replica', 'batch queue', 'metrics API', 'log sink', 'edge router']
  const notes = [
    'The p95 rose under load. I checked the trace and saw no data loss.',
    'After the last restart we saw a spike in memory use, then a slow drop.',
    'There was no change in throughput when we cut the batch size in half.',
    'The dashboard shows a small gap in the log stream at the top of the hour.',
    'Our test used real traffic rates but the data was from a local test set.',
    'I checked the old build too. It had the same delay under high load.',
    'The new timeout is still a draft. We have no sign off on that value.',
  ]
  let i = 0
  while (lines.join(' ').split(/\s+/).length < 1490) {
    const time = new Date((9 * 3600 + 75 + 30 * i) * 1000).toISOString().slice(11, 19)
    lines.push(`[${time}] ${['Jo', 'Eli', 'Mei'][i % 3]}: On the ${systems[i % systems.length]}:\t${notes[i % notes.length]}`)
    i++
  }
  const tail = 'Mei: Before we wrap up please note that these charts and logs reflect test traffic in the staging environment'
  lines.push(tail.split(' ').slice(0, 1513 - lines.join(' ').split(/\s+/).length).join(' ') + '.')
  const text = lines.join('\r\n')
  let extra = 9642 - text.length
  // Distribute layout whitespace across line breaks and PDF columns.
  return text.replace(/\s+/g, space => {
    const n = Math.min(extra, space.includes('\n') ? 8 : 1)
    extra -= n
    return space + ' '.repeat(n)
  })
}
