function setupOfflineChecklistPage() {
  if (document.body.dataset.page !== 'offline-checklist') return;

  const equipmentClassEl = document.getElementById('equipmentClass');
  const equipmentTypeEl = document.getElementById('equipmentType');
  const identifierEl = document.getElementById('equipmentIdentifier');
  const unitEl = document.getElementById('unitName');
  const inspectionDateEl = document.getElementById('inspectionDate');
  const permitNoEl = document.getElementById('permitNo');
  const gailSicEl = document.getElementById('gailSic');
  const checklistContainer = document.getElementById('checklistContainer');
  const statusEl = document.getElementById('saveStatus');
  const saveDraftBtn = document.getElementById('saveDraftBtn');
  const submitChecklistBtn = document.getElementById('submitChecklistBtn');
  const exportBtn = document.getElementById('exportUsbBtn');
  const submissionStatusEl = document.getElementById('submissionStatus');
  const checklistImagesEl = document.getElementById('checklistImages');
  const selectedImageCountEl = document.getElementById('selectedImageCount');
  let imagePaths = [];
  const constraints = getAndroidConstraints();
  const urlParams = new URLSearchParams(window.location.search);

  inspectionDateEl.value = new Date().toISOString().slice(0, 10);
  const typesByClass = {
    lifting_equipment: ['E.O.T', 'Crane', 'Hydra', 'Lift', 'Forklift', 'Nylon Sling', 'Wire Rope Sling', 'Chain Pulley Block', 'Monorail'],
    pressure_vessel: ['Pressure Vessel'],
    steam_trap: ['Steam Trap']
  };

  function renderTypeOptions() {
    const options = typesByClass[equipmentClassEl.value] || [];
    equipmentTypeEl.innerHTML = options.map((opt) => `<option value="${opt}">${opt}</option>`).join('');
  }

  function renderSicOptions() {
    const users = getCollection('users')
      .filter((user) => user.approved)
      .filter((user) => ['admin', 'inspector', 'field_inspector', 'field inspector'].includes(String(user.role || '').toLowerCase()));
    gailSicEl.innerHTML = ['<option value="">Select SIC</option>', ...users.map((user) => `<option value="${user.username}">${user.username}</option>`)].join('');
    gailSicEl.value = getSessionUser() || '';
  }

  function shouldShowActivity(activity, selectedType) {
    if (!activity.show_if || !activity.show_if.equipment_type) return true;
    return activity.show_if.equipment_type.includes(selectedType);
  }

  function renderChecklist() {
    const template = getChecklistTemplateByClass(equipmentClassEl.value);
    const selectedType = equipmentTypeEl.value;
    if (!template) {
      checklistContainer.innerHTML = '<p>No checklist template found.</p>';
      return;
    }

    const bySection = new Map();
    template.sections.forEach((section) => bySection.set(section.code, []));
    template.activities.forEach((activity) => {
      if (!shouldShowActivity(activity, selectedType)) return;
      if (!bySection.has(activity.section)) bySection.set(activity.section, []);
      bySection.get(activity.section).push(activity);
    });

    checklistContainer.innerHTML = template.sections.map((section) => {
      const activities = bySection.get(section.code) || [];
      const rows = activities.map((activity) => {
        if (activity.type === 'yes_no') {
          return `<label>${activity.text}<select data-code="${activity.code}"><option value="">Select</option><option>Yes</option><option>No</option></select></label>`;
        }
        if (activity.type === 'dropdown') {
          const options = (activity.options || []).map((opt) => `<option>${opt}</option>`).join('');
          return `<label>${activity.text}<select data-code="${activity.code}"><option value="">Select</option>${options}</select></label>`;
        }
        if (activity.type === 'numeric') {
          return `<label>${activity.text}<input type="number" step="any" data-code="${activity.code}" /></label>`;
        }
        return `<label>${activity.text}<textarea data-code="${activity.code}" rows="2"></textarea></label>`;
      }).join('');
      return `<section class="form-card"><h3>${section.title}</h3><div class="form-grid">${rows || '<p>No activities for this equipment type.</p>'}</div></section>`;
    }).join('');
  }

  function collectResponses() {
    return [...checklistContainer.querySelectorAll('[data-code]')].map((input) => ({
      activity_code: input.dataset.code,
      value: input.value
    }));
  }

  function collectUtReadings() {
    if (equipmentClassEl.value !== 'pressure_vessel') return [];
    return [
      { location_code: 'TOP', ut_value_mm: Number(document.getElementById('utTop').value || 0) },
      { location_code: 'MIDDLE', ut_value_mm: Number(document.getElementById('utMiddle').value || 0) },
      { location_code: 'BOTTOM', ut_value_mm: Number(document.getElementById('utBottom').value || 0) }
    ].filter((entry) => entry.ut_value_mm > 0);
  }

  function fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  async function persistSelectedImages() {
    const files = [...(checklistImagesEl.files || [])];
    if (!files.length) return [];
    const maxCount = Number(constraints.max_images_per_checklist || 5);
    const maxSizeBytes = Number(constraints.max_image_size_mb || 2) * 1024 * 1024;
    if (files.length > maxCount) {
      throw new Error(`Image limit exceeded. Max ${maxCount} images allowed.`);
    }
    const paths = [];
    for (const file of files) {
      if (file.size > maxSizeBytes) {
        throw new Error(`Image ${file.name} exceeds ${constraints.max_image_size_mb} MB limit.`);
      }
      const dataUrl = await fileToDataUrl(file);
      const path = saveImageData(file.name, dataUrl);
      paths.push(path);
    }
    return paths;
  }

  async function saveChecklist(statusValue) {
    try {
      imagePaths = await persistSelectedImages();
      const submission = saveInspectionSubmission({
        equipment_class: equipmentClassEl.value,
        equipment_type: equipmentTypeEl.value,
        equipment_identifier: identifierEl.value.trim(),
        unit_name: unitEl.value.trim(),
        inspection_date: inspectionDateEl.value,
        permit_no: permitNoEl.value.trim(),
        assigned_sic: gailSicEl.value,
        final_decision: document.getElementById('finalDecision').value,
        responses: collectResponses(),
        ut_readings: collectUtReadings(),
        image_paths: imagePaths,
        status: statusValue
      });
      submissionStatusEl.value = submission.status;
      statusEl.textContent = `Saved inspection ${submission.id} as ${submission.status} with ${submission.responses.length} responses and ${imagePaths.length} images.`;
      checklistImagesEl.value = '';
      selectedImageCountEl.textContent = 'No images selected.';
    } catch (error) {
      statusEl.textContent = error.message;
    }
  }

  saveDraftBtn.addEventListener('click', async () => {
    saveChecklist('draft');
  });

  submitChecklistBtn.addEventListener('click', async () => {
    saveChecklist('submitted');
  });

  checklistImagesEl.addEventListener('change', () => {
    const count = (checklistImagesEl.files || []).length;
    const maxCount = Number(constraints.max_images_per_checklist || 5);
    if (count > maxCount) {
      selectedImageCountEl.textContent = `Too many images selected (${count}). Max allowed is ${maxCount}.`;
      return;
    }
    selectedImageCountEl.textContent = count ? `${count} image(s) selected.` : 'No images selected.';
  });

  exportBtn.addEventListener('click', () => {
    const pkg = buildUsbSyncPackage('device_to_web');
    const blob = new Blob([JSON.stringify(pkg, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${pkg.manifest.package_id}.json`;
    link.click();
    statusEl.textContent = `USB package exported: ${pkg.manifest.package_id}`;
  });

  equipmentClassEl.addEventListener('change', () => {
    renderTypeOptions();
    renderChecklist();
  });

  equipmentTypeEl.addEventListener('change', renderChecklist);

  renderTypeOptions();
  renderSicOptions();
  const sourceSubmissionId = urlParams.get('source_submission') || '';
  if (sourceSubmissionId) {
    const source = getInspectionSubmissionById(sourceSubmissionId);
    if (source) {
      equipmentClassEl.value = source.equipment_class || equipmentClassEl.value;
      renderTypeOptions();
      equipmentTypeEl.value = source.equipment_type || equipmentTypeEl.value;
      identifierEl.value = source.equipment_identifier || '';
      unitEl.value = source.unit_name || '';
      permitNoEl.value = source.permit_no || '';
      document.getElementById('finalDecision').value = source.final_decision || '';
    }
  }
  const prefillClass = urlParams.get('equipment_class') || '';
  const prefillType = urlParams.get('equipment_type') || '';
  const prefillIdentifier = urlParams.get('equipment_identifier') || '';
  const prefillUnit = urlParams.get('unit_name') || '';
  if (prefillClass) {
    equipmentClassEl.value = prefillClass;
    renderTypeOptions();
  }
  if (prefillType) equipmentTypeEl.value = prefillType;
  if (prefillIdentifier) identifierEl.value = prefillIdentifier;
  if (prefillUnit) unitEl.value = prefillUnit;
  renderChecklist();
  if (sourceSubmissionId) {
    const source = getInspectionSubmissionById(sourceSubmissionId);
    if (source) {
      (source.responses || []).forEach((response) => {
        const input = checklistContainer.querySelector(`[data-code="${response.activity_code}"]`);
        if (input) input.value = response.value || '';
      });
      submissionStatusEl.value = 'draft';
      statusEl.textContent = `Loaded submission ${sourceSubmissionId} into draft mode.`;
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  initializeData().then(setupOfflineChecklistPage);
});
