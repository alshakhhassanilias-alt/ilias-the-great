import {
  addTask,
  toggleTask,
  updateTitle,
  removeTask,
  clearCompleted,
  restoreTask,
  isOverdue,
  searchTasks,
  sortTasks,
  filterTasks,
  stats,
} from './src/tasks.js';
import { loadTasks, saveTasks } from './src/storage.js';

const storage = window.localStorage;
let tasks = loadTasks(storage);
let filter = 'all';
let query = '';
let lastDeleted = null;
let toastTimer;

const els = {
  form: document.getElementById('add-form'),
  title: document.getElementById('new-title'),
  priority: document.getElementById('new-priority'),
  due: document.getElementById('new-due'),
  search: document.getElementById('search'),
  toast: document.getElementById('toast'),
  toastText: document.getElementById('toast-text'),
  undo: document.getElementById('undo'),
  list: document.getElementById('task-list'),
  empty: document.getElementById('empty-state'),
  progressText: document.getElementById('progress-text'),
  progressBar: document.getElementById('progress-bar'),
  clearDone: document.getElementById('clear-done'),
  filters: document.querySelectorAll('[data-filter]'),
};

function commit(next) {
  tasks = next;
  saveTasks(storage, tasks);
  render();
}

function render() {
  const visible = sortTasks(searchTasks(filterTasks(tasks, filter), query));
  const s = stats(tasks);

  els.list.replaceChildren(...visible.map(renderTask));
  els.empty.hidden = visible.length > 0;
  els.empty.textContent =
    tasks.length === 0 ? 'Nothing here. Add something above.' : 'No tasks match this view.';
  els.progressText.textContent =
    s.total === 0 ? 'No tasks yet' : `${s.done} of ${s.total} done · ${s.active} open`;
  els.progressBar.style.width = `${s.percent}%`;
  els.clearDone.disabled = s.done === 0;

  els.filters.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.filter === filter);
  });
}

function renderTask(task) {
  const li = document.createElement('li');
  li.className = `task${task.done ? ' done' : ''}`;
  li.dataset.id = task.id;
  li.tabIndex = -1;

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.checked = task.done;
  checkbox.setAttribute('aria-label', `Mark "${task.title}" as ${task.done ? 'open' : 'done'}`);
  checkbox.addEventListener('change', () => commit(toggleTask(tasks, task.id)));

  const title = document.createElement('span');
  title.className = 'title';
  title.textContent = task.title;
  title.title = 'Double-click to edit';
  title.addEventListener('dblclick', () => startEdit(li, task));

  const badge = document.createElement('span');
  badge.className = `badge priority-${task.priority}`;
  badge.textContent = task.priority;

  const del = document.createElement('button');
  del.type = 'button';
  del.className = 'delete';
  del.textContent = '×';
  del.setAttribute('aria-label', `Delete "${task.title}"`);
  del.addEventListener('click', () => deleteTask(task.id));

  li.append(checkbox, title);
  if (task.due) {
    const due = document.createElement('span');
    const overdue = isOverdue(task);
    due.className = `due${overdue ? ' overdue' : ''}`;
    due.textContent = `${overdue ? 'overdue' : 'due'} ${task.due}`;
    li.append(due);
  }
  li.append(badge, del);
  return li;
}

function deleteTask(id) {
  const index = tasks.findIndex((t) => t.id === id);
  if (index === -1) return;
  lastDeleted = { task: tasks[index], index };
  commit(removeTask(tasks, id));
  els.toastText.textContent = 'Task deleted';
  els.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(forgetDeleted, 5000);
}

function forgetDeleted() {
  clearTimeout(toastTimer);
  lastDeleted = null;
  els.toast.hidden = true;
}

function undoDelete() {
  if (!lastDeleted) return;
  const { task, index } = lastDeleted;
  forgetDeleted();
  commit(restoreTask(tasks, task, index));
}

function rows() {
  return [...els.list.querySelectorAll('.task')];
}

function focusRow(index) {
  const all = rows();
  if (all.length) all[Math.max(0, Math.min(index, all.length - 1))].focus();
}

function startEdit(li, task) {
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'title-edit';
  input.value = task.title;
  input.maxLength = 200;

  let finished = false;
  const finish = (save) => {
    if (finished) return;
    finished = true;
    const value = input.value.trim();
    if (save && value && value !== task.title) {
      commit(updateTitle(tasks, task.id, value));
    } else {
      render();
    }
  };

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') finish(true);
    if (e.key === 'Escape') finish(false);
  });
  input.addEventListener('blur', () => finish(true));

  li.querySelector('.title').replaceWith(input);
  input.focus();
  input.select();
}

els.form.addEventListener('submit', (e) => {
  e.preventDefault();
  try {
    commit(
      addTask(tasks, {
        title: els.title.value,
        priority: els.priority.value,
        due: els.due.value || null,
      }),
    );
    els.title.value = '';
    els.due.value = '';
    els.title.focus();
  } catch (err) {
    els.title.setCustomValidity(err.message);
    els.title.reportValidity();
    els.title.setCustomValidity('');
  }
});

els.filters.forEach((btn) => {
  btn.addEventListener('click', () => {
    filter = btn.dataset.filter;
    render();
  });
});

els.clearDone.addEventListener('click', () => commit(clearCompleted(tasks)));
els.undo.addEventListener('click', undoDelete);
els.search.addEventListener('input', () => {
  query = els.search.value;
  render();
});

document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  // Don't steal keystrokes while someone is typing or choosing a value.
  if (e.target.matches('input:not([type="checkbox"]), select, textarea')) {
    if (e.key === 'Escape') e.target.blur();
    return;
  }

  const row = e.target.closest('.task');
  const index = rows().indexOf(row);
  const id = row?.dataset.id;

  if (e.key === '/') els.search.focus();
  else if (e.key === 'n') els.title.focus();
  else if (e.key === 'j') focusRow(index + 1);
  else if (e.key === 'k') focusRow(index === -1 ? 0 : index - 1);
  else if (e.key === 'u') undoDelete();
  else if (e.key === 'x' && id) {
    commit(toggleTask(tasks, id));
    // Toggling re-sorts the list; keep the cursor at the same position.
    focusRow(index);
  } else if (e.key === 'd' && id) {
    deleteTask(id);
    focusRow(index);
  } else return;

  e.preventDefault();
});

render();
