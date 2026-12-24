import { type Resource, str, secret, ref, req } from '../common/types.js'
import * as sc from '../common/scopes.js'

export const resources: Resource[] = [{
  key: 'bank-accounts', model: 'bankAccount', title: 'Bank Accounts', singular: 'Bank account', perm: 'bank_accounts', workflow: true,
  include: { farmer: true }, label: (r) => `${r.accountHolder} ••••${r.accountNumberLast4}`, scope: sc.byFarmer,
  filters: sc.farmerFilters((w) => ({ farmer: w })),
  fields: [ref('farmerId', 'Farmer', 'farmers'), str('accountHolder', 'Account holder', { required: true, search: true }),
    secret('accountNumber', 'Account number', req), str('ifsc', 'IFSC / bank identifier', req)],
}]
