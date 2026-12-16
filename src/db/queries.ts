import type { SQLiteDatabase } from 'expo-sqlite';

export type Exercise = {
  id: number;
  name: string;
  notes: string;
};

export type ExerciseSummary = Exercise & {
  last_weight: number | null;
  last_reps: number | null;
  last_performed_at: string | null;
};

export type WorkoutSet = {
  id: number;
  exercise_id: number;
  reps: number;
  weight: number;
  performed_at: string;
};

export function listExercises(db: SQLiteDatabase) {
  return db.getAllAsync<ExerciseSummary>(`
    SELECT e.id, e.name, e.notes,
           s.weight AS last_weight, s.reps AS last_reps, s.performed_at AS last_performed_at
    FROM exercises e
    LEFT JOIN sets s ON s.id = (
      SELECT id FROM sets WHERE exercise_id = e.id
      ORDER BY performed_at DESC, id DESC LIMIT 1
    )
    ORDER BY COALESCE(s.performed_at, e.created_at) DESC
  `);
}

export function getExercise(db: SQLiteDatabase, id: number) {
  return db.getFirstAsync<Exercise>('SELECT id, name, notes FROM exercises WHERE id = ?', id);
}

export async function createExercise(db: SQLiteDatabase, name: string) {
  const result = await db.runAsync('INSERT INTO exercises (name) VALUES (?)', name.trim());
  return result.lastInsertRowId;
}

export async function updateExerciseNotes(db: SQLiteDatabase, id: number, notes: string) {
  await db.runAsync('UPDATE exercises SET notes = ? WHERE id = ?', notes, id);
}

export async function deleteExercise(db: SQLiteDatabase, id: number) {
  await db.runAsync('DELETE FROM exercises WHERE id = ?', id);
}

export function listSets(db: SQLiteDatabase, exerciseId: number) {
  return db.getAllAsync<WorkoutSet>(
    'SELECT * FROM sets WHERE exercise_id = ? ORDER BY performed_at DESC, id DESC',
    exerciseId
  );
}

export type RecentSet = WorkoutSet & { exercise_name: string };

/** Latest sets across all exercises, newest first, for the history tab. */
export function listRecentSets(db: SQLiteDatabase, limit = 300) {
  return db.getAllAsync<RecentSet>(
    `SELECT s.*, e.name AS exercise_name
     FROM sets s JOIN exercises e ON e.id = s.exercise_id
     ORDER BY s.performed_at DESC, s.id DESC
     LIMIT ?`,
    limit
  );
}

export async function addSet(db: SQLiteDatabase, exerciseId: number, reps: number, weight: number) {
  await db.runAsync(
    'INSERT INTO sets (exercise_id, reps, weight) VALUES (?, ?, ?)',
    exerciseId,
    reps,
    weight
  );
}

export async function deleteSet(db: SQLiteDatabase, id: number) {
  await db.runAsync('DELETE FROM sets WHERE id = ?', id);
}
