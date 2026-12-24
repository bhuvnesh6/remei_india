import type { ErrorRequestHandler } from 'express'
import { ZodError } from 'zod'
import { AppError } from '../utils/errors.js'

export function describeError(e: any): { status: number; code: string; message: string; details?: unknown } {
  if (e instanceof AppError) return { status: e.status, code: e.code, message: e.message, details: e.details }
  if (e instanceof ZodError) return { status: 400, code: 'VALIDATION', message: e.issues.map((i) => `${i.path.join('.') || 'input'}: ${i.message}`).join('; '), details: e.issues }
  if (e?.code === 'P2002') return { status: 409, code: 'DUPLICATE', message: 'A record with the same code or combination already exists' }
  if (e?.code === 'P2003') return { status: 409, code: 'IN_USE', message: 'This record is linked to other records' }
  if (e?.code === 'P2025') return { status: 404, code: 'NOT_FOUND', message: 'Record not found' }
  const text = String(e?.message ?? '')
  if (/cross-location reference|violates check constraint|append-only/.test(text)) return { status: 400, code: 'CONSTRAINT', message: 'The database rejected this change' }
  if (e?.name === 'MulterError') return { status: 400, code: 'UPLOAD', message: e.message }
  if (e?.status >= 400 && e?.status < 500) return { status: e.status, code: 'BAD_REQUEST', message: 'Invalid request' }
  return { status: 500, code: 'INTERNAL', message: 'Something went wrong' }
}

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  const { status, ...body } = describeError(err)
  if (status >= 500) req.log?.error({ err }, 'request failed')
  res.status(status).json({ error: body })
}
