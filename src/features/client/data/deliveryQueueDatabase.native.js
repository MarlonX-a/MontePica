import * as SQLite from 'expo-sqlite';

let databasePromise;

function getDatabase() {
  databasePromise ??= SQLite.openDatabaseAsync('montepica-delivery.db')
    .then(async (database) => {
      await database.execAsync(`
        CREATE TABLE IF NOT EXISTS delivery_outbox (
          account_id TEXT PRIMARY KEY NOT NULL,
          operation_key TEXT NOT NULL,
          body TEXT NOT NULL,
          status TEXT NOT NULL,
          message TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS delivery_settings_cache (
          id INTEGER PRIMARY KEY CHECK (id = 1),
          payload TEXT NOT NULL
        );
      `);
      return database;
    })
    .catch((error) => {
      databasePromise = undefined;
      throw error;
    });
  return databasePromise;
}

export async function readOperation(accountId) {
  const database = await getDatabase();
  const row = await database.getFirstAsync(
    'SELECT operation_key AS key, body, status, message FROM delivery_outbox WHERE account_id = ?',
    accountId,
  );
  return row ? { ...row, body: JSON.parse(row.body) } : null;
}

export async function saveOperation(accountId, operation) {
  const database = await getDatabase();
  await database.runAsync(
    `INSERT INTO delivery_outbox (account_id, operation_key, body, status, message)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(account_id) DO UPDATE SET operation_key = excluded.operation_key,
       body = excluded.body, status = excluded.status, message = excluded.message`,
    accountId, operation.key, JSON.stringify(operation.body), operation.status, operation.message || '',
  );
}

export async function removeOperation(accountId, key) {
  const database = await getDatabase();
  await database.runAsync('DELETE FROM delivery_outbox WHERE account_id = ? AND operation_key = ?', accountId, key);
}

export async function readDeliverySettingsCache() {
  const database = await getDatabase();
  const row = await database.getFirstAsync('SELECT payload FROM delivery_settings_cache WHERE id = 1');
  return row ? JSON.parse(row.payload) : null;
}

export async function saveDeliverySettingsCache(settings) {
  const database = await getDatabase();
  await database.runAsync(
    'INSERT INTO delivery_settings_cache (id, payload) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET payload = excluded.payload',
    JSON.stringify(settings),
  );
}
