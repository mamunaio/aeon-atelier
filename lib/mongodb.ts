import { MongoClient, type Db } from 'mongodb'

const uri = process.env.MONGODB_URI
const dbName = process.env.MONGODB_DB || 'taiomei'

declare global {
  // eslint-disable-next-line no-var
  var _taiomeiMongoPromise: Promise<MongoClient> | undefined
}

export async function getMongoClient(): Promise<MongoClient> {
  if (!uri) {
    throw new Error('MONGODB_URI is not configured in environment variables.')
  }
  if (!global._taiomeiMongoPromise) {
    const client = new MongoClient(uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 8000,
      family: 4,
    })
    global._taiomeiMongoPromise = client.connect().catch((err) => {
      global._taiomeiMongoPromise = undefined
      throw err
    })
  }
  return global._taiomeiMongoPromise
}

export async function getDb(): Promise<Db> {
  const client = await getMongoClient()
  return client.db(dbName)
}
