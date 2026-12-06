import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getFirstName, getInitials } from './userDisplay.js';

test('getFirstName returns the first trimmed word', () => {
  assert.equal(getFirstName('  María José Pérez '), 'María');
});

test('getFirstName returns an empty string for blank or invalid input', () => {
  assert.equal(getFirstName(''), '');
  assert.equal(getFirstName('   '), '');
  assert.equal(getFirstName(null), '');
  assert.equal(getFirstName(42), '');
});

test('getInitials uses the first letters of up to two words, uppercased', () => {
  assert.equal(getInitials('ana lópez'), 'AL');
  assert.equal(getInitials('María José Pérez'), 'MJ');
});

test('getInitials returns one letter for a single word', () => {
  assert.equal(getInitials('  carlos '), 'C');
});

test('getInitials returns an empty string for blank or invalid input', () => {
  assert.equal(getInitials(''), '');
  assert.equal(getInitials('  '), '');
  assert.equal(getInitials(undefined), '');
  assert.equal(getInitials({}), '');
});
