function setupPhaseDashboard() {
  if (document.body.dataset.page !== 'phase-dashboard') return;

  const dueBody = document.getElementById('dueByEquipmentBody');
  const pendingReviewEl = document.getElementById('pendingReviewCount');
  const observationEl = document.getElementById('observationCount');
  const submissionEl = document.getElementById('submissionCount');

  function render() {
    const metrics = calculatePhaseDashboardMetrics();
    const due = metrics.due_by_equipment || {};

    dueBody.innerHTML = `
      <tr><td>Lifting Equipment</td><td>${due.lifting_equipment || 0}</td></tr>
      <tr><td>Pressure Vessel</td><td>${due.pressure_vessel || 0}</td></tr>
      <tr><td>Steam Trap</td><td>${due.steam_trap || 0}</td></tr>
    `;

    pendingReviewEl.textContent = String(metrics.pending_validation_review || 0);
    observationEl.textContent = String(metrics.with_observation || 0);
    submissionEl.textContent = String(metrics.total_submissions || 0);
  }

  document.getElementById('refreshDashboardBtn').addEventListener('click', render);
  render();
}

window.addEventListener('DOMContentLoaded', () => {
  initializeData().then(setupPhaseDashboard);
});
