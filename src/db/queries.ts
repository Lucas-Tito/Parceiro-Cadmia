import type { SQLiteDatabase } from 'expo-sqlite';

export type Exercise = {
  id: number;
  name: string;
  notes: string;
  technique: string;
  group_name: string | null;
  group_description: string | null;
};

export type ExerciseSummary = Pick<Exercise, 'id' | 'name' | 'group_name'> & {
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
    SELECT e.id, e.name, g.name AS group_name,
           s.weight AS last_weight, s.reps AS last_reps, s.performed_at AS last_performed_at
    FROM exercises e
    LEFT JOIN muscle_groups g ON g.id = e.muscle_group_id
    LEFT JOIN sets s ON s.id = (
      SELECT id FROM sets WHERE exercise_id = e.id
      ORDER BY performed_at DESC, id DESC LIMIT 1
    )
    ORDER BY g.position IS NULL, g.position, e.name
  `);
}

export function getExercise(db: SQLiteDatabase, id: number) {
  return db.getFirstAsync<Exercise>(
    `SELECT e.id, e.name, e.notes, e.technique,
            g.name AS group_name, g.description AS group_description
     FROM exercises e LEFT JOIN muscle_groups g ON g.id = e.muscle_group_id
     WHERE e.id = ?`,
    id
  );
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

export type Plan = { id: number; name: string; active: number };

export function listPlans(db: SQLiteDatabase) {
  return db.getAllAsync<Plan>('SELECT id, name, active FROM plans ORDER BY position, id');
}

export async function setActivePlan(db: SQLiteDatabase, planId: number) {
  await db.runAsync('UPDATE plans SET active = (id = ?)', planId);
}

export type WorkoutItem = {
  workout_id: number;
  letter: string;
  workout_name: string;
  workout_notes: string;
  item_id: number;
  exercise_id: number;
  exercise_name: string;
  target_sets: number | null;
  target_reps: number | null;
  note: string;
  last_weight: number | null;
  last_reps: number | null;
  last_performed_at: string | null;
};

/** Every exercise of every workout in a plan, in plan order, with the last set logged. */
export function listPlanItems(db: SQLiteDatabase, planId: number) {
  return db.getAllAsync<WorkoutItem>(
    `SELECT w.id AS workout_id, w.letter, w.name AS workout_name, w.notes AS workout_notes,
            we.id AS item_id, e.id AS exercise_id, e.name AS exercise_name,
            we.target_sets, we.target_reps, we.note,
            s.weight AS last_weight, s.reps AS last_reps, s.performed_at AS last_performed_at
     FROM workouts w
     JOIN workout_exercises we ON we.workout_id = w.id
     JOIN exercises e ON e.id = we.exercise_id
     LEFT JOIN sets s ON s.id = (
       SELECT id FROM sets WHERE exercise_id = e.id
       ORDER BY performed_at DESC, id DESC LIMIT 1
     )
     WHERE w.plan_id = ?
     ORDER BY w.position, we.position`,
    planId
  );
}

export type ExerciseTarget = {
  letter: string;
  workout_name: string;
  target_sets: number | null;
  target_reps: number | null;
  note: string;
};

/** Where the exercise appears in the active plan, with the planned sets and reps. */
export function listActiveTargets(db: SQLiteDatabase, exerciseId: number) {
  return db.getAllAsync<ExerciseTarget>(
    `SELECT w.letter, w.name AS workout_name, we.target_sets, we.target_reps, we.note
     FROM workout_exercises we
     JOIN workouts w ON w.id = we.workout_id
     JOIN plans p ON p.id = w.plan_id
     WHERE p.active = 1 AND we.exercise_id = ?
     ORDER BY w.position, we.position`,
    exerciseId
  );
}
