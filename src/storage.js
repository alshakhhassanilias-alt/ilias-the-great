// Persistence behind a tiny interface so the UI never touches localStorage directly.

export const STORAGE_KEY = 'ilias-the-great:tasks:v1';

export function loadTasks(storage, key = STORAGE_KEY) {
  if (!storage) return [];
  const raw = storage.getItem(key);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isTaskLike) : [];
  } catch {
    return [];
  }
}

export function saveTasks(storage, tasks, key = STORAGE_KEY) {
  if (!storage) return;
  storage.setItem(key, JSON.stringify(tasks));
}

function isTaskLike(value) {
  return (
    value &&
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    typeof value.done === 'boolean'
  );
}
