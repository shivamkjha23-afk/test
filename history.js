function setupHistoryPage() {
  if (document.body.dataset.page !== 'history') return;

  const body = document.getElementById('historyBody');
  const detail = document.getElementById('historyDetail');
  const classFilter = document.getElementById('historyClassFilter');
  const searchEl = document.getElementById('historySearch');
  const urlParams = new URLSearchParams(window.location.search);

  function renderDetail(id) {
    const row = getInspectionSubmissionById(id);
    if (!row) {
      detail.textContent = 'Record not found.';
      return;
    }
    const responses = (row.responses || []).map((r) => `- ${r.activity_code}: ${r.value}`).join('\n') || '- None';
    const images = (row.image_paths || []).map((path) => `- ${path}`).join('\n') || '- None';
    const ut = (row.ut_readings || []).map((r) => `- ${r.location_code}: ${r.ut_value_mm}`).join('\n') || '- None';

    detail.textContent = [
      `ID: ${row.id}`,
      `Equipment: ${row.equipment_class} / ${row.equipment_type}`,
      `Identifier: ${row.equipment_identifier}`,
      `Unit: ${row.unit_name}`,
      `Inspection Date: ${row.inspection_date}`,
      `Status: ${row.status}`,
      `Final Decision: ${row.final_decision || '-'}`,
      `Assigned SIC: ${row.assigned_sic || '-'}`,
      '',
      'Responses:',
      responses,
      '',
      'UT Readings:',
      ut,
      '',
      'Images:',
      images
    ].join('\n');
  }

  function renderList() {
    const cls = classFilter.value;
    const q = searchEl.value.trim().toLowerCase();
    const rows = getInspectionSubmissions()
      .filter((row) => (cls ? row.equipment_class === cls : true))
      .filter((row) => (q ? String(row.equipment_identifier || '').toLowerCase().includes(q) : true))
      .sort((a, b) => String(b.inspection_date || '').localeCompare(String(a.inspection_date || '')));

    body.innerHTML = rows.map((row) => `
      <tr>
        <td>${row.id}</td>
        <td>${row.equipment_class || ''}</td>
        <td>${row.equipment_type || ''}</td>
        <td>${row.equipment_identifier || ''}</td>
        <td>${row.inspection_date || ''}</td>
        <td>${row.status || ''}</td>
        <td>${row.final_decision || ''}</td>
        <td>
          <button class="btn view-detail" data-id="${row.id}" type="button">View</button>
          <a class="btn" href="offline_checklist.html?source_submission=${encodeURIComponent(row.id)}">Reopen Draft</a>
        </td>
      </tr>
    `).join('') || '<tr><td colspan="8">No history found.</td></tr>';

    body.querySelectorAll('.view-detail').forEach((btn) => {
      btn.addEventListener('click', () => renderDetail(btn.dataset.id));
    });
  }

  document.getElementById('refreshHistoryBtn').addEventListener('click', renderList);
  classFilter.addEventListener('change', renderList);
  searchEl.addEventListener('input', renderList);

  const classPrefill = urlParams.get('equipment_class') || '';
  const idPrefill = urlParams.get('equipment_identifier') || '';
  if (classPrefill) classFilter.value = classPrefill;
  if (idPrefill) searchEl.value = idPrefill;

  renderList();
}

window.addEventListener('DOMContentLoaded', () => {
  initializeData().then(setupHistoryPage);
});
