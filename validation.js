function setupValidationPage() {
  if (document.body.dataset.page !== 'validation') return;

  const body = document.getElementById('validationTableBody');
  const syncLogBody = document.getElementById('syncLogBody');
  const statusEl = document.getElementById('validationStatus');
  const statusFilterEl = document.getElementById('validationStatusFilter');
  const sicFilterEl = document.getElementById('validationSicFilter');
  const packageFileEl = document.getElementById('usbPackageFile');
  const packageTextEl = document.getElementById('usbPackageText');
  const importReportEl = document.getElementById('lastImportReport');
  const draftSubjectEl = document.getElementById('draftSubject');
  const draftBodyEl = document.getElementById('draftBody');

  function selectedIds() {
    return [...body.querySelectorAll('input[type="checkbox"]:checked')].map((el) => el.value);
  }

  function render() {
    const statusFilter = String(statusFilterEl.value || '').toLowerCase();
    const sicFilter = String(sicFilterEl.value || '').toLowerCase();
    const rows = listSubmissionsForValidation()
      .filter((row) => (statusFilter ? String(row.status || '').toLowerCase() === statusFilter : true))
      .filter((row) => (sicFilter ? String(row.assigned_sic || '').toLowerCase().includes(sicFilter) : true));
    body.innerHTML = rows.map((row) => `
      <tr>
        <td><input type="checkbox" value="${row.id}" /></td>
        <td>${row.id}</td>
        <td>${row.assigned_sic || ''}</td>
        <td>${row.equipment_class || ''}</td>
        <td>${row.equipment_type || ''}</td>
        <td>${row.equipment_identifier || ''}</td>
        <td>${row.unit_name || ''}</td>
        <td>${row.inspection_date || ''}</td>
        <td>${row.final_decision || ''}</td>
        <td>${(row.image_paths || []).length}</td>
        <td>${row.status || 'draft'}</td>
      </tr>
    `).join('') || '<tr><td colspan="11">No submissions available.</td></tr>';
  }

  function updateStatus(message) {
    statusEl.textContent = message;
  }

  function renderSyncLogs() {
    const logs = getCollection('syncPackages');
    syncLogBody.innerHTML = logs.slice().reverse().map((row) => `
      <tr>
        <td>${row.id || ''}</td>
        <td>${row.direction || ''}</td>
        <td>${row.status || ''}</td>
        <td>${row.imported_at || row.timestamp || ''}</td>
      </tr>
    `).join('') || '<tr><td colspan="4">No sync logs available.</td></tr>';
  }

  function renderLatestImportReport(report) {
    if (!report) {
      importReportEl.value = 'No import performed in this session.';
      return;
    }
    importReportEl.value = [
      `Accepted: ${report.accepted || 0}`,
      `Skipped: ${report.skipped || 0}`,
      '',
      'Details:',
      ...((report.reason || []).length ? report.reason : ['- None'])
    ].join('\n');
  }

  function processImportPayload(payload) {
    const result = importUsbSyncPackage(payload);
    updateStatus(`Imported package ${result.package_id} (${result.direction}).`);
    renderLatestImportReport(result.report);
    render();
    renderSyncLogs();
  }

  function renderDraftPreview() {
    try {
      const content = buildObservationEmailContent();
      draftSubjectEl.value = content.subject;
      draftBodyEl.value = content.body;
    } catch (error) {
      draftSubjectEl.value = '';
      draftBodyEl.value = 'No draft available. Select checklist rows and click "Draft Observation Email".';
    }
  }

  document.getElementById('refreshValidationBtn').addEventListener('click', render);
  document.getElementById('refreshSyncLogBtn').addEventListener('click', renderSyncLogs);
  document.getElementById('refreshDraftPreviewBtn').addEventListener('click', renderDraftPreview);
  statusFilterEl.addEventListener('change', render);
  sicFilterEl.addEventListener('input', render);

  document.getElementById('markReviewedBtn').addEventListener('click', () => {
    try {
      const ids = selectedIds();
      ids.forEach((inspectionId) => reviewInspectionSubmission({ inspectionId, reviewStatus: 'reviewed', reviewComment: '' }));
      updateStatus(`Marked ${ids.length} submission(s) as reviewed.`);
      render();
    } catch (error) {
      updateStatus(`Review update failed: ${error.message}`);
    }
  });

  document.getElementById('markObservationBtn').addEventListener('click', () => {
    try {
      const ids = selectedIds();
      ids.forEach((inspectionId) => reviewInspectionSubmission({ inspectionId, reviewStatus: 'observation', reviewComment: 'Needs correction.' }));
      updateStatus(`Marked ${ids.length} submission(s) with observation.`);
      render();
    } catch (error) {
      updateStatus(`Observation update failed: ${error.message}`);
    }
  });

  document.getElementById('markClosedBtn').addEventListener('click', () => {
    try {
      const ids = selectedIds();
      ids.forEach((inspectionId) => reviewInspectionSubmission({ inspectionId, reviewStatus: 'closed', reviewComment: 'Closed after review.' }));
      updateStatus(`Marked ${ids.length} submission(s) as closed.`);
      render();
    } catch (error) {
      updateStatus(`Close update failed: ${error.message}`);
    }
  });

  document.getElementById('draftEmailBtn').addEventListener('click', () => {
    const ids = selectedIds();
    const draft = createObservationEmailDraft(ids);
    updateStatus(`Draft ready: ${draft.subject}`);
    renderDraftPreview();
  });

  document.getElementById('openMailClientBtn').addEventListener('click', () => {
    try {
      const content = buildObservationEmailContent();
      const mailto = `mailto:?subject=${encodeURIComponent(content.subject)}&body=${encodeURIComponent(content.body)}`;
      window.location.href = mailto;
    } catch (error) {
      updateStatus(`Mail launch failed: ${error.message}`);
    }
  });

  document.getElementById('importUsbBtn').addEventListener('click', () => {
    try {
      const payload = JSON.parse(packageTextEl.value || '{}');
      processImportPayload(payload);
    } catch (error) {
      updateStatus(`Import failed: ${error.message}`);
    }
  });

  packageFileEl.addEventListener('change', async () => {
    const file = packageFileEl.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      packageTextEl.value = text;
      const payload = JSON.parse(text);
      processImportPayload(payload);
    } catch (error) {
      updateStatus(`File import failed: ${error.message}`);
    } finally {
      packageFileEl.value = '';
    }
  });

  render();
  renderSyncLogs();
  renderDraftPreview();
  renderLatestImportReport();
}

window.addEventListener('DOMContentLoaded', () => {
  initializeData().then(setupValidationPage);
});
