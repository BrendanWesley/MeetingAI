const MAX_BYTES = 10 * 1024 * 1024

async function readPdf(file) {
  const pdf = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const worker = await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')
  pdf.GlobalWorkerOptions.workerSrc = worker.default

  const task = pdf.getDocument({ data: await file.arrayBuffer(), stopAtErrors: true })
  try {
    const document = await task.promise
    const pages = []
    for (let number = 1; number <= document.numPages; number++) {
      const page = await document.getPage(number)
      const { items } = await page.getTextContent()
      let line = ''
      for (const item of items) {
        if (!('str' in item)) continue
        line += item.str
        if (item.hasEOL) line += '\n'
      }
      pages.push(line.trim())
      page.cleanup()
    }
    return pages.join('\n\n')
  } finally {
    await task.destroy()
  }
}

async function readDocument(file, type) {
  if (type === 'txt') {
    const text = await file.text()
    if (/[\u0000-\u0008\u000e-\u001f\ufffd]/.test(text)) {
      throw new Error('Save the transcript as plain UTF-8 text and try again.')
    }
    return text
  }

  try {
    if (type === 'pdf') return await readPdf(file)
    const { default: mammoth } = await import('mammoth/mammoth.browser.min.js')
    const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() })
    return result.value
  } catch (error) {
    if (error.name === 'PasswordException') {
      throw new Error('This PDF is password protected. Choose an unlocked copy.')
    }
    throw new Error(`Cannot read this ${type.toUpperCase()}. It may be damaged or in the wrong format.`)
  }
}

export async function extractTranscript(file) {
  const type = file.name.match(/\.(txt|pdf|docx)$/i)?.[1].toLowerCase()
  if (!type) throw new Error('Unsupported format. Choose a TXT, PDF or DOCX file.')
  if (file.size > MAX_BYTES) throw new Error('File too large. Choose a file of 10 MB or less.')
  if (!file.size) throw new Error('This file is empty. Choose another file.')

  const text = (await readDocument(file, type)).replace(/\r\n?/g, '\n').trim()
  if (!text && type === 'pdf') {
    throw new Error('No extractable text found. This PDF may be scanned. Use a searchable PDF or paste the transcript.')
  }
  if (!text) throw new Error('This file contains no text. Choose another file.')
  return text
}
