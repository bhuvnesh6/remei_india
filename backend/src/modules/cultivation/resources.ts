import { type Resource, str, text, dec, date, ref, choice, req } from '../common/types.js'
import * as sc from '../common/scopes.js'

import type { Tx } from '../../services/db.js'
import { badRequest } from '../../utils/errors.js'
const seasonOfPlotSeason = async (tx: Tx, d: any) => (await tx.plotSeason.findUnique({ where: { id: d.plotSeasonId } }))?.cropSeasonId
const child = (key: string, model: string, title: string, singular: string, fields: Resource['fields'], extra: Partial<Resource> = {}): Resource => ({
  key, model, title, singular, perm: 'cultivation', workflow: true, scope: sc.byPlotSeason, seasonOf: seasonOfPlotSeason,
  include: { plotSeason: { include: { plot: true, crop: true, cropSeason: true } } },
  label: (r) => `${singular}: ${r.plotSeason?.plot?.plotCode ?? ''} ${r.plotSeason?.crop?.name ?? ''}`,
  filters: sc.plotSeasonFilters((w) => ({ plotSeason: w })),
  fields: [ref('plotSeasonId', 'Plot season', 'plot-seasons'), ...fields], ...extra,
})
export const resources: Resource[] = [
  { key: 'plot-seasons', model: 'plotSeason', title: 'Plot Seasons', singular: 'Plot season', perm: 'cultivation', workflow: true, scope: sc.byPlot,
    include: { plot: true, crop: true, cropSeason: true }, label: (r) => `${r.plot?.plotCode} · ${r.crop?.name} · ${r.cropSeason?.name} ${r.cropSeason?.year}`,
    filters: sc.plotSeasonFilters((w) => w), seasonOf: async (_tx, d) => d.cropSeasonId,
    fields: [ref('plotId', 'Plot', 'plots'), ref('cropId', 'Crop', 'crops'), ref('cropSeasonId', 'Crop season', 'crop-seasons'),
      choice('farmingMethod', 'Farming method', ['ORGANIC', 'IN_CONVERSION', 'CONVENTIONAL'], req), choice('cropStage', 'Crop stage', ['PLANNED', 'SOWN', 'VEGETATIVE', 'FLOWERING', 'BOLL_FORMATION', 'HARVESTING', 'HARVESTED']),
      str('previousCrop', 'Previous crop', { search: true }), text('soilNotes', 'Soil notes'), text('pestNotes', 'Pest notes')],
    validate: async (tx, _ctx, d) => {
      const s = await tx.cropSeason.findUnique({ where: { id: d.cropSeasonId } })
      if (!s?.approvedAt) throw badRequest('This crop season has not been approved yet')
    },
    children: ['plot-season-seeds', 'irrigation-records', 'input-applications', 'crop-estimates', 'production-records'].map((resource) => ({ resource, fk: 'plotSeasonId' })) },
  child('plot-season-seeds', 'plotSeasonSeed', 'Seed Usage', 'Seed usage', [ref('seedVarietyId', 'Seed variety', 'seed-varieties'), dec('quantity', 'Quantity (kg)', { required: true, min: 0 })]),
  child('irrigation-records', 'irrigationRecord', 'Irrigation', 'Irrigation', [str('source', 'Source', { required: true, search: true }), str('method', 'Method', req), dec('waterUsed', 'Water used (m³)', { min: 0 })]),
  child('input-applications', 'inputApplication', 'Input Applications', 'Input application', [ref('agriculturalInputId', 'Input', 'agricultural-inputs'), dec('quantity', 'Quantity', { required: true, min: 0 }), date('appliedOn', 'Applied on', req)], { dateField: 'appliedOn' }),
  child('crop-estimates', 'cropEstimate', 'Crop Estimates', 'Estimate', [dec('expectedQuantity', 'Expected quantity (kg)', { required: true, min: 0 }), date('estimatedOn', 'Estimated on', req)], { dateField: 'estimatedOn' }),
  child('production-records', 'productionRecord', 'Production', 'Production', [dec('quantity', 'Quantity', { required: true, min: 0 }), choice('unit', 'Unit', ['KG', 'QUINTAL', 'TONNE'], req), date('harvestDate', 'Harvest date', req)], { dateField: 'harvestDate' }),
]
