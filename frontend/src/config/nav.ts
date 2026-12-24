import { Award, BarChart3, ClipboardCheck, ClipboardList, FileClock, GraduationCap, Home, LayoutDashboard, Map, MapPin, RefreshCw, Settings, ShieldCheck, Sprout, Tractor, UserCog, Users, Wheat, Globe, UsersRound, type LucideIcon } from 'lucide-react'

export interface NavItem { title: string; href: string; icon: LucideIcon; resources?: string[]; perm?: string; platform?: boolean }
export const NAV: NavItem[] = [
  { title: 'Dashboard', href: '/', icon: LayoutDashboard, perm: 'dashboard.read' },
  { title: 'Locations', href: '/locations', icon: Globe, platform: true },
  { title: 'Users', href: '/users', icon: UserCog, perm: 'users.read' },
  { title: 'Roles & Permissions', href: '/roles', icon: ShieldCheck, perm: 'users.read' },
  { title: 'Geography', href: '/r/states', icon: Map, resources: ['states', 'districts', 'blocks', 'villages'] },
  { title: 'Grower Groups', href: '/r/grower-groups', icon: UsersRound, resources: ['grower-groups', 'zones'] },
  { title: 'Farmers', href: '/r/farmers', icon: Users, resources: ['farmers', 'bank-accounts'] },
  { title: 'Households', href: '/r/households', icon: Home, resources: ['households'] },
  { title: 'Farms & Plots', href: '/r/farms', icon: MapPin, resources: ['farms', 'plots', 'farm-ownership'] },
  { title: 'Crops & Seasons', href: '/r/crop-seasons', icon: Wheat, resources: ['crop-seasons', 'crops', 'seed-varieties', 'agricultural-inputs'] },
  { title: 'Cultivation', href: '/r/plot-seasons', icon: Sprout, resources: ['plot-seasons', 'plot-season-seeds', 'irrigation-records', 'input-applications', 'crop-estimates', 'production-records'] },
  { title: 'Field Visits', href: '/r/field-visits', icon: Tractor, resources: ['field-visits'] },
  { title: 'Training', href: '/r/training-sessions', icon: GraduationCap, resources: ['training-sessions', 'training-attendance'] },
  { title: 'Certification', href: '/r/certification-records', icon: Award, resources: ['certification-records'] },
  { title: 'Compliance', href: '/r/compliance-records', icon: ClipboardList, resources: ['compliance-records', 'environmental-records', 'social-records', 'economic-records'] },
  { title: 'Reviews & Approvals', href: '/reviews', icon: ClipboardCheck, perm: 'reviews.read' },
  { title: 'Reports', href: '/reports', icon: BarChart3, perm: 'reports.read' },
  { title: 'Audit Logs', href: '/audit-logs', icon: FileClock, perm: 'audit_logs.read' },
  { title: 'Synchronization', href: '/sync', icon: RefreshCw, perm: 'sync.use' },
  { title: 'Settings', href: '/settings', icon: Settings },
]
