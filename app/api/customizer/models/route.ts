import { NextRequest, NextResponse } from 'next/server'
import { access } from 'node:fs/promises'
import path from 'node:path'

const SAFE_PART = /^[a-z0-9_-]{2,32}$/i

export async function GET(req: NextRequest) {
  const kind = req.nextUrl.searchParams.get('kind')
  const bodyForm = req.nextUrl.searchParams.get('bodyForm')
  if (!kind || !SAFE_PART.test(kind)) {
    return NextResponse.json({ exists: false })
  }

  const candidates: string[] = []
  if (bodyForm && SAFE_PART.test(bodyForm)) {
    candidates.push(`${kind}-${bodyForm}.glb`)
  }
  candidates.push(`${kind}.glb`)

  for (const fileName of candidates) {
    const filePath = path.join(process.cwd(), 'public', 'models', fileName)
    try {
      await access(filePath)
      return NextResponse.json({ exists: true, url: `/models/${fileName}` })
    } catch {
      /* try next candidate */
    }
  }

  return NextResponse.json({ exists: false })
}
