import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { env } from '../config/env.js'

/** Local-disk storage. Replace this object to move files to S3-compatible storage. */
export const storage = {
  async save(locationId: string, data: Buffer) {
    const key = `${locationId}/${randomUUID()}`
    const file = path.join(env.UPLOAD_STORAGE_PATH, key)
    await mkdir(path.dirname(file), { recursive: true })
    await writeFile(file, data, { flag: 'wx' })
    return key
  },
  read: (key: string) => readFile(path.join(env.UPLOAD_STORAGE_PATH, key)),
}
