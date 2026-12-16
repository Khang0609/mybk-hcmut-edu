export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function normalizeText(str) {
  return String(str ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function notify(clazz, msg) {
  const container = document.getElementById('toastContainer');
  const map = {
    success: { cls: 'toast-info', icon: 'fa-check' },
    notice: { cls: 'toast-warning', icon: 'fa-exclamation-triangle' },
    warning: { cls: 'toast-warning', icon: 'fa-exclamation-triangle' },
    error: { cls: 'toast-danger', icon: 'fa-ban' }
  };
  const cfg = map[String(clazz).toLowerCase()] || map.notice;
  const el = document.createElement('div');
  el.className = `toast ${cfg.cls}`;
  el.innerHTML = `<i class="fa ${cfg.icon}"></i><div>${msg}</div>`;
  container.appendChild(el);
  setTimeout(() => el.remove(), clazz.toLowerCase() === 'error' ? 7000 : 4000);
}

export function openModal(id) {
  document.getElementById(id).style.display = 'flex';
}

export function closeModal(id) {
  document.getElementById(id).style.display = 'none';
}
