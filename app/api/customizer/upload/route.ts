import { NextResponse } from 'next/server'
import { storeCustomizerAsset } from '../../../../features/customizer/storage'

const ALLOWED_TYPES = new Set(['image/png', 'image/jpeg', 'image/svg+xml'])
const MAX_BYTES = 10 * 1024 * 1024 // 10MB

export async function POST(req: Request) {
  try {
    const form = await req.formData()
    const file = form.get('file')

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Missing file payload.' }, { status: 400 })
    }
    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json({ error: 'Only PNG, JPG, and SVG files are allowed.' }, { status: 400 })
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: 'File exceeds the 10MB maximum limit.' }, { status: 400 })
    }

    const arrayBuffer = await file.arrayBuffer()
    const stored = await storeCustomizerAsset({
      buffer: Buffer.from(arrayBuffer),
      fileName: file.name || 'custom-design.png',
      contentType: file.type,
    })

    return NextResponse.json({ ok: true, ...stored })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Upload failed.' },
      { status: 500 }
    )
  }
}
