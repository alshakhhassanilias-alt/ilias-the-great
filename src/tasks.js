// Pure task logic: no DOM, no storage. Easy to test and reuse.

export const PRIORITIES = ['low', 'medium', 'high'];

export function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value);
}

// Local calendar date as YYYY-MM-DD, the same format <input type="date"> uses.
export function toDateKey(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function createTask({ title, priority = 'medium', due = null, now = Date.now(), id } = {}) {
  const trimmed = String(title ?? '').trim();
  if (!trimmed) {
    throw new Error('Task title cannot be empty');
  }
  if (!PRIORITIES.includes(priority)) {
    throw new Error(`Invalid priority: ${priority}`);
  }
  if (due && !isValidDate(due)) {
    throw new Error(`Invalid due date: ${due}`);
  }
  return {
    id: id ?? `${now.toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    title: trimmed,
    priority,
    due: due || null,
    done: false,
    createdAt: now,
    completedAt: null,
  };
}

export function addTask(tasks, input) {
  return [...tasks, createTask(input)];
}

export function toggleTask(tasks, id, now = Date.now()) {
  return tasks.map((t) => {
    if (t.id !== id) return t;
    const done = !t.done;
    return { ...t, done, completedAt: done ? now : null };
  });
}

export function updateTitle(tasks, id, title) {
  const trimmed = String(title ?? '').trim();
  if (!trimmed) {
    throw new Error('Task title cannot be empty');
  }
  return tasks.map((t) => (t.id === id ? { ...t, title: trimmed } : t));
}

export function removeTask(tasks, id) {
  return tasks.filter((t) => t.id !== id);
}

// Puts a deleted task back where it was; does nothing if it is already there.
export function restoreTask(tasks, task, index) {
  if (tasks.some((t) => t.id === task.id)) return tasks;
  const next = [...tasks];
  next.splice(Math.min(index, next.length), 0, task);
  return next;
}

export function isOverdue(task, today = toDateKey()) {
  return !task.done && Boolean(task.due) && task.due < today;
}

export function searchTasks(tasks, query = '') {
  const needle = query.trim().toLowerCase();
  return needle ? tasks.filter((t) => t.title.toLowerCase().includes(needle)) : tasks;
}

export function clearCompleted(tasks) {
  return tasks.filter((t) => !t.done);
}

const PRIORITY_RANK = { high: 0, medium: 1, low: 2 };

export function sortTasks(tasks) {
  return [...tasks].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    if (PRIORITY_RANK[a.priority] !== PRIORITY_RANK[b.priority]) {
      return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
    }
    // Earlier due dates first; tasks without one go last.
    const dueA = a.due || '9999-99-99';
    const dueB = b.due || '9999-99-99';
    if (dueA !== dueB) return dueA < dueB ? -1 : 1;
    return a.createdAt - b.createdAt;
  });
}

export function filterTasks(tasks, filter = 'all') {
  switch (filter) {
    case 'active':
      return tasks.filter((t) => !t.done);
    case 'done':
      return tasks.filter((t) => t.done);
    case 'all':
      return tasks;
    default:
      throw new Error(`Unknown filter: ${filter}`);
  }
}

export function stats(tasks) {
  const total = tasks.length;
  const done = tasks.filter((t) => t.done).length;
  return {
    total,
    done,
    active: total - done,
    percent: total === 0 ? 0 : Math.round((done / total) * 100),
  };
}
