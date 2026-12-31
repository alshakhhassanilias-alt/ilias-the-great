import {
  addTask,
  toggleTask,
  updateTitle,
  removeTask,
  clearCompleted,
  sortTasks,
  filterTasks,
  stats,
} from './src/tasks.js';
import { loadTasks, saveTasks } from './src/storage.js';

const storage = window.localStorage;
let tasks = loadTasks(storage);
let filter = 'all';

const els = {
  form: document.getElementById('add-form'),
  title: document.getElementById('new-title'),
  priority: document.getElementById('new-priority'),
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
  const visible = sortTasks(filterTasks(tasks, filter));
  const s = stats(tasks);

  els.list.replaceChildren(...visible.map(renderTask));
  els.empty.hidden = visible.length > 0;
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
  del.addEventListener('click', () => commit(removeTask(tasks, task.id)));

  li.append(checkbox, title, badge, del);
  return li;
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
    commit(addTask(tasks, { title: els.title.value, priority: els.priority.value }));
    els.title.value = '';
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

render();
