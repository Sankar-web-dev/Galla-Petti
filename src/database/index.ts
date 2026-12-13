import * as SQLite from 'expo-sqlite';
import { drizzle } from 'drizzle-orm/expo-sqlite';
import * as schema from './schema';

export const DATABASE_NAME = 'spendly.db';

export const sqliteDb = SQLite.openDatabaseSync(DATABASE_NAME);

// Enforce SQLite foreign keys and WAL journaling for durability and speed
sqliteDb.execSync('PRAGMA foreign_keys = ON;');
sqliteDb.execSync('PRAGMA journal_mode = WAL;');

export const db = drizzle(sqliteDb, { schema });

export type AppDatabase = typeof db;
