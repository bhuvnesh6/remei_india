# API

Base path `/api/v1`. The live OpenAPI document is at `/api/v1/openapi.json` (sign in first).

- Session cookie from `POST /auth/login`.
- Location-scoped calls send `X-Location-Id`. Every POST, PATCH, PUT and DELETE sends `X-Requested-With`.
- Lists: `page`, `pageSize` (max 100), `q`, `sort=field:asc`, `status`, `from`, `to`, plus reference filters such as `villageId`, `zoneId`, `seasonId`, `farmerId`.
- Success: `{ "data": ..., "meta": ... }`. Error: `{ "error": { "code", "message" } }`.
- Updates to reviewable records accept `version` (conflict detection) and `reason`.

| Method | Path | Purpose |
|---|---|---|
| GET | `/states` | List States |
| POST | `/states` | Create State |
| GET | `/states/{id}` | Get State |
| PATCH | `/states/{id}` | Update State |
| GET | `/districts` | List Districts |
| POST | `/districts` | Create District |
| GET | `/districts/{id}` | Get District |
| PATCH | `/districts/{id}` | Update District |
| GET | `/blocks` | List Blocks |
| POST | `/blocks` | Create Block |
| GET | `/blocks/{id}` | Get Block |
| PATCH | `/blocks/{id}` | Update Block |
| GET | `/villages` | List Villages |
| POST | `/villages` | Create Village |
| GET | `/villages/{id}` | Get Village |
| PATCH | `/villages/{id}` | Update Village |
| GET | `/zones` | List Zones |
| POST | `/zones` | Create Zone |
| GET | `/zones/{id}` | Get Zone |
| PATCH | `/zones/{id}` | Update Zone |
| GET | `/grower-groups` | List Grower Groups |
| POST | `/grower-groups` | Create Grower group |
| GET | `/grower-groups/{id}` | Get Grower group |
| PATCH | `/grower-groups/{id}` | Update Grower group |
| GET | `/farmers` | List Farmers |
| POST | `/farmers` | Create Farmer |
| GET | `/farmers/{id}` | Get Farmer |
| PATCH | `/farmers/{id}` | Update Farmer |
| DELETE | `/farmers/{id}` | Delete own draft |
| POST | `/farmers/{id}/submit` | submit Farmer |
| POST | `/farmers/{id}/unlock` | unlock Farmer |
| POST | `/farmers/{id}/flag` | flag Farmer |
| GET | `/households` | List Households |
| POST | `/households` | Create Household |
| GET | `/households/{id}` | Get Household |
| PATCH | `/households/{id}` | Update Household |
| DELETE | `/households/{id}` | Delete own draft |
| POST | `/households/{id}/submit` | submit Household |
| POST | `/households/{id}/unlock` | unlock Household |
| POST | `/households/{id}/flag` | flag Household |
| GET | `/bank-accounts` | List Bank Accounts |
| POST | `/bank-accounts` | Create Bank account |
| GET | `/bank-accounts/{id}` | Get Bank account |
| PATCH | `/bank-accounts/{id}` | Update Bank account |
| DELETE | `/bank-accounts/{id}` | Delete own draft |
| POST | `/bank-accounts/{id}/submit` | submit Bank account |
| POST | `/bank-accounts/{id}/unlock` | unlock Bank account |
| POST | `/bank-accounts/{id}/flag` | flag Bank account |
| GET | `/farms` | List Farms |
| POST | `/farms` | Create Farm |
| GET | `/farms/{id}` | Get Farm |
| PATCH | `/farms/{id}` | Update Farm |
| DELETE | `/farms/{id}` | Delete own draft |
| POST | `/farms/{id}/submit` | submit Farm |
| POST | `/farms/{id}/unlock` | unlock Farm |
| POST | `/farms/{id}/flag` | flag Farm |
| GET | `/farm-ownership` | List Farm Ownership |
| POST | `/farm-ownership` | Create Ownership |
| GET | `/farm-ownership/{id}` | Get Ownership |
| PATCH | `/farm-ownership/{id}` | Update Ownership |
| DELETE | `/farm-ownership/{id}` | Delete own draft |
| POST | `/farm-ownership/{id}/submit` | submit Ownership |
| POST | `/farm-ownership/{id}/unlock` | unlock Ownership |
| POST | `/farm-ownership/{id}/flag` | flag Ownership |
| GET | `/plots` | List Plots |
| POST | `/plots` | Create Plot |
| GET | `/plots/{id}` | Get Plot |
| PATCH | `/plots/{id}` | Update Plot |
| DELETE | `/plots/{id}` | Delete own draft |
| POST | `/plots/{id}/submit` | submit Plot |
| POST | `/plots/{id}/unlock` | unlock Plot |
| POST | `/plots/{id}/flag` | flag Plot |
| GET | `/crops` | List Crops |
| POST | `/crops` | Create Crop |
| GET | `/crops/{id}` | Get Crop |
| PATCH | `/crops/{id}` | Update Crop |
| GET | `/seed-varieties` | List Seed Varieties |
| POST | `/seed-varieties` | Create Seed variety |
| GET | `/seed-varieties/{id}` | Get Seed variety |
| PATCH | `/seed-varieties/{id}` | Update Seed variety |
| GET | `/crop-seasons` | List Crop Seasons |
| POST | `/crop-seasons` | Create Crop season |
| GET | `/crop-seasons/{id}` | Get Crop season |
| PATCH | `/crop-seasons/{id}` | Update Crop season |
| GET | `/agricultural-inputs` | List Agricultural Inputs |
| POST | `/agricultural-inputs` | Create Input |
| GET | `/agricultural-inputs/{id}` | Get Input |
| PATCH | `/agricultural-inputs/{id}` | Update Input |
| GET | `/plot-seasons` | List Plot Seasons |
| POST | `/plot-seasons` | Create Plot season |
| GET | `/plot-seasons/{id}` | Get Plot season |
| PATCH | `/plot-seasons/{id}` | Update Plot season |
| DELETE | `/plot-seasons/{id}` | Delete own draft |
| POST | `/plot-seasons/{id}/submit` | submit Plot season |
| POST | `/plot-seasons/{id}/unlock` | unlock Plot season |
| POST | `/plot-seasons/{id}/flag` | flag Plot season |
| GET | `/plot-season-seeds` | List Seed Usage |
| POST | `/plot-season-seeds` | Create Seed usage |
| GET | `/plot-season-seeds/{id}` | Get Seed usage |
| PATCH | `/plot-season-seeds/{id}` | Update Seed usage |
| DELETE | `/plot-season-seeds/{id}` | Delete own draft |
| POST | `/plot-season-seeds/{id}/submit` | submit Seed usage |
| POST | `/plot-season-seeds/{id}/unlock` | unlock Seed usage |
| POST | `/plot-season-seeds/{id}/flag` | flag Seed usage |
| GET | `/irrigation-records` | List Irrigation |
| POST | `/irrigation-records` | Create Irrigation |
| GET | `/irrigation-records/{id}` | Get Irrigation |
| PATCH | `/irrigation-records/{id}` | Update Irrigation |
| DELETE | `/irrigation-records/{id}` | Delete own draft |
| POST | `/irrigation-records/{id}/submit` | submit Irrigation |
| POST | `/irrigation-records/{id}/unlock` | unlock Irrigation |
| POST | `/irrigation-records/{id}/flag` | flag Irrigation |
| GET | `/input-applications` | List Input Applications |
| POST | `/input-applications` | Create Input application |
| GET | `/input-applications/{id}` | Get Input application |
| PATCH | `/input-applications/{id}` | Update Input application |
| DELETE | `/input-applications/{id}` | Delete own draft |
| POST | `/input-applications/{id}/submit` | submit Input application |
| POST | `/input-applications/{id}/unlock` | unlock Input application |
| POST | `/input-applications/{id}/flag` | flag Input application |
| GET | `/crop-estimates` | List Crop Estimates |
| POST | `/crop-estimates` | Create Estimate |
| GET | `/crop-estimates/{id}` | Get Estimate |
| PATCH | `/crop-estimates/{id}` | Update Estimate |
| DELETE | `/crop-estimates/{id}` | Delete own draft |
| POST | `/crop-estimates/{id}/submit` | submit Estimate |
| POST | `/crop-estimates/{id}/unlock` | unlock Estimate |
| POST | `/crop-estimates/{id}/flag` | flag Estimate |
| GET | `/production-records` | List Production |
| POST | `/production-records` | Create Production |
| GET | `/production-records/{id}` | Get Production |
| PATCH | `/production-records/{id}` | Update Production |
| DELETE | `/production-records/{id}` | Delete own draft |
| POST | `/production-records/{id}/submit` | submit Production |
| POST | `/production-records/{id}/unlock` | unlock Production |
| POST | `/production-records/{id}/flag` | flag Production |
| GET | `/field-visits` | List Field Visits |
| POST | `/field-visits` | Create Field visit |
| GET | `/field-visits/{id}` | Get Field visit |
| PATCH | `/field-visits/{id}` | Update Field visit |
| DELETE | `/field-visits/{id}` | Delete own draft |
| POST | `/field-visits/{id}/submit` | submit Field visit |
| POST | `/field-visits/{id}/unlock` | unlock Field visit |
| POST | `/field-visits/{id}/flag` | flag Field visit |
| GET | `/training-sessions` | List Training Sessions |
| POST | `/training-sessions` | Create Training session |
| GET | `/training-sessions/{id}` | Get Training session |
| PATCH | `/training-sessions/{id}` | Update Training session |
| DELETE | `/training-sessions/{id}` | Delete own draft |
| POST | `/training-sessions/{id}/submit` | submit Training session |
| POST | `/training-sessions/{id}/unlock` | unlock Training session |
| POST | `/training-sessions/{id}/flag` | flag Training session |
| GET | `/training-attendance` | List Attendance |
| POST | `/training-attendance` | Create Attendance |
| GET | `/training-attendance/{id}` | Get Attendance |
| PATCH | `/training-attendance/{id}` | Update Attendance |
| DELETE | `/training-attendance/{id}` | Delete own draft |
| POST | `/training-attendance/{id}/submit` | submit Attendance |
| POST | `/training-attendance/{id}/unlock` | unlock Attendance |
| POST | `/training-attendance/{id}/flag` | flag Attendance |
| GET | `/certification-records` | List Certification |
| POST | `/certification-records` | Create Certification |
| GET | `/certification-records/{id}` | Get Certification |
| PATCH | `/certification-records/{id}` | Update Certification |
| DELETE | `/certification-records/{id}` | Delete own draft |
| POST | `/certification-records/{id}/submit` | submit Certification |
| POST | `/certification-records/{id}/unlock` | unlock Certification |
| POST | `/certification-records/{id}/flag` | flag Certification |
| GET | `/environmental-records` | List Environmental Records |
| POST | `/environmental-records` | Create Environmental record |
| GET | `/environmental-records/{id}` | Get Environmental record |
| PATCH | `/environmental-records/{id}` | Update Environmental record |
| DELETE | `/environmental-records/{id}` | Delete own draft |
| POST | `/environmental-records/{id}/submit` | submit Environmental record |
| POST | `/environmental-records/{id}/unlock` | unlock Environmental record |
| POST | `/environmental-records/{id}/flag` | flag Environmental record |
| GET | `/social-records` | List Social Records |
| POST | `/social-records` | Create Social record |
| GET | `/social-records/{id}` | Get Social record |
| PATCH | `/social-records/{id}` | Update Social record |
| DELETE | `/social-records/{id}` | Delete own draft |
| POST | `/social-records/{id}/submit` | submit Social record |
| POST | `/social-records/{id}/unlock` | unlock Social record |
| POST | `/social-records/{id}/flag` | flag Social record |
| GET | `/economic-records` | List Economic Records |
| POST | `/economic-records` | Create Economic Record |
| GET | `/economic-records/{id}` | Get Economic Record |
| PATCH | `/economic-records/{id}` | Update Economic Record |
| DELETE | `/economic-records/{id}` | Delete own draft |
| POST | `/economic-records/{id}/submit` | submit Economic Record |
| POST | `/economic-records/{id}/unlock` | unlock Economic Record |
| POST | `/economic-records/{id}/flag` | flag Economic Record |
| GET | `/compliance-records` | List Compliance Records |
| POST | `/compliance-records` | Create Compliance Record |
| GET | `/compliance-records/{id}` | Get Compliance Record |
| PATCH | `/compliance-records/{id}` | Update Compliance Record |
| DELETE | `/compliance-records/{id}` | Delete own draft |
| POST | `/compliance-records/{id}/submit` | submit Compliance Record |
| POST | `/compliance-records/{id}/unlock` | unlock Compliance Record |
| POST | `/compliance-records/{id}/flag` | flag Compliance Record |
| POST | `/auth/login` | Sign in |
| POST | `/auth/logout` | Sign out |
| GET | `/auth/me` | Current user |
| POST | `/auth/change-password` | Change password |
| GET | `/locations` | List locations |
| POST | `/locations` | Create location |
| PATCH | `/locations/{id}` | Update location |
| POST | `/locations/{id}/members` | Add member |
| GET | `/users` | List users |
| POST | `/users` | Create user |
| GET | `/users/{id}` | User detail |
| PATCH | `/users/{id}` | Update user |
| PUT | `/users/{id}/assignments` | Set assignments |
| POST | `/users/{id}/reset-password` | Reset password |
| GET | `/roles` | List roles |
| PUT | `/roles/{key}/permissions` | Set role permissions |
| GET | `/permissions` | List permissions |
| GET | `/settings` | Location settings |
| PATCH | `/settings` | Update settings |
| GET | `/reviews` | Review queue |
| POST | `/reviews/{id}/claim` | claim |
| POST | `/reviews/{id}/verify` | verify |
| POST | `/reviews/{id}/approve` | approve |
| POST | `/reviews/{id}/request-correction` | request-correction |
| POST | `/reviews/{id}/reject` | reject |
| POST | `/reviews/{id}/resolve` | resolve |
| POST | `/crop-seasons/{id}/approve` | Approve season |
| POST | `/crop-seasons/{id}/close` | Close season |
| POST | `/bank-accounts/{id}/reveal` | Reveal account number |
| POST | `/farmers/{id}/reveal` | Reveal ID number |
| GET | `/attachments` | List files |
| POST | `/attachments` | Upload file |
| GET | `/attachments/{id}/download` | Download file |
| GET | `/dashboard/summary` | Dashboard |
| GET | `/reports` | Report list |
| GET | `/reports/{resource}` | Run or export report |
| GET | `/audit-logs` | Audit logs |
| GET | `/sync` | Sync status |
| POST | `/sync` | Synchronize |
| GET | `/meta` | Form definitions |
| GET | `/lookup/{resource}` | Select options |
| GET | `/health` | Health check |
