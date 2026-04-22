# Implementation Inputs Tracker

## 1) Validation rules per field
Status: **Scaffolded in app via `data/validation_rules.json`; detailed rules still pending from user**.

Expected format per field:
- `field_name`
- `type`
- `required`
- `min/max` (if numeric)
- `allowed_values` (if dropdown)
- `conditional_rule`

Current implemented behavior:
- Required/allowed-value/numeric min-max checks are executed before saving checklist submissions.

## 2) Role visibility policy
Implemented policy in app runtime:
- checklist is visible to assigned **GAIL SIC**
- checklist is visible to checklist creator (`inspector_name`)
- Admin can view all

## 3) Excel format columns (final)
Confirmed from user:
- Lifting equipment: shared format as provided.
- Pressure vessel: format as provided.
- Steam trap: format as provided.

Next action:
- generate downloadable `.xlsx` templates for each master from these finalized columns.

## 4) Android target constraints
Status: **Scaffolded in app via `data/android_constraints.json`; user can now finalize exact values**.

Required values to lock:
- Min SDK (recommended 26+)
- Max image size per attachment (MB)
- Max number of images per checklist
- Offline storage budget per device (GB)
- Media compression quality
