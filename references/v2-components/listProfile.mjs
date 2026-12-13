const excluded = /password|passwd|secret|token|credential|authcode|phone|mobile|tel(ephone)?$|email|contact|address|idcard|identityno|bank|attachment|upload|身份证|手机|电话|邮箱|联系人|账号|密码|住址|^(__proto__|constructor|prototype|current|pageSize|_timestamp)$/i;
const validKey = (key) => typeof key === 'string' && !!key && key.length <= 128 && !excluded.test(key);
export const active = (v) => v != null && v !== '' && (!Array.isArray(v) || v.some(active));
export const columnKey = (column) => String(column.key ?? column.dataIndex ?? '');

export function profileKey(app, person, org, path, table = 'main') {
  if (!app || !person || !org || !path || !table) return '';
  return ['ui-v2:list:1', ...[app, person, org, path, table].map(encodeURIComponent)].join(':');
}

export function readProfile(key) {
  try {
    const raw = key && localStorage.getItem(key);
    const data = raw && raw.length < 65536 && JSON.parse(raw);
    return data?.version === 1 ? data : {};
  } catch {
    return {};
  }
}

export function updateProfile(key, patch) {
  if (!key) return;
  try {
    if (patch === null) {
      localStorage.removeItem(key);
      return;
    }
    const data = { ...readProfile(key), ...patch, version: 1 };
    if (data.remember === false) delete data.query;
    const raw = JSON.stringify(data);
    if (raw.length < 65536) localStorage.setItem(key, raw);
  } catch {
    // 浏览器禁用存储或空间不足时保留当前会话的列表操作。
  }
}

function clean(value, date, depth = 0) {
  if (depth > 3) return undefined;
  if (Array.isArray(value)) {
    if (value.length > 100) return undefined;
    const items = value.map((v) => clean(v, date, depth + 1));
    return items.every((v) => v !== undefined) ? items : undefined;
  }
  if (value && typeof value === 'object') {
    if (['string', 'number'].includes(typeof value.value)) {
      const id = clean(value.value, date, depth + 1);
      if (id === undefined) return undefined;
      const label = typeof value.label === 'string' ? clean(value.label, date, depth + 1) : undefined;
      return { value: id, label };
    }
    if (date && typeof value.$date === 'string') return date(value.$date);
    if (typeof value.toISOString === 'function' && Number.isFinite(+value)) return { $date: value.toISOString() };
    return undefined;
  }
  if (typeof value === 'string' && value.length <= 512 && !/^(?:data:|bearer |eyJ[\w-]+\.)/i.test(value)) return value;
  if (typeof value === 'boolean' || Number.isFinite(value)) return value;
  return undefined;
}

// 只接受仍在列表字段清单中的值，禁止整个表单、业务请求或返回行写入偏好。
export function pickValues(source, keys, date) {
  const output = {};
  for (const key of keys) {
    if (!validKey(key)) continue;
    if (!Object.hasOwn(source ?? {}, key)) continue;
    const value = clean(source[key], date);
    if (active(value)) output[key] = value;
  }
  return output;
}

export function layoutColumns(source, columns) {
  const output = {};
  for (const column of columns) {
    const key = columnKey(column);
    const value = source?.[key];
    if (!validKey(key) || !value || typeof value !== 'object' || column.disable) continue;
    const item = {};
    if (typeof value.show === 'boolean') item.show = value.show;
    if (Number.isInteger(value.order) && value.order >= 0) item.order = value.order;
    if (['left', 'right', false].includes(value.fixed)) item.fixed = value.fixed;
    output[key] = item;
  }
  return output;
}

export function restoreProfile(data, columns, date, explicit = false, external = []) {
  const query = !explicit && data.remember !== false ? data.query : undefined;
  const fields = columns.filter((c) => c.search !== false && !c.hideInSearch && c.valueType !== 'password'
    && c.profile !== false && !excluded.test(String(c.title ?? '')) && !excluded.test(String(c.dataIndex ?? '')));
  const names = fields.map(columnKey);
  const headers = columns.filter((c) => (c.filters || c.filterDropdown) && c.filteredValue === undefined && c.profile !== false).map(columnKey);
  const layout = layoutColumns(data.columns, columns);
  const sort = Object.fromEntries(columns.filter((c) => c.sorter && ['ascend', 'descend'].includes(data.sort?.[columnKey(c)]))
    .map((c) => [columnKey(c), data.sort[columnKey(c)]]));
  return {
    names, headers, sort,
    columns: Object.keys(layout).length ? layout : undefined,
    size: ['large', 'middle', 'small'].includes(data.size) ? data.size : undefined,
    pageSize: Number.isInteger(data.pageSize) && data.pageSize > 0 && data.pageSize <= 1000 ? data.pageSize : undefined,
    remember: data.remember !== false,
    form: pickValues(query?.form, names, date),
    filters: Object.fromEntries(Object.entries(pickValues(query?.filters, headers, date)).filter(([, v]) => Array.isArray(v))),
    external: pickValues(query?.external, external, date),
  };
}
