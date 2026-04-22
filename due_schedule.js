function setupDueSchedulePage() {
  if (document.body.dataset.page !== 'due-schedule') return;

  const classFilter = document.getElementById('dueClassFilter');
  const typeFilter = document.getElementById('dueTypeFilter');
  const groupedView = document.getElementById('dueGroupedView');
  const detailEl = document.getElementById('dueDetail');

  function showDetail(item) {
    const recordLines = Object.entries(item.record || {}).map(([k, v]) => `${k}: ${v ?? ''}`);
    const historyRows = getInspectionHistoryForEquipment(item.equipment_class, item.id);
    const historyLines = historyRows
      .slice(0, 5)
      .map((row) => `- ${row.inspection_date || '-'} | ${row.status || '-'} | ${row.final_decision || '-'} | ${row.id}`)
      .join('\\n') || '- No previous checklist submissions found.';
    detailEl.textContent = [
      `ID: ${item.id}`,
      `Class: ${item.equipment_class}`,
      `Type: ${item.equipment_type}`,
      `Name: ${item.equipment_name}`,
      `Unit: ${item.unit_name}`,
      `Due Date: ${item.due_date}`,
      '',
      'Basic Design / Master Data:',
      ...recordLines,
      '',
      `Previous Checklist Submissions (${historyRows.length}):`,
      historyLines
    ].join('\n');
  }

  function render() {
    const cls = classFilter.value;
    const type = typeFilter.value.trim();
    const rows = getDueSchedule(cls, type);

    const byMonth = new Map();
    rows.forEach((row) => {
      if (!byMonth.has(row.due_month)) byMonth.set(row.due_month, new Map());
      const byUnit = byMonth.get(row.due_month);
      if (!byUnit.has(row.unit_name || 'Unassigned Unit')) byUnit.set(row.unit_name || 'Unassigned Unit', []);
      byUnit.get(row.unit_name || 'Unassigned Unit').push(row);
    });

    groupedView.innerHTML = [...byMonth.entries()].sort(([a], [b]) => String(a).localeCompare(String(b))).map(([month, byUnit]) => {
      const unitBlocks = [...byUnit.entries()].sort(([a], [b]) => String(a).localeCompare(String(b))).map(([unit, items]) => {
        const itemRows = items
          .sort((x, y) => String(x.due_date).localeCompare(String(y.due_date)))
          .map((item) => {
            const query = new URLSearchParams({
              equipment_class: item.equipment_class || '',
              equipment_type: item.equipment_type || '',
              equipment_identifier: item.id || '',
              unit_name: item.unit_name || ''
            }).toString();
            return `<li>
              <button class="btn view-due-item" data-id="${item.id}" type="button">${item.due_date} - ${item.equipment_name || item.id} (${item.equipment_type})</button>
              <a class="btn" href="offline_checklist.html?${query}">Fill Checklist</a>
              <a class="btn" href="history.html?equipment_class=${encodeURIComponent(item.equipment_class || '')}&equipment_identifier=${encodeURIComponent(item.id || '')}">View Previous</a>
            </li>`;
          })
          .join('');
        return `<details><summary><strong>${unit}</strong> (${items.length})</summary><ul>${itemRows}</ul></details>`;
      }).join('');
      return `<details open><summary><strong>${month}</strong> (${[...byUnit.values()].flat().length})</summary>${unitBlocks}</details>`;
    }).join('') || '<p>No due schedule records found.</p>';

    groupedView.querySelectorAll('.view-due-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = rows.find((row) => String(row.id) === String(btn.dataset.id));
        if (item) showDetail(item);
      });
    });
  }

  document.getElementById('refreshDueBtn').addEventListener('click', render);
  classFilter.addEventListener('change', render);
  typeFilter.addEventListener('input', render);

  render();
}

window.addEventListener('DOMContentLoaded', () => {
  initializeData().then(setupDueSchedulePage);
});
