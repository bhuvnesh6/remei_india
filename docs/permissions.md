# Roles and permissions

Permissions are evaluated together with location membership and, for "Assigned" roles, the user's zones, grower groups, villages and farmers.

| Role | Access | Scope |
|---|---|---|
| Admin - CEO | Full control | Whole location |
| Admin - Operations Manager | Full control | Whole location |
| MIS Manager | Edit | Whole location |
| Production Manager | View only | Whole location |
| Zonal Manager | View only | Assigned area |
| Extension / Training Officer | Data entry | Assigned area |

## Default matrix
| Permission | ADMIN_CEO | ADMIN_OPERATIONS | MIS_MANAGER | PRODUCTION_MANAGER | ZONAL_MANAGER | FIELD_OFFICER |
|---|---|---|---|---|---|---|
| `farmers.read` | yes | yes | yes | yes | yes | yes |
| `farmers.create` | yes | yes | yes |  |  | yes |
| `farmers.update` | yes | yes | yes |  |  | yes |
| `farmers.submit` | yes | yes | yes |  |  | yes |
| `households.read` | yes | yes | yes |  | yes | yes |
| `households.create` | yes | yes | yes |  |  | yes |
| `households.update` | yes | yes | yes |  |  | yes |
| `households.submit` | yes | yes | yes |  |  | yes |
| `bank_accounts.read` | yes | yes | yes |  |  | yes |
| `bank_accounts.create` | yes | yes | yes |  |  | yes |
| `bank_accounts.update` | yes | yes | yes |  |  | yes |
| `bank_accounts.submit` | yes | yes | yes |  |  | yes |
| `farms.read` | yes | yes | yes | yes | yes | yes |
| `farms.create` | yes | yes | yes |  |  | yes |
| `farms.update` | yes | yes | yes |  |  | yes |
| `farms.submit` | yes | yes | yes |  |  | yes |
| `cultivation.read` | yes | yes | yes | yes | yes | yes |
| `cultivation.create` | yes | yes | yes |  |  | yes |
| `cultivation.update` | yes | yes | yes |  |  | yes |
| `cultivation.submit` | yes | yes | yes |  |  | yes |
| `field_visits.read` | yes | yes | yes | yes | yes | yes |
| `field_visits.create` | yes | yes | yes |  |  | yes |
| `field_visits.update` | yes | yes | yes |  |  | yes |
| `field_visits.submit` | yes | yes | yes |  |  | yes |
| `training.read` | yes | yes | yes | yes | yes | yes |
| `training.create` | yes | yes | yes |  |  | yes |
| `training.update` | yes | yes | yes |  |  | yes |
| `training.submit` | yes | yes | yes |  |  | yes |
| `certification.read` | yes | yes | yes | yes | yes | yes |
| `certification.create` | yes | yes | yes |  |  |  |
| `certification.update` | yes | yes | yes |  |  |  |
| `certification.submit` | yes | yes | yes |  |  |  |
| `compliance.read` | yes | yes | yes | yes | yes | yes |
| `compliance.create` | yes | yes | yes |  |  |  |
| `compliance.update` | yes | yes | yes |  |  |  |
| `compliance.submit` | yes | yes | yes |  |  |  |
| `geography.read` | yes | yes | yes | yes | yes | yes |
| `geography.create` | yes | yes | yes |  |  |  |
| `geography.update` | yes | yes | yes |  |  |  |
| `grower_groups.read` | yes | yes | yes | yes | yes | yes |
| `grower_groups.create` | yes | yes | yes |  |  |  |
| `grower_groups.update` | yes | yes | yes |  |  |  |
| `crops.read` | yes | yes | yes | yes | yes | yes |
| `crops.create` | yes | yes | yes |  |  |  |
| `crops.update` | yes | yes | yes |  |  |  |
| `seasons.approve` | yes | yes |  |  |  |  |
| `bank_accounts.approve` | yes | yes |  |  |  |  |
| `bank_accounts.reveal` | yes | yes |  |  |  |  |
| `users.read` | yes | yes | yes |  |  |  |
| `users.create` | yes | yes |  |  |  |  |
| `users.update` | yes | yes |  |  |  |  |
| `users.deactivate` | yes | yes |  |  |  |  |
| `reviews.read` | yes | yes | yes |  | yes |  |
| `reviews.verify` | yes | yes | yes |  |  |  |
| `reviews.approve` | yes | yes |  |  |  |  |
| `reviews.reject` | yes | yes | yes |  |  |  |
| `records.correct` | yes | yes | yes |  |  |  |
| `records.flag` | yes | yes | yes | yes | yes |  |
| `records.unlock` | yes | yes |  |  |  |  |
| `audit_logs.read` | yes | yes | yes |  |  |  |
| `reports.read` | yes | yes | yes | yes | yes |  |
| `reports.export` | yes | yes | yes | yes | yes |  |
| `dashboard.read` | yes | yes | yes | yes | yes | yes |
| `settings.manage` | yes | yes |  |  |  |  |
| `sync.use` | yes | yes | yes |  |  | yes |
| `sync.review` | yes | yes | yes |  |  |  |

## Fixed rules (not configurable)
- No one reviews a record they created, edited or submitted; the approver differs from the verifier.
- Verified, approved and locked records cannot be edited until an Admin unlocks them with a reason.
- A location admin has no access to other locations. The platform flag manages locations and accounts; reading a location's data still needs a membership.
- Passwords of accounts shared between locations can be reset only by a platform administrator.

Roles are global. Changing a role's permissions (platform administrator only) affects all locations.
