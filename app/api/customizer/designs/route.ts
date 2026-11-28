import { NextRequest, NextResponse } from 'next/server'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

const DESIGNS_DIR = path.join(process.cwd(), 'public', 'uploads', 'customizer', 'designs')
const SAFE_ID = /^[a-zA-Z0-9_-]{4,40}$/

export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('id')
  if (!id || !SAFE_ID.test(id)) {
    return NextResponse.json({ error: 'Invalid design id' }, { status: 400 })
  }
  try {
    const raw = await readFile(path.join(DESIGNS_DIR, `${id}.json`), 'utf8')
    return NextResponse.json({ design: JSON.parse(raw) })
  } catch {
    return NextResponse.json({ error: 'Design not found' }, { status: 404 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { design?: unknown }
    if (!body?.design || typeof body.design !== 'object') {
      return NextResponse.json({ error: 'Missing design payload' }, { status: 400 })
    }
    const id = `tm-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
    await mkdir(DESIGNS_DIR, { recursive: true })
    await writeFile(path.join(DESIGNS_DIR, `${id}.json`), JSON.stringify(body.design), 'utf8')
    return NextResponse.json({ id }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Failed to save design' }, { status: 500 })
  }
}
