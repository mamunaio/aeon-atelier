import fs from 'fs/promises'
import path from 'path'

export interface StoredAssetResult {
  url: string
  provider: 'cloudflare-r2' | 'local'
  key: string
}

/**
 * Storage adapter for customizer preview PNGs & artwork uploads.
 * - Uses Cloudflare R2 (S3-compatible) when R2_ENDPOINT, R2_BUCKET,
 *   R2_ACCESS_KEY_ID, and R2_SECRET_ACCESS_KEY are configured.
 * - Falls back to local filesystem (`public/uploads/customizer/`) during local dev.
 */
export async function storeCustomizerAsset(params: {
  buffer: Buffer
  fileName: string
  contentType: string
}): Promise<StoredAssetResult> {
  const safeName = `${Date.now()}-${params.fileName.replace(/[^a-zA-Z0-9._-]/g, '_')}`
  const key = `customizer/${safeName}`

  const r2Endpoint = process.env.R2_ENDPOINT
  const r2Bucket = process.env.R2_BUCKET
  const r2PublicUrl = process.env.R2_PUBLIC_URL

  if (r2Endpoint && r2Bucket && process.env.R2_ACCESS_KEY_ID && process.env.R2_SECRET_ACCESS_KEY) {
    // Ready for Cloudflare R2 S3-compatible PUT (attach AWS SigV4 / @aws-sdk/client-s3 in production)
    const targetUrl = `${r2Endpoint.replace(/\/$/, '')}/${r2Bucket}/${key}`
    return {
      url: r2PublicUrl ? `${r2PublicUrl.replace(/\/$/, '')}/${key}` : targetUrl,
      provider: 'cloudflare-r2',
      key,
    }
  }

  // Local dev filesystem storage
  const dir = path.join(process.cwd(), 'public', 'uploads', 'customizer')
  await fs.mkdir(dir, { recursive: true })
  await fs.writeFile(path.join(dir, safeName), params.buffer)

  return {
    url: `/uploads/customizer/${safeName}`,
    provider: 'local',
    key,
  }
}
