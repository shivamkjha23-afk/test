-- Offline Inspection Platform schema (Android offline + Web sync over USB)

CREATE TABLE roles (
  id INTEGER PRIMARY KEY,
  role_name TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  user_uuid TEXT NOT NULL UNIQUE,
  login_id TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  display_name TEXT NOT NULL,
  role_id INTEGER NOT NULL REFERENCES roles(id),
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  record_uuid TEXT NOT NULL UNIQUE,
  version_no INTEGER NOT NULL DEFAULT 1,
  is_deleted INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE unit_master (
  id INTEGER PRIMARY KEY,
  unit_code TEXT NOT NULL UNIQUE,
  unit_name TEXT NOT NULL,
  record_uuid TEXT NOT NULL UNIQUE,
  version_no INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  is_deleted INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE equipment_type_master (
  id INTEGER PRIMARY KEY,
  equipment_class TEXT NOT NULL, -- lifting_equipment/pressure_vessel/steam_trap
  equipment_type_code TEXT NOT NULL,
  equipment_type_name TEXT NOT NULL,
  record_uuid TEXT NOT NULL UNIQUE,
  version_no INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  is_deleted INTEGER NOT NULL DEFAULT 0,
  UNIQUE(equipment_class, equipment_type_code)
);

CREATE TABLE lifting_equipment (
  id INTEGER PRIMARY KEY,
  unique_id TEXT NOT NULL,
  equipment_serial_no TEXT,
  equipment_type TEXT NOT NULL,
  equipment_name TEXT NOT NULL,
  capacity_ton REAL,
  test_load REAL,
  unit_name TEXT NOT NULL,
  location TEXT,
  make TEXT,
  observation TEXT,
  year_of_installation INTEGER,
  testing_date TEXT,
  next_due_date TEXT,
  frequency TEXT,
  remark TEXT,
  in_use INTEGER NOT NULL DEFAULT 1,
  last_tested_date TEXT,
  record_uuid TEXT NOT NULL UNIQUE,
  version_no INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  is_deleted INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE pressure_vessel (
  id INTEGER PRIMARY KEY,
  sr_no TEXT,
  unit_name TEXT NOT NULL,
  tag_no TEXT NOT NULL,
  equipment_name TEXT NOT NULL,
  equipment_service TEXT,
  volume_m3 REAL,
  design_pressure_kg_cm2 REAL,
  design_temp TEXT,
  moc TEXT,
  last_insp_month TEXT,
  next_due_month TEXT,
  record_uuid TEXT NOT NULL UNIQUE,
  version_no INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  is_deleted INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE steam_trap (
  id INTEGER PRIMARY KEY,
  tag_id TEXT,
  unit_name TEXT NOT NULL,
  area TEXT,
  survey_date TEXT,
  tag_number TEXT NOT NULL,
  trap_location_details TEXT,
  ups_pressure_level TEXT,
  ups_pressure_barg REAL,
  trap_application TEXT,
  trap_size_nb TEXT,
  trap_model_in_audit TEXT,
  orifice_size_mm REAL,
  trap_make TEXT,
  module_code TEXT,
  end_connection TEXT,
  record_uuid TEXT NOT NULL UNIQUE,
  version_no INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  is_deleted INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE checklist_template (
  id INTEGER PRIMARY KEY,
  template_code TEXT NOT NULL UNIQUE,
  template_name TEXT NOT NULL,
  equipment_class TEXT NOT NULL,
  template_version INTEGER NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  record_uuid TEXT NOT NULL UNIQUE,
  version_no INTEGER NOT NULL DEFAULT 1,
  is_deleted INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE checklist_section (
  id INTEGER PRIMARY KEY,
  template_id INTEGER NOT NULL REFERENCES checklist_template(id),
  section_code TEXT NOT NULL,
  section_title TEXT NOT NULL,
  display_order INTEGER NOT NULL,
  conditional_expr TEXT,
  UNIQUE(template_id, section_code)
);

CREATE TABLE checklist_activity (
  id INTEGER PRIMARY KEY,
  activity_code TEXT NOT NULL UNIQUE,
  activity_text TEXT NOT NULL,
  response_type TEXT NOT NULL, -- dropdown, fillable, dropdown_remark, image, yes_no, numeric
  is_mandatory INTEGER NOT NULL DEFAULT 0,
  dropdown_values_json TEXT,
  validation_json TEXT
);

CREATE TABLE section_activity_map (
  id INTEGER PRIMARY KEY,
  section_id INTEGER NOT NULL REFERENCES checklist_section(id),
  activity_id INTEGER NOT NULL REFERENCES checklist_activity(id),
  display_order INTEGER NOT NULL,
  UNIQUE(section_id, activity_id)
);

CREATE TABLE template_applicability (
  id INTEGER PRIMARY KEY,
  template_id INTEGER NOT NULL REFERENCES checklist_template(id),
  equipment_class TEXT NOT NULL,
  equipment_type TEXT,
  equipment_subclass TEXT,
  unit_name TEXT
);

CREATE TABLE inspection_header (
  id INTEGER PRIMARY KEY,
  inspection_uuid TEXT NOT NULL UNIQUE,
  equipment_class TEXT NOT NULL,
  equipment_record_uuid TEXT NOT NULL,
  template_id INTEGER NOT NULL REFERENCES checklist_template(id),
  template_version INTEGER NOT NULL,
  inspection_date TEXT NOT NULL,
  inspector_user_id INTEGER NOT NULL REFERENCES users(id),
  inspector_name TEXT NOT NULL,
  permit_no TEXT,
  status TEXT NOT NULL DEFAULT 'draft',
  final_decision TEXT CHECK (final_decision IN ('PASS', 'REJECTED')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  version_no INTEGER NOT NULL DEFAULT 1,
  is_deleted INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE inspection_response (
  id INTEGER PRIMARY KEY,
  inspection_id INTEGER NOT NULL REFERENCES inspection_header(id),
  activity_id INTEGER NOT NULL REFERENCES checklist_activity(id),
  response_text TEXT,
  response_numeric REAL,
  response_boolean INTEGER,
  response_option TEXT,
  remark_text TEXT,
  UNIQUE(inspection_id, activity_id)
);

CREATE TABLE inspection_media (
  id INTEGER PRIMARY KEY,
  inspection_id INTEGER NOT NULL REFERENCES inspection_header(id),
  activity_id INTEGER REFERENCES checklist_activity(id),
  media_path TEXT NOT NULL,
  caption TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE inspection_ut_reading (
  id INTEGER PRIMARY KEY,
  inspection_id INTEGER NOT NULL REFERENCES inspection_header(id),
  location_code TEXT NOT NULL,
  location_desc TEXT,
  ut_value_mm REAL NOT NULL,
  remarks TEXT
);

CREATE TABLE inspection_review (
  id INTEGER PRIMARY KEY,
  inspection_id INTEGER NOT NULL REFERENCES inspection_header(id),
  reviewer_id INTEGER NOT NULL REFERENCES users(id),
  review_status TEXT NOT NULL,
  review_comment TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE observation_action (
  id INTEGER PRIMARY KEY,
  inspection_id INTEGER NOT NULL REFERENCES inspection_header(id),
  created_by INTEGER NOT NULL REFERENCES users(id),
  action_type TEXT NOT NULL, -- observation/recommendation/email_draft
  action_payload_json TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE sync_log (
  id INTEGER PRIMARY KEY,
  direction TEXT NOT NULL, -- web_to_device/device_to_web
  package_id TEXT NOT NULL,
  initiated_by TEXT,
  status TEXT NOT NULL,
  message TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
