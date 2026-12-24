import { Router } from 'express'
import multer from 'multer'
import { z } from 'zod'
import { db } from '../../services/db.js'
import { audit } from '../../services/audit.js'
import { badRequest, notFound } from '../../utils/errors.js'
import { env } from '../../config/env.js'
import { need, type Ctx } from '../auth/context.js'
import { byKey } from '../common/registry.js'
import { findVisible } from '../common/service.js'
import { farmScope, farmerScope } from '../common/scopes.js'
import { storage } from '../../services/storage.js'

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: env.MAX_UPLOAD_MB * 1024 * 1024, files: 1 } })
function sniff(b: Buffer) {
  if (b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'image/jpeg'
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png'
  if (b.subarray(0, 5).toString() === '%PDF-') return 'application/pdf'
  return null
}
const owner = z.object({ farmerId: z.string().uuid().optional(), farmId: z.string().uuid().optional() })
  .refine((v) => !!v.farmerId !== !!v.farmId, 'Provide exactly one of farmerId or farmId')

async function checkOwner(ctx: Ctx, o: { farmerId?: string; farmId?: string }, action: 'read' | 'update') {
  const r = byKey.get(o.farmerId ? 'farmers' : 'farms')!
  need(ctx, `${r.perm}.${action}`)
  await findVisible(db, r, ctx, (o.farmerId ?? o.farmId)!)
}

export const attachments = Router()
attachments.get('/attachments', async (req, res) => {
  const o = owner.parse(req.query)
  await checkOwner(req.ctx!, o, 'read')
  res.json({ data: await db.attachment.findMany({ where: { locationId: req.ctx!.locationId, ...o }, orderBy: { createdAt: 'desc' } }) })
})
attachments.post('/attachments', upload.single('file'), async (req, res) => {
  const ctx = req.ctx!
  const o = owner.parse(req.body)
  await checkOwner(ctx, o, 'update')
  if (!req.file) throw badRequest('Choose a file')
  const fileType = sniff(req.file.buffer)
  if (!fileType) throw badRequest('Only JPEG, PNG or PDF files are accepted')
  const fileKey = await storage.save(ctx.locationId, req.file.buffer)
  const row = await db.$transaction(async (tx) => {
    const a = await tx.attachment.create({ data: { ...o, locationId: ctx.locationId, fileKey, fileName: req.file!.originalname.slice(0, 180), fileType, sizeBytes: req.file!.size, uploadStatus: 'STORED', uploadedById: ctx.userId } })
    await audit(tx, { locationId: ctx.locationId, userId: ctx.userId, entity: 'attachments', recordId: a.id, action: 'CREATE', newValue: { fileName: a.fileName, ...o } })
    return a
  })
  res.status(201).json({ data: row })
})
// Downloads are location and scope checked like every other request.
attachments.get('/attachments/:id/download', async (req, res) => {
  const ctx = req.ctx!
  const a = await db.attachment.findFirst({ where: { id: z.string().uuid().parse(req.params.id), locationId: ctx.locationId,
    ...(ctx.scope.all ? {} : { OR: [{ farmer: farmerScope(ctx.scope) }, { farm: farmScope(ctx.scope) }] }) } })
  if (!a) throw notFound()
  need(ctx, a.farmerId ? 'farmers.read' : 'farms.read')
  res.type(a.fileType).attachment(a.fileName).send(await storage.read(a.fileKey))
})
