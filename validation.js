function setupValidationPage() {
  if (document.body.dataset.page !== 'validation') return;

  const body = document.getElementById('validationTableBody');
  const statusEl = document.getElementById('validationStatus');
  const packageTextEl = document.getElementById('usbPackageText');

  function selectedIds() {
    return [...body.querySelectorAll('input[type="checkbox"]:checked')].map((el) => el.value);
  }

  function render() {
    const rows = listSubmissionsForValidation();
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
        <td>${row.status || 'draft'}</td>
      </tr>
    `).join('') || '<tr><td colspan="10">No submissions available.</td></tr>';
  }

  function updateStatus(message) {
    statusEl.textContent = message;
  }

  document.getElementById('refreshValidationBtn').addEventListener('click', render);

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
  });

  document.getElementById('importUsbBtn').addEventListener('click', () => {
    try {
      const payload = JSON.parse(packageTextEl.value || '{}');
      const result = importUsbSyncPackage(payload);
      updateStatus(`Imported package ${result.package_id} (${result.direction}).`);
      render();
    } catch (error) {
      updateStatus(`Import failed: ${error.message}`);
    }
  });

  render();
}

window.addEventListener('DOMContentLoaded', () => {
  initializeData().then(setupValidationPage);
});
