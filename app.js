'use strict';

const API_BASE_URL = 'http://localhost:8000';

// ── State ─────────────────────────────────────────────────────────────────────

let tasks = [];
let currentFilter = 'all';
let nextTempId = -1;

// ── Pure Utility Functions ────────────────────────────────────────────────────

function filterTasks(taskList, filter) {
  if (filter === 'completed') return taskList.filter(function(t) { return t.completed; });
  if (filter === 'pending')   return taskList.filter(function(t) { return !t.completed; });
  return taskList.slice();
}

function validateTaskTitle(title) {
  return typeof title === 'string' && title.trim().length > 0 && title.trim().length <= 200;
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  var d = new Date(dateStr);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function getTaskStats(taskList) {
  var total = taskList.length;
  var completed = taskList.filter(function(t) { return t.completed; }).length;
  return { total: total, completed: completed, pending: total - completed };
}

function sortTasksByDate(taskList) {
  return taskList.slice().sort(function(a, b) {
    var da = new Date(a.created_at || 0).getTime();
    var db = new Date(b.created_at || 0).getTime();
    return db - da;
  });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function buildTaskPayload(title, description, completed) {
  return {
    title: String(title).trim(),
    description: description ? String(description).trim() : '',
    completed: Boolean(completed),
  };
}

function computeEmptyMessage(filter) {
  if (filter === 'completed') return 'No completed tasks yet.';
  if (filter === 'pending')   return 'All caught up! No pending tasks.';
  return 'No tasks yet. Add one above!';
}

// ── API Layer ─────────────────────────────────────────────────────────────────

async function apiFetch(path, options) {
  options = options || {};
  var url = API_BASE_URL + path;
  var headers = Object.assign({ 'Content-Type': 'application/json' }, options.headers || {});
  var response = await fetch(url, Object.assign({}, options, { headers: headers }));
  if (!response.ok) {
    var body;
    try { body = await response.json(); } catch (_) { body = {}; }
    throw new Error((body && body.detail) || ('Request failed with status ' + response.status));
  }
  if (response.status === 204) return null;
  return response.json();
}

async function apiFetchTasks() {
  return apiFetch('/tasks');
}

async function apiCreateTask(title, description) {
  return apiFetch('/tasks', {
    method: 'POST',
    body: JSON.stringify(buildTaskPayload(title, description, false)),
  });
}

async function apiUpdateTask(id, data) {
  return apiFetch('/tasks/' + id, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

async function apiDeleteTask(id) {
  return apiFetch('/tasks/' + id, { method: 'DELETE' });
}

// ── UI Helpers ────────────────────────────────────────────────────────────────

function showLoading() {
  getElementById('loading-indicator').classList.remove('hidden');
}

function hideLoading() {
  getElementById('loading-indicator').classList.add('hidden');
}

function showError(message) {
  var el = getElementById('error-message');
  el.textContent = message;
  el.classList.remove('hidden');
  setTimeout(function() { el.classList.add('hidden'); }, 5000);
}

function updateStats() {
  var stats = getTaskStats(tasks);
  var el = getElementById('task-stats');
  if (el) el.textContent = stats.completed + ' / ' + stats.total + ' completed';
}

function getElementById(id) {
  return document.getElementById(id);
}

function setFilter(filter) {
  currentFilter = filter;
  document.querySelectorAll('.filter-btn').forEach(function(btn) {
    btn.classList.toggle('active', btn.dataset.filter === filter);
  });
  renderTasks();
  updateStats();
}

// ── Rendering ─────────────────────────────────────────────────────────────────

function renderTasks() {
  var list = getElementById('task-list');
  var emptyState = getElementById('empty-state');
  var emptyText = getElementById('empty-state-text');
  if (!list) return;

  var filtered = filterTasks(tasks, currentFilter);
  var sorted = sortTasksByDate(filtered);

  list.innerHTML = '';

  if (sorted.length === 0) {
    emptyState.classList.remove('hidden');
    if (emptyText) emptyText.textContent = computeEmptyMessage(currentFilter);
    return;
  }

  emptyState.classList.add('hidden');
  sorted.forEach(function(task) {
    list.appendChild(createTaskElement(task));
  });
}

function createTaskElement(task) {
  var li = document.createElement('li');
  li.className = 'task-item' +
    (task.completed ? ' completed' : '') +
    (task._optimistic ? ' optimistic' : '');
  li.dataset.id = task.id;

  var descHtml = task.description
    ? '<span class="task-description">' + escapeHtml(task.description) + '</span>'
    : '';
  var dateHtml = task.created_at
    ? '<span class="task-date">' + escapeHtml(formatDate(task.created_at)) + '</span>'
    : '';

  li.innerHTML =
    '<div class="task-checkbox-wrapper">' +
      '<input type="checkbox" class="task-checkbox"' + (task.completed ? ' checked' : '') +
        ' aria-label="Toggle task completion" />' +
    '</div>' +
    '<div class="task-body">' +
      '<span class="task-title">' + escapeHtml(task.title) + '</span>' +
      descHtml +
      dateHtml +
    '</div>' +
    '<div class="task-actions">' +
      '<button class="btn-edit" aria-label="Edit task">Edit</button>' +
      '<button class="btn-delete" aria-label="Delete task">Delete</button>' +
    '</div>';

  li.querySelector('.task-checkbox').addEventListener('change', function() {
    handleToggle(task.id);
  });
  li.querySelector('.btn-edit').addEventListener('click', function() {
    openEditModal(task);
  });
  li.querySelector('.btn-delete').addEventListener('click', function() {
    handleDelete(task.id);
  });

  return li;
}

// ── Modal ─────────────────────────────────────────────────────────────────────

function openEditModal(task) {
  getElementById('edit-task-id').value = task.id;
  getElementById('edit-task-title').value = task.title;
  getElementById('edit-task-description').value = task.description || '';
  getElementById('edit-modal').classList.remove('hidden');
  getElementById('edit-task-title').focus();
}

function closeEditModal() {
  getElementById('edit-modal').classList.add('hidden');
  getElementById('edit-task-form').reset();
}

// ── CRUD Handlers with Optimistic UI ─────────────────────────────────────────

async function handleCreate(title, description) {
  if (!validateTaskTitle(title)) return;

  var tempId = nextTempId--;
  var optimisticTask = {
    id: tempId,
    title: title.trim(),
    description: description ? description.trim() : '',
    completed: false,
    created_at: new Date().toISOString(),
    _optimistic: true,
  };

  tasks = [optimisticTask].concat(tasks);
  renderTasks();
  updateStats();

  try {
    var created = await apiCreateTask(title.trim(), description ? description.trim() : '');
    tasks = tasks.map(function(t) {
      return t.id === tempId ? Object.assign({}, created, { _optimistic: false }) : t;
    });
  } catch (err) {
    tasks = tasks.filter(function(t) { return t.id !== tempId; });
    showError('Failed to create task: ' + err.message);
  }

  renderTasks();
  updateStats();
}

async function handleDelete(id) {
  var snapshot = tasks.slice();
  tasks = tasks.filter(function(t) { return t.id !== id; });
  renderTasks();
  updateStats();

  try {
    await apiDeleteTask(id);
  } catch (err) {
    tasks = snapshot;
    renderTasks();
    updateStats();
    showError('Failed to delete task: ' + err.message);
  }
}

async function handleToggle(id) {
  var task = tasks.find(function(t) { return t.id === id; });
  if (!task) return;

  var snapshot = tasks.slice();
  var newCompleted = !task.completed;

  tasks = tasks.map(function(t) {
    return t.id === id ? Object.assign({}, t, { completed: newCompleted }) : t;
  });
  renderTasks();
  updateStats();

  try {
    var updated = await apiUpdateTask(id, buildTaskPayload(task.title, task.description, newCompleted));
    tasks = tasks.map(function(t) {
      return t.id === id ? Object.assign({}, updated, { _optimistic: false }) : t;
    });
  } catch (err) {
    tasks = snapshot;
    renderTasks();
    updateStats();
    showError('Failed to toggle task: ' + err.message);
  }
}

async function handleUpdate(id, title, description) {
  if (!validateTaskTitle(title)) return;

  var snapshot = tasks.slice();
  var existing = tasks.find(function(t) { return t.id === id; });

  tasks = tasks.map(function(t) {
    return t.id === id
      ? Object.assign({}, t, { title: title.trim(), description: description ? description.trim() : '' })
      : t;
  });

  closeEditModal();
  renderTasks();
  updateStats();

  try {
    var updated = await apiUpdateTask(id, buildTaskPayload(
      title.trim(),
      description ? description.trim() : '',
      existing ? existing.completed : false
    ));
    tasks = tasks.map(function(t) {
      return t.id === id ? Object.assign({}, updated, { _optimistic: false }) : t;
    });
  } catch (err) {
    tasks = snapshot;
    renderTasks();
    updateStats();
    showError('Failed to update task: ' + err.message);
  }
}

async function handleClearCompleted() {
  var completed = tasks.filter(function(t) { return t.completed; });
  if (completed.length === 0) return;

  var snapshot = tasks.slice();
  tasks = tasks.filter(function(t) { return !t.completed; });
  renderTasks();
  updateStats();

  try {
    await Promise.all(completed.map(function(t) { return apiDeleteTask(t.id); }));
  } catch (err) {
    tasks = snapshot;
    renderTasks();
    updateStats();
    showError('Failed to clear completed tasks: ' + err.message);
  }
}

// ── Initialisation ────────────────────────────────────────────────────────────

async function loadTasks() {
  showLoading();
  try {
    var data = await apiFetchTasks();
    tasks = Array.isArray(data) ? data : [];
    renderTasks();
    updateStats();
  } catch (err) {
    showError('Failed to load tasks: ' + err.message);
  } finally {
    hideLoading();
  }
}

function init() {
  getElementById('add-task-form').addEventListener('submit', async function(e) {
    e.preventDefault();
    var title = getElementById('task-title').value;
    var description = getElementById('task-description').value;
    await handleCreate(title, description);
    e.target.reset();
    getElementById('task-title').focus();
  });

  getElementById('edit-task-form').addEventListener('submit', async function(e) {
    e.preventDefault();
    var id = parseInt(getElementById('edit-task-id').value, 10);
    var title = getElementById('edit-task-title').value;
    var description = getElementById('edit-task-description').value;
    await handleUpdate(id, title, description);
  });

  getElementById('cancel-edit-btn').addEventListener('click', closeEditModal);
  getElementById('modal-close-btn').addEventListener('click', closeEditModal);

  getElementById('edit-modal').addEventListener('click', function(e) {
    if (e.target === getElementById('edit-modal')) closeEditModal();
  });

  getElementById('clear-completed-btn').addEventListener('click', function() {
    handleClearCompleted();
  });

  document.querySelectorAll('.filter-btn').forEach(function(btn) {
    btn.addEventListener('click', function() { setFilter(btn.dataset.filter); });
  });

  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') closeEditModal();
  });

  loadTasks();
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
}

module.exports = {
  filterTasks,
  validateTaskTitle,
  formatDate,
  getTaskStats,
  sortTasksByDate,
  escapeHtml,
  buildTaskPayload,
  computeEmptyMessage,
};
