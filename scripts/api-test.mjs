/**
 * End-to-end API smoke test for the MERN Task Manager.
 * Usage: node scripts/api-test.mjs [baseUrl]
 * Requires the API server (and MongoDB) to be running.
 */
const BASE = (process.argv[2] || process.env.API_URL || 'http://127.0.0.1:5000').replace(/\/$/, '');

let passed = 0;
let failed = 0;

async function call(method, path, body, rawBody) {
  const opts = { method, headers: {} };
  if (body !== undefined) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }
  if (rawBody !== undefined) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = rawBody;
  }
  const res = await fetch(`${BASE}${path}`, opts);
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  return { status: res.status, data };
}

function check(name, condition, detail = '') {
  if (condition) {
    passed++;
    console.log(`  PASS  ${name}`);
  } else {
    failed++;
    console.log(`  FAIL  ${name}${detail ? ` -- ${detail}` : ''}`);
  }
}

console.log(`Running API smoke tests against ${BASE}\n`);

// 1. Health
{
  const r = await call('GET', '/api/health');
  check('GET /api/health returns 200 ok', r.status === 200 && r.data?.status === 'ok', `status=${r.status}`);
}

// 2. List empty/existing
{
  const r = await call('GET', '/api/tasks');
  check('GET /api/tasks returns 200 with an array', r.status === 200 && Array.isArray(r.data), `status=${r.status}`);
}

// 3. Create valid task
let created;
{
  const r = await call('POST', '/api/tasks', {
    title: 'Smoke test task',
    description: 'Created by scripts/api-test.mjs',
    priority: 'high',
  });
  created = r.data;
  check('POST /api/tasks creates a task (201)', r.status === 201 && !!created?.id, `status=${r.status} body=${JSON.stringify(r.data)}`);
  check('Created task has expected fields', created?.title === 'Smoke test task' && created?.priority === 'high' && created?.completed === false && !!created?.createdAt);
}

// 4. Validation: missing title
{
  const r = await call('POST', '/api/tasks', { description: 'no title here' });
  check('POST /api/tasks without title is rejected (400)', r.status === 400 && /title/i.test(r.data?.errors?.join(' ') || r.data?.message || ''), `status=${r.status} body=${JSON.stringify(r.data)}`);
}

// 5. Validation: bad priority
{
  const r = await call('POST', '/api/tasks', { title: 'Bad priority', priority: 'urgent' });
  check('POST /api/tasks with invalid priority is rejected (400)', r.status === 400, `status=${r.status}`);
}

// 6. Malformed JSON
{
  const r = await call('POST', '/api/tasks', undefined, '{"title": "broken"');
  check('Malformed JSON body is rejected (400)', r.status === 400, `status=${r.status}`);
}

// 7. Get by id
{
  const r = await call('GET', `/api/tasks/${created.id}`);
  check('GET /api/tasks/:id returns the task', r.status === 200 && r.data?.id === created.id, `status=${r.status}`);
}

// 8. Update (PUT)
{
  const r = await call('PUT', `/api/tasks/${created.id}`, { title: 'Smoke test task (updated)', priority: 'low' });
  check('PUT /api/tasks/:id updates the task', r.status === 200 && r.data?.title === 'Smoke test task (updated)' && r.data?.priority === 'low', `status=${r.status}`);
}

// 9. Update validation
{
  const r = await call('PUT', `/api/tasks/${created.id}`, { title: '' });
  check('PUT /api/tasks/:id rejects empty title (400)', r.status === 400, `status=${r.status}`);
}

// 10. Toggle (PATCH)
{
  const r = await call('PATCH', `/api/tasks/${created.id}/toggle`);
  check('PATCH /api/tasks/:id/toggle flips completed to true', r.status === 200 && r.data?.completed === true, `status=${r.status}`);
  const r2 = await call('PATCH', `/api/tasks/${created.id}/toggle`);
  check('PATCH /api/tasks/:id/toggle flips completed back to false', r2.status === 200 && r2.data?.completed === false, `status=${r2.status}`);
}

// 11. Filtering
{
  await call('PATCH', `/api/tasks/${created.id}/toggle`);
  const done = await call('GET', '/api/tasks?completed=true');
  const active = await call('GET', '/api/tasks?completed=false');
  const high = await call('GET', '/api/tasks?priority=high');
  check('GET /api/tasks?completed=true filters correctly', done.status === 200 && done.data.every((t) => t.completed === true) && done.data.some((t) => t.id === created.id), `status=${done.status}`);
  check('GET /api/tasks?completed=false filters correctly', active.status === 200 && active.data.every((t) => t.completed === false) && !active.data.some((t) => t.id === created.id), `status=${active.status}`);
  check('GET /api/tasks?priority=high filters correctly', high.status === 200 && high.data.every((t) => t.priority === 'high'), `status=${high.status}`);
  await call('PATCH', `/api/tasks/${created.id}/toggle`);
}

// 12. Error cases
{
  const badId = await call('GET', '/api/tasks/not-a-valid-id');
  check('GET /api/tasks/not-a-valid-id returns 400', badId.status === 400, `status=${badId.status}`);
  const missing = await call('GET', '/api/tasks/64b7f0c2a1b2c3d4e5f60718');
  check('GET missing task returns 404', missing.status === 404, `status=${missing.status}`);
  const unknown = await call('GET', '/api/does-not-exist');
  check('Unknown route returns 404', unknown.status === 404, `status=${unknown.status}`);
}

// 13. Delete
{
  const del = await call('DELETE', `/api/tasks/${created.id}`);
  check('DELETE /api/tasks/:id returns 204', del.status === 204, `status=${del.status}`);
  const gone = await call('GET', `/api/tasks/${created.id}`);
  check('Deleted task is no longer found (404)', gone.status === 404, `status=${gone.status}`);
  const delAgain = await call('DELETE', `/api/tasks/${created.id}`);
  check('Deleting a missing task returns 404', delAgain.status === 404, `status=${delAgain.status}`);
}

console.log(`\nResult: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
