# Database design

Source: `remei_database_design_v3.html` (objects `D` and `R`). Schema: `backend/prisma/schema.prisma`.

## Reference tables to Prisma models
| Reference table | Prisma model | Database table | References | location_id |
|---|---|---|---|---|
| `roles` | `Role` | `roles` | - | no |
| `users` | `User` | `users` | - | no |
| `states` | `State` | `states` | - | yes |
| `districts` | `District` | `districts` | states | yes |
| `blocks` | `Block` | `blocks` | districts | yes |
| `villages` | `Village` | `villages` | blocks | yes |
| `zones` | `Zone` | `zones` | - | yes |
| `grower_groups` | `GrowerGroup` | `grower_groups` | zones | yes |
| `user_geo_assignments` | `UserGeoAssignment` | `user_geo_assignments` | users, zones, grower_groups, villages | yes |
| `farmer_assignments` | `FarmerAssignment` | `farmer_assignments` | users, farmers | yes |
| `farmers` | `Farmer` | `farmers` | villages, grower_groups | yes |
| `households` | `Household` | `households` | farmers | yes |
| `bank_accounts` | `BankAccount` | `bank_accounts` | farmers | yes |
| `farms` | `Farm` | `farms` | villages | yes |
| `farm_ownership` | `FarmOwnership` | `farm_ownership` | farms, farmers | yes |
| `plots` | `Plot` | `plots` | farms | yes |
| `crops` | `Crop` | `crops` | - | yes |
| `seed_varieties` | `SeedVariety` | `seed_varieties` | crops | yes |
| `crop_seasons` | `CropSeason` | `crop_seasons` | - | yes |
| `plot_seasons` | `PlotSeason` | `plot_seasons` | plots, crops, crop_seasons | yes |
| `plot_season_seeds` | `PlotSeasonSeed` | `plot_season_seeds` | plot_seasons, seed_varieties | yes |
| `irrigation_records` | `IrrigationRecord` | `irrigation_records` | plot_seasons | yes |
| `agricultural_inputs` | `AgriculturalInput` | `agricultural_inputs` | - | yes |
| `input_applications` | `InputApplication` | `input_applications` | plot_seasons, agricultural_inputs | yes |
| `crop_estimates` | `CropEstimate` | `crop_estimates` | plot_seasons | yes |
| `production_records` | `ProductionRecord` | `production_records` | plot_seasons | yes |
| `field_visits` | `FieldVisit` | `field_visits` | farmers, users | yes |
| `training_sessions` | `TrainingSession` | `training_sessions` | users, villages | yes |
| `training_attendance` | `TrainingAttendance` | `training_attendance` | training_sessions, farmers | yes |
| `certification_records` | `CertificationRecord` | `certification_records` | farmers | yes |
| `environmental_records` | `EnvironmentalRecord` | `environmental_records` | farms, plots | yes |
| `social_records` | `SocialRecord` | `social_records` | farmers, households | yes |
| `economic_records` | `EconomicRecord` | `economic_records` | farmers, farms | yes |
| `compliance_records` | `ComplianceRecord` | `compliance_records` | farmers, farms | yes |
| `attachments` | `Attachment` | `attachments` | farmers, farms | yes |
| `submission_reviews` | `SubmissionReview` | `submission_reviews` | - | yes |
| `audit_logs` | `AuditLog` | `audit_logs` | - | yes |
| `sync_records` | `SyncRecord` | `sync_records` | users | yes |

## Added for the platform (not in the reference)
| Reference table | Prisma model | Database table | References | location_id |
|---|---|---|---|---|
|  | `Location` | `locations` | - | no |
|  | `LocationSetting` | `location_settings` | - | yes |
|  | `Permission` | `permissions` | - | no |
|  | `RolePermission` | `role_permissions` | roles, permissions | no |
|  | `UserLocationMembership` | `user_location_memberships` | users, roles | yes |
|  | `AuthSession` | `authentication_sessions` | users | no |
|  | `RecordStatusHistory` | `record_status_history` | - | yes |

## Excluded (outside signed scope)
`procurement_rates`, `procurement_lots`, `settlements`, `payments`: no tables, APIs or screens.

## Changes from the reference
| Reference | Implemented as | Why |
|---|---|---|
| `users.role_id` | `user_location_memberships.role_id` | A user can hold a different role in each location |
| `gps` (point) | `latitude`, `longitude` decimals | Prisma has no point type |
| `id_number` | `id_number_encrypted` + `id_number_last4` | Sensitive identity data |
| `bank_accounts.approved_by/at` | `approved_by_id`, `approved_at` | Same meaning |
| `certification_records.status` | `certification_status` | `status` is the review workflow status |
| `farmers.status` | `status` (workflow) and `is_active` | Two different meanings |
| `locked_at` | set on verification and season close; never set for master data | Control points |

## Location isolation
1. Every API request names a location, checked against the caller's active membership.
2. Every query filters by that location.
3. Database triggers (`enforce_same_location`) reject any reference to a row of another location and any change of `location_id`.
4. `audit_logs` and `record_status_history` are append-only by trigger. `audit_logs.location_id` is null only for account and platform events.

## Business decisions to confirm with Remei
These are not settled by the reference; the current behaviour is listed.
1. **Who approves records the MIS Manager edited?** Anyone who created, edited or submitted a record cannot review it. Admins can verify, and the approver must differ from the verifier.
2. **Submission deadline:** none by default; configurable in Settings. Late items are only marked, not blocked.
3. **Five roles versus three in the agreement:** all five layers are implemented.
4. **CEO versus Operations Manager:** identical permissions until the split is agreed (editable by a platform admin).
5. **Which records need both verify and approve?** All operational records.
6. A crop season must be approved by an Admin before plot seasons can use it.
7. Added sanity rules: ownership shares of a farm cannot exceed 100%; organic area cannot exceed plot area.
