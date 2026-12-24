export interface Field { name: string; label: string; type: 'string' | 'text' | 'int' | 'decimal' | 'date' | 'datetime' | 'enum' | 'ref' | 'json' | 'bool' | 'secret'; required?: boolean; ref?: string; options?: string[]; defaultSelf?: boolean }
export interface Resource { key: string; title: string; singular: string; workflow: boolean; fields: Field[]; filters: string[]; hasDate: boolean; children: { resource: string; fk: string }[]; can: { create: boolean; update: boolean; submit: boolean } }
export interface Membership { location: { id: string; name: string; timezone: string; currencyCode: string; dateFormat: string; defaultLanguage: string }; role: { key: string; name: string }; permissions: string[]; geoLabels: Record<string, string> }
export interface Me { user: { id: string; name: string; email: string; isPlatformAdmin: boolean; mustChangePassword: boolean }; memberships: Membership[] }
export type Row = Record<string, any>
export interface Page<T = Row> { data: T[]; meta: { page: number; pageSize: number; total: number } }
