import type { SQLiteDatabase } from 'expo-sqlite';

import { seedFromNotionIfEmpty } from './seed-notion';

export const DATABASE_NAME = 'parceiro-cadmia.db';

/**
 * Each entry migrates the database from version `index` to `index + 1`.
 * Never edit an entry that has shipped: append a new one instead.
 */
const MIGRATIONS: string[] = [
  `
  CREATE TABLE exercises (
    id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
    name TEXT NOT NULL,
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  CREATE TABLE sets (
    id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
    exercise_id INTEGER NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
    reps INTEGER NOT NULL,
    weight REAL NOT NULL,
    performed_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  CREATE INDEX sets_exercise_performed ON sets (exercise_id, performed_at);
  `,
  // v2: muscle groups, technique tips and workout plans (A/B/C…) with targets.
  `
  CREATE TABLE muscle_groups (
    id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
    name TEXT NOT NULL UNIQUE,
    description TEXT NOT NULL DEFAULT '',
    position INTEGER NOT NULL DEFAULT 0
  );

  ALTER TABLE exercises ADD COLUMN muscle_group_id INTEGER
    REFERENCES muscle_groups(id) ON DELETE SET NULL;
  ALTER TABLE exercises ADD COLUMN technique TEXT NOT NULL DEFAULT '';

  CREATE TABLE plans (
    id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
    name TEXT NOT NULL,
    active INTEGER NOT NULL DEFAULT 0,
    position INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE workouts (
    id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
    plan_id INTEGER NOT NULL REFERENCES plans(id) ON DELETE CASCADE,
    letter TEXT NOT NULL DEFAULT '',
    name TEXT NOT NULL,
    notes TEXT NOT NULL DEFAULT '',
    position INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE workout_exercises (
    id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
    workout_id INTEGER NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
    exercise_id INTEGER NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
    position INTEGER NOT NULL DEFAULT 0,
    target_sets INTEGER,
    target_reps INTEGER,
    note TEXT NOT NULL DEFAULT ''
  );

  CREATE INDEX workout_exercises_workout ON workout_exercises (workout_id, position);
  CREATE INDEX workout_exercises_exercise ON workout_exercises (exercise_id);
  `,
  // v3: pull-up bar (calisthenics) in the back group and in workout A of the 4-day division,
  // right after the back exercises. Only touches databases that already have that data.
  `
  INSERT INTO exercises (name, muscle_group_id)
  SELECT 'Barra Fixa', id FROM muscle_groups
  WHERE name = 'Costas'
    AND NOT EXISTS (SELECT 1 FROM exercises WHERE lower(name) = 'barra fixa');

  CREATE TEMP TABLE barra_target AS
  SELECT w.id AS workout_id, e.id AS exercise_id, 5 AS position
  FROM workouts w
  JOIN plans p ON p.id = w.plan_id
  JOIN exercises e ON lower(e.name) = 'barra fixa'
  WHERE p.name = 'Divisão 4 Dias' AND w.letter = 'A'
    AND NOT EXISTS (
      SELECT 1 FROM workout_exercises x WHERE x.workout_id = w.id AND x.exercise_id = e.id
    );

  UPDATE workout_exercises SET position = position + 1
  WHERE workout_id IN (SELECT workout_id FROM barra_target) AND position >= 5;

  INSERT INTO workout_exercises (workout_id, exercise_id, position)
  SELECT workout_id, exercise_id, position FROM barra_target;

  DROP TABLE barra_target;
  `,
  // v4: workouts are identified by name only; the letter column stays but is no longer used.
  `
  UPDATE workouts SET name = 'Treino ' || letter WHERE trim(name) = '' AND trim(letter) <> '';
  UPDATE workouts SET letter = '';
  `,
];

export async function migrateDbIfNeeded(db: SQLiteDatabase) {
  await db.execAsync('PRAGMA foreign_keys = ON;');

  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;
  if (current < MIGRATIONS.length) {
    await db.withTransactionAsync(async () => {
      for (let version = current; version < MIGRATIONS.length; version++) {
        await db.execAsync(MIGRATIONS[version]);
      }
      await db.execAsync(`PRAGMA user_version = ${MIGRATIONS.length}`);
    });
  }

  // A brand-new database starts from the workouts kept in Notion, so the app is not
  // empty on first use. Only on creation: if the user later deletes everything, it stays deleted.
  if (current === 0) await seedFromNotionIfEmpty(db);
}
