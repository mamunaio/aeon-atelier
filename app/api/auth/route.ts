import { NextResponse, type NextRequest } from 'next/server'
import { getDb } from '../../../lib/mongodb'
import type { User } from '../../../types'

const COLLECTION = 'users'

export async function POST(req: NextRequest) {
  try {
    const user = (await req.json()) as User
    if (!user?.id || !user?.name) {
      return NextResponse.json({ ok: false, error: 'Invalid user payload' }, { status: 400 })
    }
    const db = await getDb()
    await db.collection<User>(COLLECTION).updateOne(
      { id: user.id },
      { $set: user },
      { upsert: true }
    )
    return NextResponse.json({ ok: true, user })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to sync user'
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}
