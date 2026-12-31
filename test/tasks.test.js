import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  addTask,
  toggleTask,
  updateTitle,
  removeTask,
  clearCompleted,
  sortTasks,
  filterTasks,
  stats,
  restoreTask,
  isOverdue,
  searchTasks,
  toDateKey,
} from '../src/tasks.js';
import { loadTasks, saveTasks } from '../src/storage.js';

test('addTask trims the title and defaults priority to medium', () => {
  const tasks = addTask([], { title: '  Write report  ', now: 1000 });
  assert.equal(tasks.length, 1);
  assert.equal(tasks[0].title, 'Write report');
  assert.equal(tasks[0].priority, 'medium');
  assert.equal(tasks[0].done, false);
});

test('addTask rejects empty titles and bad priorities', () => {
  assert.throws(() => addTask([], { title: '   ' }), /cannot be empty/);
  assert.throws(() => addTask([], { title: 'x', priority: 'urgent' }), /Invalid priority/);
});

test('toggleTask flips done and records completion time', () => {
  let tasks = addTask([], { title: 'a', id: 't1', now: 1 });
  tasks = toggleTask(tasks, 't1', 500);
  assert.equal(tasks[0].done, true);
  assert.equal(tasks[0].completedAt, 500);
  tasks = toggleTask(tasks, 't1', 600);
  assert.equal(tasks[0].done, false);
  assert.equal(tasks[0].completedAt, null);
});

test('updateTitle changes the title and rejects blanks', () => {
  const tasks = addTask([], { title: 'old', id: 't1' });
  assert.equal(updateTitle(tasks, 't1', ' new ')[0].title, 'new');
  assert.throws(() => updateTitle(tasks, 't1', ''), /cannot be empty/);
});

test('removeTask and clearCompleted', () => {
  let tasks = addTask([], { title: 'a', id: 't1' });
  tasks = addTask(tasks, { title: 'b', id: 't2' });
  tasks = toggleTask(tasks, 't1');
  assert.equal(clearCompleted(tasks).length, 1);
  assert.equal(removeTask(tasks, 't2').length, 1);
});

test('sortTasks: open before done, high priority first, then oldest first', () => {
  const tasks = [
    { id: 'a', title: 'a', priority: 'low', done: false, createdAt: 1 },
    { id: 'b', title: 'b', priority: 'high', done: false, createdAt: 3 },
    { id: 'c', title: 'c', priority: 'high', done: false, createdAt: 2 },
    { id: 'd', title: 'd', priority: 'high', done: true, createdAt: 0 },
  ];
  assert.deepEqual(sortTasks(tasks).map((t) => t.id), ['c', 'b', 'a', 'd']);
});

test('filterTasks supports all, active, done and rejects unknown filters', () => {
  const tasks = toggleTask(
    [addTask([], { title: 'a', id: '1' })[0], addTask([], { title: 'b', id: '2' })[0]],
    '1',
  );
  assert.equal(filterTasks(tasks, 'all').length, 2);
  assert.deepEqual(filterTasks(tasks, 'active').map((t) => t.id), ['2']);
  assert.deepEqual(filterTasks(tasks, 'done').map((t) => t.id), ['1']);
  assert.throws(() => filterTasks(tasks, 'nope'), /Unknown filter/);
});

test('stats computes totals and percent done', () => {
  assert.deepEqual(stats([]), { total: 0, done: 0, active: 0, percent: 0 });
  const tasks = toggleTask(
    [addTask([], { title: 'a', id: '1' })[0], addTask([], { title: 'b', id: '2' })[0], addTask([], { title: 'c', id: '3' })[0]],
    '1',
  );
  assert.deepEqual(stats(tasks), { total: 3, done: 1, active: 2, percent: 33 });
});

test('save and load round-trip through a storage-like object', () => {
  const memory = new Map();
  const storage = {
    getItem: (k) => (memory.has(k) ? memory.get(k) : null),
    setItem: (k, v) => memory.set(k, String(v)),
  };
  const tasks = addTask([], { title: 'persist me', id: 'p1' });
  saveTasks(storage, tasks, 'k');
  assert.deepEqual(loadTasks(storage, 'k'), tasks);
});

test('loadTasks survives corrupt data and drops malformed entries', () => {
  const storage = { getItem: () => '{not json', setItem() {} };
  assert.deepEqual(loadTasks(storage, 'k'), []);
  const mixed = {
    getItem: () => JSON.stringify([{ id: 'ok', title: 'fine', done: false }, { nope: true }]),
    setItem() {},
  };
  assert.equal(loadTasks(mixed, 'k').length, 1);
  assert.deepEqual(loadTasks(undefined, 'k'), []);
});

test('due dates are optional and validated', () => {
  assert.equal(addTask([], { title: 'a' })[0].due, null);
  assert.equal(addTask([], { title: 'a', due: '2027-02-28' })[0].due, '2027-02-28');
  assert.throws(() => addTask([], { title: 'a', due: '2027-02-30' }), /Invalid due date/);
  assert.throws(() => addTask([], { title: 'a', due: 'tomorrow' }), /Invalid due date/);
});

test('isOverdue: only open tasks with a due date before today', () => {
  const task = addTask([], { title: 'a', due: '2027-01-01' })[0];
  assert.equal(isOverdue(task, '2027-01-02'), true);
  assert.equal(isOverdue(task, '2027-01-01'), false);
  assert.equal(isOverdue({ ...task, done: true }, '2027-01-02'), false);
  assert.equal(isOverdue({ ...task, due: null }, '2027-01-02'), false);
  assert.equal(toDateKey(new Date(2027, 0, 5)), '2027-01-05');
});

test('sortTasks puts earlier due dates first within a priority', () => {
  const base = { priority: 'medium', done: false, createdAt: 1 };
  const sorted = sortTasks([
    { ...base, id: 'none' },
    { ...base, id: 'late', due: '2027-03-01' },
    { ...base, id: 'soon', due: '2027-01-01' },
  ]);
  assert.deepEqual(sorted.map((t) => t.id), ['soon', 'late', 'none']);
});

test('searchTasks matches titles case-insensitively', () => {
  const tasks = addTask(addTask([], { title: 'Buy Milk' }), { title: 'Call mum' });
  assert.equal(searchTasks(tasks, '  milk ').length, 1);
  assert.equal(searchTasks(tasks, '').length, 2);
});

test('restoreTask puts a deleted task back once, at its old position', () => {
  let tasks = [];
  for (const id of ['1', '2', '3']) tasks = addTask(tasks, { title: id, id });
  const restored = restoreTask(removeTask(tasks, '2'), tasks[1], 1);
  assert.deepEqual(restored.map((t) => t.id), ['1', '2', '3']);
  assert.equal(restoreTask(restored, tasks[1], 1).length, 3);
});
