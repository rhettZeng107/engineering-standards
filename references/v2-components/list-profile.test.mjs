import test from 'node:test';
import assert from 'node:assert/strict';
import { profileKey, readProfile, updateProfile, restoreProfile, pickValues } from './listProfile.mjs';

const key = profileKey('pc', 'alice', 'HQ', '/orders');
test('identity, portal, organization, route and sublist are isolated', () => {
  assert.equal(profileKey('pc', '', 'HQ', '/orders'), '');
  for (const other of [profileKey('pc', 'bob', 'HQ', '/orders'), profileKey('vendor', 'alice', 'HQ', '/orders'),
    profileKey('pc', 'alice', 'branch', '/orders'), profileKey('pc', 'alice', 'HQ', '/quotes'),
    profileKey('pc', 'alice', 'HQ', '/orders', 'lines')]) assert.notEqual(key, other);
});

test('only declared filters are retained, preserving zero, false and date values', () => {
  const values = { id: 0, enabled: false, phone: 'hidden', token: 'secret', rows: [{ id: 3 }],
    when: [new Date(0)], current: 8, unknown: 'ignored', codes: [{ value: 2, label: '配件', extra: 'ignored' }] };
  const form = pickValues(values, Object.keys(values).filter((name) => name !== 'unknown'));
  assert.deepEqual(form, { id: 0, enabled: false, when: [{ $date: new Date(0).toISOString() }], codes: [{ value: 2, label: '配件' }] });
  const data = { query: { form }, columns: { id: { show: false }, missing: { show: true } }, size: 'invalid', pageSize: -3 };
  const columns = [{ key: 'id' }, { dataIndex: 'when' }, { key: 'enabled', search: false }];
  const loaded = restoreProfile(data, columns, (iso) => new Date(iso));
  assert.deepEqual(loaded.form, { id: 0, when: [new Date(0)] });
  assert.deepEqual(loaded.columns, { id: { show: false } });
  assert.equal(loaded.size, undefined);
  assert.equal(loaded.pageSize, undefined);
  assert.deepEqual(restoreProfile(data, columns, undefined, true).form, {});
});

test('reset query, reset layout and reset page keep separate state', () => {
  const db = new Map();
  globalThis.localStorage = { getItem: (k) => db.get(k), setItem: (k, v) => db.set(k, v), removeItem: (k) => db.delete(k) };
  try {
    const query = { form: { status: 'pending' } };
    updateProfile(key, { size: 'small', query });
    updateProfile(key, { query: undefined });
    assert.deepEqual(readProfile(key), { version: 1, size: 'small' });
    updateProfile(key, { query });
    updateProfile(key, { size: undefined });
    assert.deepEqual(readProfile(key).query, query);
    updateProfile(key, { remember: false });
    updateProfile(key, { query, pageSize: 50 });
    assert.equal(readProfile(key).query, undefined);
    updateProfile(key, null);
    assert.equal(db.size, 0);
    db.set(key, '{bad');
    assert.deepEqual(readProfile(key), {});
    db.set(key, '{"version":2}');
    assert.deepEqual(readProfile(key), {});
  } finally {
    delete globalThis.localStorage;
  }
  assert.doesNotThrow(() => updateProfile(key, { size: 'small' }));
});
