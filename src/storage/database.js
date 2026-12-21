import * as SQLite from 'expo-sqlite';

import { resolvePhotoUri } from './photoStorage';

let db;

export async function initDatabase() {
  if (db) return db;

  db = await SQLite.openDatabaseAsync('posel.db');

  await db.execAsync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS photos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      uri TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
  `);

  await db.runAsync(
    `INSERT OR IGNORE INTO settings (key, value)
     VALUES ('autoSaveToDevice', 'true')`
  );

  return db;
}

export async function getPhotos() {
  const database = await initDatabase();

  const photos = await database.getAllAsync(
    'SELECT * FROM photos ORDER BY created_at DESC'
  );

  return photos.map((photo) => ({
    ...photo,
    uri: resolvePhotoUri(photo.uri),
  }));
}

export async function addPhoto(uri) {
  const database = await initDatabase();

  const result = await database.runAsync(
    'INSERT INTO photos (uri, created_at) VALUES (?, ?)',
    [uri, new Date().toISOString()]
  );

  return result.lastInsertRowId;
}

export async function deletePhoto(id) {
  const database = await initDatabase();

  await database.runAsync(
    'DELETE FROM photos WHERE id = ?',
    [id]
  );
}

export async function getAutoSaveSetting() {
  const database = await initDatabase();

  const result = await database.getFirstAsync(
    'SELECT value FROM settings WHERE key = ?',
    ['autoSaveToDevice']
  );

  return result?.value === 'true';
}

export async function setAutoSaveSetting(enabled) {
  const database = await initDatabase();

  await database.runAsync(
    `INSERT OR REPLACE INTO settings (key, value)
     VALUES ('autoSaveToDevice', ?)`,
    [enabled ? 'true' : 'false']
  );
}