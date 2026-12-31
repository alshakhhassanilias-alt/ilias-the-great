// Pure task logic: no DOM, no storage. Easy to test and reuse.

export const PRIORITIES = ['low', 'medium', 'high'];

export function createTask({ title, priority = 'medium', now = Date.now(), id } = {}) {
  const trimmed = String(title ?? '').trim();
  if (!trimmed) {
    throw new Error('Task title cannot be empty');
  }
  if (!PRIORITIES.includes(priority)) {
    throw new Error(`Invalid priority: ${priority}`);
  }
  return {
    id: id ?? `${now.toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    title: trimmed,
    priority,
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
