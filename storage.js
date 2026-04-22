const STORAGE_KEYS = {
  db: 'atr2026_db',
  sessionUser: 'atr2026_session_user',
  syncConfig: 'atr2026_sync_config',
  syncStatus: 'atr2026_sync_status'
};

const DB_TEMPLATE = {
  inspections: [],
  observations: [],
  requisitions: [],
  users: [],
  liftingEquipment: [],
  pressureVessels: [],
  steamTraps: [],
  images: {},
  checklistTemplates: [],
  validationRules: [],
  inspectionSubmissions: [],
  syncPackages: [],
  validationReviews: [],
  observationDrafts: []
};

let syncInFlight = false;
let syncPending = false;
const INSPECTION_STATUSES = ['draft', 'submitted', 'reviewed', 'observation', 'closed'];
const STATUS_TRANSITIONS = {
  draft: ['draft', 'submitted'],
  submitted: ['reviewed', 'observation'],
  reviewed: ['closed', 'observation'],
  observation: ['submitted', 'closed'],
  closed: []
};

async function loadJSON(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`Failed to load ${path}`);
  return response.json();
}

function generateId(prefix = 'REC') {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function nowStamp() {
  return new Date().toISOString();
}

function getSessionUser() {
  return localStorage.getItem(STORAGE_KEYS.sessionUser) || '';
}

function getSyncConfig() {
  return JSON.parse(localStorage.getItem(STORAGE_KEYS.syncConfig) || '{"enabled":false}') || { enabled: false };
}

function setSyncConfig(config) {
  const next = {
    enabled: Boolean(config.enabled),
    owner: (config.owner || '').trim(),
    repo: (config.repo || '').trim(),
    branch: (config.branch || 'main').trim() || 'main',
    token: (config.token || '').trim()
  };
  localStorage.setItem(STORAGE_KEYS.syncConfig, JSON.stringify(next));
}

function setSyncStatus(status) {
  localStorage.setItem(STORAGE_KEYS.syncStatus, JSON.stringify({ ...status, timestamp: nowStamp() }));
  window.dispatchEvent(new CustomEvent('atr-sync-status', { detail: status }));
}

function saveDB(db) {
  localStorage.setItem(STORAGE_KEYS.db, JSON.stringify(db));
  scheduleAutoSync();
}

function readDB() {
  return JSON.parse(localStorage.getItem(STORAGE_KEYS.db) || 'null') || structuredClone(DB_TEMPLATE);
}

function withAudit(record, isUpdate = false) {
  const user = getSessionUser() || 'system';
  const stamp = nowStamp();
  const next = { ...record, timestamp: stamp };
  if (!isUpdate && !next.entered_by) next.entered_by = user;
  next.updated_by = user;
  return next;
}

function saveCollection(name, rows) {
  const db = readDB();
  db[name] = rows;
  saveDB(db);
}

function getCollection(name) {
  return readDB()[name] || [];
}

function upsertById(name, payload, prefix) {
  const rows = getCollection(name);
  const idx = rows.findIndex((r) => r.id === payload.id && payload.id);
  if (idx >= 0) {
    rows[idx] = withAudit({ ...rows[idx], ...payload, id: rows[idx].id }, true);
  } else {
    rows.push(withAudit({ ...payload, id: payload.id || generateId(prefix) }));
  }
  saveCollection(name, rows);
}

function deleteById(name, id) {
  const rows = getCollection(name).filter((r) => r.id !== id);
  saveCollection(name, rows);
}

function saveImageData(fileName, base64Data) {
  const db = readDB();
  const imagePath = `data/images/${generateId('IMG')}-${fileName}`;
  db.images[imagePath] = base64Data;
  saveDB(db);
  return imagePath;
}

function saveImageDataAtPath(path, base64Data) {
  const db = readDB();
  db.images[path] = base64Data;
  saveDB(db);
  return path;
}

function getImageData(path) {
  return (readDB().images || {})[path] || '';
}

function getUser(username) {
  return getCollection('users').find((u) => u.username === username);
}

function requestAccess(user) {
  const users = getCollection('users');
  users.push(withAudit(user));
  saveCollection('users', users);
}

function approveUser(username, approvedBy = 'shivam.jha') {
  const users = getCollection('users').map((u) => (u.username === username
    ? withAudit({ ...u, approved: true, approved_by: approvedBy }, true)
    : u));
  saveCollection('users', users);
}

async function initializeData() {
  if (localStorage.getItem(STORAGE_KEYS.db)) return;

  const [inspections, users, observations, requisitions, checklistTemplates, validationRules] = await Promise.all([
    loadJSON('./data/inspections.json'),
    loadJSON('./data/users.json'),
    loadJSON('./data/observations.json').catch(() => []),
    loadJSON('./data/requisitions.json').catch(() => []),
    loadJSON('./data/checklist_templates.json')
      .then((payload) => payload.templates || [])
      .catch(() => []),
    loadJSON('./data/validation_rules.json')
      .then((payload) => payload.rules || [])
      .catch(() => [])
  ]);

  const db = structuredClone(DB_TEMPLATE);
  db.inspections = inspections.map((r) => withAudit({ ...r, id: r.id || generateId('INSP') }));
  db.users = users.map((u) => withAudit(u));
  db.observations = observations.map((o) => withAudit({ ...o, id: o.id || generateId('OBS') }));
  db.requisitions = requisitions.map((r) => withAudit({ ...r, id: r.id || generateId('REQ') }));
  db.checklistTemplates = checklistTemplates;
  db.validationRules = validationRules;
  saveDB(db);
}

function toBase64Utf8(str) {
  return btoa(unescape(encodeURIComponent(str)));
}

function sanitizeName(value) {
  return String(value || 'entry').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40) || 'entry';
}

function buildDatabaseFilesPayload() {
  const db = readDB();
  const files = {
    'data/inspections.json': JSON.stringify(db.inspections || [], null, 2),
    'data/users.json': JSON.stringify(db.users || [], null, 2),
    'data/observations.json': JSON.stringify(db.observations || [], null, 2),
    'data/requisitions.json': JSON.stringify(db.requisitions || [], null, 2),
    'data/lifting_equipment.json': JSON.stringify(db.liftingEquipment || [], null, 2),
    'data/pressure_vessel.json': JSON.stringify(db.pressureVessels || [], null, 2),
    'data/steam_trap.json': JSON.stringify(db.steamTraps || [], null, 2),
    'data/checklist_templates.json': JSON.stringify({ templates: db.checklistTemplates || [] }, null, 2),
    'data/validation_rules.json': JSON.stringify({ rules: db.validationRules || [] }, null, 2),
    'data/inspection_submissions.json': JSON.stringify(db.inspectionSubmissions || [], null, 2)
  };

  Object.entries(db.images || {}).forEach(([path, dataUrl]) => {
    files[path] = dataUrl;
  });

  return files;
}

function downloadTextFile(filePath, content) {
  const blob = new Blob([content], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filePath.split('/').pop();
  document.body.appendChild(a);
  a.click();
  a.remove();
}

async function githubUpsertFile({ owner, repo, branch, token, path, contentBase64, message }) {
  const headers = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token}`
  };

  let sha = '';
  const getRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/contents/${path}?ref=${branch}`, { headers });
  if (getRes.ok) {
    const existing = await getRes.json();
    sha = existing.sha || '';
  }

  const putRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/contents/${path}`, {
    method: 'PUT',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, content: contentBase64, branch, ...(sha ? { sha } : {}) })
  });

  if (!putRes.ok) {
    const err = await putRes.text();
    throw new Error(`GitHub sync failed for ${path}: ${err}`);
  }
}

async function syncAllToGitHub(config = getSyncConfig()) {
  if (!config.enabled) return;
  const { owner, repo, branch, token } = config;
  if (!owner || !repo || !token) throw new Error('Missing GitHub sync configuration.');

  const files = buildDatabaseFilesPayload();
  let count = 0;
  for (const [path, content] of Object.entries(files)) {
    const contentBase64 = content.startsWith('data:') ? (content.split(',')[1] || '') : toBase64Utf8(content);
    await githubUpsertFile({ owner, repo, branch, token, path, contentBase64, message: `auto-sync ${path}` });
    count += 1;
  }
  setSyncStatus({ ok: true, message: `Auto sync success (${count} files)` });
}

function scheduleAutoSync() {
  const config = getSyncConfig();
  if (!config.enabled) return;

  if (syncInFlight) {
    syncPending = true;
    return;
  }

  syncInFlight = true;
  syncAllToGitHub(config)
    .catch((err) => setSyncStatus({ ok: false, message: err.message }))
    .finally(() => {
      syncInFlight = false;
      if (syncPending) {
        syncPending = false;
        scheduleAutoSync();
      }
    });
}

function getChecklistTemplates() {
  return getCollection('checklistTemplates');
}

function getChecklistTemplateByClass(equipmentClass) {
  return getChecklistTemplates().find((template) => template.equipment_class === equipmentClass) || null;
}

function getInspectionSubmissions() {
  return getCollection('inspectionSubmissions');
}

function getValidationRulesByClass(equipmentClass) {
  return getCollection('validationRules').filter((rule) => rule.equipment_class === equipmentClass);
}

function validateInspectionSubmissionPayload(payload) {
  const errors = [];
  const rules = getValidationRulesByClass(payload.equipment_class);
  const responseByCode = new Map((payload.responses || []).map((resp) => [resp.activity_code, resp.value]));

  rules.forEach((rule) => {
    const value = responseByCode.get(rule.activity_code);
    if (rule.required && (value === undefined || value === null || String(value).trim() === '')) {
      errors.push(`${rule.activity_code}: required`);
      return;
    }
    if (value !== undefined && value !== null && rule.type === 'numeric') {
      const numeric = Number(value);
      if (Number.isNaN(numeric)) errors.push(`${rule.activity_code}: numeric value expected`);
      if (rule.min !== undefined && numeric < rule.min) errors.push(`${rule.activity_code}: must be >= ${rule.min}`);
      if (rule.max !== undefined && numeric > rule.max) errors.push(`${rule.activity_code}: must be <= ${rule.max}`);
    }
    if (value !== undefined && value !== null && Array.isArray(rule.allowed_values) && rule.allowed_values.length > 0) {
      if (!rule.allowed_values.includes(String(value))) {
        errors.push(`${rule.activity_code}: invalid option`);
      }
    }
  });

  if (payload.status === 'submitted' && !payload.final_decision) {
    errors.push('final_decision: required when status is submitted');
  }
  return errors;
}

function saveInspectionSubmission(payload) {
  const db = readDB();
  const rows = db.inspectionSubmissions || [];
  const existing = rows.find((row) => row.id === payload.id);
  const currentStatus = existing?.status || 'draft';
  const nextStatus = String(payload.status || currentStatus).toLowerCase();

  if (!INSPECTION_STATUSES.includes(nextStatus)) {
    throw new Error(`Invalid status: ${nextStatus}`);
  }

  if (existing && !(STATUS_TRANSITIONS[currentStatus] || []).includes(nextStatus) && currentStatus !== nextStatus) {
    throw new Error(`Invalid transition: ${currentStatus} -> ${nextStatus}`);
  }
  const validationErrors = validateInspectionSubmissionPayload({ ...payload, status: nextStatus });
  if (validationErrors.length) {
    throw new Error(`Validation failed: ${validationErrors.join('; ')}`);
  }

  const next = withAudit({
    id: payload.id || generateId('SUB'),
    equipment_class: payload.equipment_class,
    equipment_type: payload.equipment_type || '',
    equipment_identifier: payload.equipment_identifier || '',
    unit_name: payload.unit_name || '',
    inspection_date: payload.inspection_date || nowStamp().slice(0, 10),
    permit_no: payload.permit_no || '',
    inspector_name: payload.inspector_name || getSessionUser() || 'inspector',
    assigned_sic: payload.assigned_sic || '',
    final_decision: payload.final_decision || '',
    responses: payload.responses || [],
    ut_readings: payload.ut_readings || [],
    status: nextStatus
  }, Boolean(payload.id));

  const idx = rows.findIndex((row) => row.id === next.id);
  if (idx >= 0) rows[idx] = next;
  else rows.push(next);
  db.inspectionSubmissions = rows;
  saveDB(db);
  return next;
}

function buildUsbSyncPackage(direction = 'device_to_web') {
  const db = readDB();
  const generatedAt = nowStamp();
  const packageData = {
    manifest: {
      schema_version: '1.0.0',
      package_id: generateId('PKG'),
      direction,
      source_system: direction === 'device_to_web' ? 'android_app' : 'web_portal',
      target_system: direction === 'device_to_web' ? 'web_portal' : 'android_app',
      generated_at: generatedAt,
      generated_by: getSessionUser() || 'system'
    },
    data: {
      master_payload: direction === 'web_to_device' ? {
        users: db.users || [],
        checklist_templates: db.checklistTemplates || []
      } : {},
      transaction_payload: direction === 'device_to_web' ? {
        inspection_submissions: db.inspectionSubmissions || []
      } : {}
    }
  };
  return packageData;
}

function importUsbSyncPackage(payload) {
  if (!payload || !payload.manifest || !payload.data) {
    throw new Error('Invalid package: missing manifest or data.');
  }

  const db = readDB();
  const direction = payload.manifest.direction;
  if (direction === 'web_to_device') {
    const master = payload.data.master_payload || {};
    if (Array.isArray(master.users)) db.users = master.users;
    if (Array.isArray(master.checklist_templates)) db.checklistTemplates = master.checklist_templates;
  } else if (direction === 'device_to_web') {
    const tx = payload.data.transaction_payload || {};
    if (Array.isArray(tx.inspection_submissions)) {
      const existing = db.inspectionSubmissions || [];
      const byId = new Map(existing.map((row) => [row.id, row]));
      tx.inspection_submissions.forEach((submission) => byId.set(submission.id, submission));
      db.inspectionSubmissions = [...byId.values()];
    }
  }

  db.syncPackages = [
    ...(db.syncPackages || []),
    withAudit({
      id: payload.manifest.package_id || generateId('PKG'),
      direction,
      imported_at: nowStamp(),
      status: 'imported'
    })
  ];
  saveDB(db);
  return { ok: true, direction, package_id: payload.manifest.package_id || '' };
}

function listSubmissionsForValidation() {
  const viewer = getSessionUser() || '';
  const userObj = getUser(viewer) || {};
  const visible = getInspectionSubmissions().filter((row) => {
    if (!row.assigned_sic) return true;
    if (row.assigned_sic === viewer) return true;
    if (row.inspector_name === viewer) return true;
    return userObj.role === 'admin';
  });
  return visible.sort((a, b) => String(b.inspection_date || '').localeCompare(String(a.inspection_date || '')));
}

function reviewInspectionSubmission({ inspectionId, reviewStatus, reviewComment }) {
  const rows = getInspectionSubmissions();
  const idx = rows.findIndex((row) => row.id === inspectionId);
  if (idx < 0) throw new Error('Inspection submission not found.');
  const currentStatus = (rows[idx].status || 'draft').toLowerCase();
  const nextStatus = String(reviewStatus || '').toLowerCase();

  if (!INSPECTION_STATUSES.includes(nextStatus)) throw new Error(`Invalid status: ${nextStatus}`);
  if (!(STATUS_TRANSITIONS[currentStatus] || []).includes(nextStatus) && currentStatus !== nextStatus) {
    throw new Error(`Invalid transition: ${currentStatus} -> ${nextStatus}`);
  }

  rows[idx] = withAudit({
    ...rows[idx],
    status: nextStatus,
    review_status: nextStatus,
    review_comment: reviewComment || '',
    reviewed_at: nowStamp(),
    reviewed_by: getSessionUser() || 'reviewer'
  }, true);
  saveCollection('inspectionSubmissions', rows);
  return rows[idx];
}

function createObservationEmailDraft(inspectionIds = []) {
  const submissions = getInspectionSubmissions().filter((row) => inspectionIds.includes(row.id));
  const draft = withAudit({
    id: generateId('MAIL'),
    subject: `Inspection observations (${submissions.length} item${submissions.length === 1 ? '' : 's'})`,
    table_rows: submissions.map((row) => ({
      inspection_id: row.id,
      equipment_class: row.equipment_class,
      equipment_type: row.equipment_type,
      equipment_identifier: row.equipment_identifier,
      unit_name: row.unit_name,
      final_decision: row.final_decision,
      review_status: row.review_status || '',
      recommendation: (row.responses || []).find((response) => String(response.activity_code || '').toLowerCase().includes('recommend'))?.value || ''
    })),
    attachment_image_paths: submissions.flatMap((row) => row.image_paths || [])
  });

  const drafts = getCollection('observationDrafts');
  drafts.push(draft);
  saveCollection('observationDrafts', drafts);
  return draft;
}
