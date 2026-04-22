# USB Sync Contract (v1)

## Goal
Enable complete offline Android operation with controlled data movement to/from web system through USB packages.

## Package format
- Archive: `inspection_sync_<direction>_<timestamp>.zip`
- Required files:
  - `manifest.json`
  - `data/master_payload.json`
  - `data/transaction_payload.json`
  - `media/*` (optional)

## Manifest schema
```json
{
  "schema_version": "1.0.0",
  "package_id": "uuid",
  "direction": "web_to_device",
  "source_system": "web_portal",
  "target_system": "android_app",
  "generated_at": "2026-04-22T00:00:00Z",
  "generated_by": "admin_user",
  "checksum": "sha256"
}
```

## Direction: Web -> Device
Includes:
- Users and roles
- Unit list
- Equipment masters (lifting, pressure vessel, steam trap)
- Checklist templates and activities
- Lookup values (job type, trap condition, statuses)

Conflict rule:
- Web is source of truth for master and template data.
- Device applies records by `record_uuid` and higher `version_no`.

## Direction: Device -> Web
Includes:
- Inspection headers
- Inspection responses
- UT structured readings (location + numeric value)
- Review comments entered on device
- Media references and files

Conflict rule:
- Inspection submissions are append-versioned.
- Web keeps immutable history and latest status pointer.

## Validation rules
- Reject package if checksum mismatch.
- Reject unknown `schema_version`.
- Reject records missing `record_uuid` or invalid enum values.
- Produce import report with accepted/rejected counts and row-level errors.

### Current runtime behavior
- `schema_version` must equal `1.0.0`.
- `checksum` is validated against serialized `data` payload before import.
- For `device_to_web` submissions, higher/equal `version_no` wins; lower versions are skipped and reported.

## Audit requirements
Both app and web record:
- package_id
- direction
- initiated_by
- timestamp
- result
- error summary
