import type { Scope } from '../auth/context.js'
type S = Extract<Scope, { all: false }>

export const farmerScope = (s: S) => ({ OR: [{ villageId: { in: s.villageIds } }, { growerGroupId: { in: s.groupIds } }, { farmerAssignments: { some: { userId: s.userId } } }] })
export const farmScope = (s: S) => ({ OR: [{ villageId: { in: s.villageIds } }, { farmOwnerships: { some: { farmer: farmerScope(s) } } }, { createdById: s.userId, farmOwnerships: { none: {} } }] })
export const byFarmer = (s: S) => ({ farmer: farmerScope(s) })
export const byFarm = (s: S) => ({ farm: farmScope(s) })
export const byPlot = (s: S) => ({ plot: byFarm(s) })
export const byPlotSeason = (s: S) => ({ plotSeason: byPlot(s) })
export const farmerOrFarm = (s: S) => ({ OR: [byFarmer(s), byFarm(s)] })

/** Cross-module list filters (farmer, village, zone, season, crop). */
export const farmerFilters = (wrap: (w: object) => object) => ({
  farmerId: (id: string) => wrap({ id }),
  villageId: (id: string) => wrap({ villageId: id }),
  zoneId: (id: string) => wrap({ growerGroup: { zoneId: id } }),
})
export const plotSeasonFilters = (wrap: (w: object) => object) => ({
  seasonId: (id: string) => wrap({ cropSeasonId: id }),
  cropId: (id: string) => wrap({ cropId: id }),
  farmerId: (id: string) => wrap({ plot: { farm: { farmOwnerships: { some: { farmerId: id } } } } }),
  villageId: (id: string) => wrap({ plot: { farm: { villageId: id } } }),
  zoneId: (id: string) => wrap({ plot: { farm: { farmOwnerships: { some: { farmer: { growerGroup: { zoneId: id } } } } } } }),
})
