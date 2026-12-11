import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveApiBaseUrl } from './apiBaseUrl.js';

test('uses the dev server machine as API host during development', () => {
  const url = resolveApiBaseUrl({
    isDevelopment: true,
    devServerHost: '192.168.1.5:8081',
    configuredUrl: 'http://10.0.0.9:3000/api/v1',
  });
  assert.equal(url, 'http://192.168.1.5:3000/api/v1');
});

test('uses IPv4 loopback when the app is served from localhost', () => {
  const url = resolveApiBaseUrl({
    isDevelopment: true,
    devServerHost: 'localhost:8081',
  });
  assert.equal(url, 'http://127.0.0.1:3000/api/v1');
});

test('accepts a dev server host without port', () => {
  const url = resolveApiBaseUrl({
    isDevelopment: true,
    devServerHost: '192.168.1.5',
  });
  assert.equal(url, 'http://192.168.1.5:3000/api/v1');
});

test('falls back to the configured URL when there is no dev server host', () => {
  const url = resolveApiBaseUrl({
    isDevelopment: true,
    devServerHost: undefined,
    configuredUrl: 'https://api.montepica.ec/api/v1',
  });
  assert.equal(url, 'https://api.montepica.ec/api/v1');
});

test('ignores the dev server host outside development', () => {
  const url = resolveApiBaseUrl({
    isDevelopment: false,
    devServerHost: 'app.montepica.ec',
    configuredUrl: 'https://api.montepica.ec/api/v1',
  });
  assert.equal(url, 'https://api.montepica.ec/api/v1');
});

test('returns undefined when nothing identifies the API', () => {
  assert.equal(resolveApiBaseUrl({ isDevelopment: false }), undefined);
});
