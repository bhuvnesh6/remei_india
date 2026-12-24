import type { Ctx, Scope } from '../auth/context.js'
import type { Tx } from '../../services/db.js'

export type FieldType = 'string' | 'text' | 'int' | 'decimal' | 'date' | 'datetime' | 'enum' | 'ref' | 'json' | 'bool' | 'secret'
export interface Field { name: string; type: FieldType; label: string; required?: boolean; ref?: string; options?: string[]; defaultSelf?: boolean; search?: boolean; min?: number; max?: number }
export interface Resource {
  key: string; model: string; title: string; singular: string
  perm: string; workflow?: boolean; fields: Field[]
  dateField?: string
  include?: object
  label: (row: any) => string
  /** Row filter for users restricted to assigned geography or farmers. */
  scope?: (s: Extract<Scope, { all: false }>) => object
  filters?: Record<string, (id: string) => object>
  children?: { resource: string; fk: string }[]
  seasonOf?: (tx: Tx, data: any) => Promise<string | null | undefined>
  validate?: (tx: Tx, ctx: Ctx, data: any, id?: string) => Promise<void>
}

const f = (type: FieldType) => (name: string, label: string, extra: Partial<Field> = {}): Field => ({ name, label, type, ...extra })
export const str = f('string'), text = f('text'), int = f('int'), dec = f('decimal'), date = f('date'), datetime = f('datetime'), json = f('json'), secret = f('secret'), bool = f('bool')
export const ref = (name: string, label: string, target: string, extra: Partial<Field> = {}) => f('ref')(name, label, { ref: target, required: true, ...extra })
export const choice = (name: string, label: string, options: string[], extra: Partial<Field> = {}) => f('enum')(name, label, { options, ...extra })
export const req = { required: true }
export const activeStatus = choice('status', 'Status', ['ACTIVE', 'INACTIVE'])
