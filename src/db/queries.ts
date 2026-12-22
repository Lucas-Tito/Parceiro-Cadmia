import type { SQLiteDatabase } from 'expo-sqlite';

export type Exercise = {
  id: number;
  name: string;
  notes: string;
  technique: string;
  muscle_group_id: number | null;
  group_name: string | null;
  group_description: string | null;
};

export type ExerciseSummary = Pick<Exercise, 'id' | 'name' | 'muscle_group_id' | 'group_name'> & {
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
    SELECT e.id, e.name, e.muscle_group_id, g.name AS group_name,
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
    `SELECT e.id, e.name, e.notes, e.technique, e.muscle_group_id,
            g.name AS group_name, g.description AS group_description
     FROM exercises e LEFT JOIN muscle_groups g ON g.id = e.muscle_group_id
     WHERE e.id = ?`,
    id
  );
}

export async function createExercise(db: SQLiteDatabase, name: string, groupId: number | null = null) {
  const result = await db.runAsync(
    'INSERT INTO exercises (name, muscle_group_id) VALUES (?, ?)',
    name.trim(),
    groupId
  );
  return result.lastInsertRowId;
}

export async function updateExercise(
  db: SQLiteDatabase,
  id: number,
  name: string,
  groupId: number | null
) {
  await db.runAsync(
    'UPDATE exercises SET name = ?, muscle_group_id = ? WHERE id = ?',
    name.trim(),
    groupId,
    id
  );
}

export type MuscleGroup = { id: number; name: string };

export function listMuscleGroups(db: SQLiteDatabase) {
  return db.getAllAsync<MuscleGroup>('SELECT id, name FROM muscle_groups ORDER BY position, id');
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

/** Creates a division and makes it the one being followed. */
export async function createPlan(db: SQLiteDatabase, name: string) {
  const result = await db.runAsync(
    `INSERT INTO plans (name, position)
     VALUES (?, (SELECT COALESCE(MAX(position), -1) + 1 FROM plans))`,
    name.trim()
  );
  await setActivePlan(db, result.lastInsertRowId);
  return result.lastInsertRowId;
}

export async function renamePlan(db: SQLiteDatabase, id: number, name: string) {
  await db.runAsync('UPDATE plans SET name = ? WHERE id = ?', name.trim(), id);
}

/** Deletes a division with its workouts; another one becomes active if needed. */
export async function deletePlan(db: SQLiteDatabase, id: number) {
  await db.runAsync('DELETE FROM plans WHERE id = ?', id);
  const active = await db.getFirstAsync('SELECT id FROM plans WHERE active = 1');
  if (!active) {
    await db.runAsync(
      'UPDATE plans SET active = 1 WHERE id = (SELECT id FROM plans ORDER BY position, id LIMIT 1)'
    );
  }
}

export type WorkoutInfo = {
  id: number;
  plan_id: number;
  name: string;
  notes: string;
  exercise_count: number;
};

export function listWorkouts(db: SQLiteDatabase, planId: number) {
  return db.getAllAsync<WorkoutInfo>(
    `SELECT w.id, w.plan_id, w.name, w.notes,
            (SELECT COUNT(*) FROM workout_exercises we WHERE we.workout_id = w.id) AS exercise_count
     FROM workouts w WHERE w.plan_id = ? ORDER BY w.position, w.id`,
    planId
  );
}

export function getWorkout(db: SQLiteDatabase, id: number) {
  return db.getFirstAsync<WorkoutInfo>(
    `SELECT w.id, w.plan_id, w.name, w.notes,
            (SELECT COUNT(*) FROM workout_exercises we WHERE we.workout_id = w.id) AS exercise_count
     FROM workouts w WHERE w.id = ?`,
    id
  );
}

export async function createWorkout(db: SQLiteDatabase, planId: number, name: string) {
  const result = await db.runAsync(
    `INSERT INTO workouts (plan_id, name, position)
     VALUES (?, ?, (SELECT COALESCE(MAX(position), -1) + 1 FROM workouts WHERE plan_id = ?))`,
    planId,
    name,
    planId
  );
  return result.lastInsertRowId;
}

export async function updateWorkout(
  db: SQLiteDatabase,
  id: number,
  fields: { name: string; notes: string }
) {
  await db.runAsync(
    'UPDATE workouts SET name = ?, notes = ? WHERE id = ?',
    fields.name.trim(),
    fields.notes.trim(),
    id
  );
}

export async function deleteWorkout(db: SQLiteDatabase, id: number) {
  await db.runAsync('DELETE FROM workouts WHERE id = ?', id);
}

export type WorkoutEntry = {
  id: number;
  exercise_id: number;
  exercise_name: string;
  target_sets: number | null;
  target_reps: number | null;
  note: string;
};

export function listWorkoutEntries(db: SQLiteDatabase, workoutId: number) {
  return db.getAllAsync<WorkoutEntry>(
    `SELECT we.id, we.exercise_id, e.name AS exercise_name, we.target_sets, we.target_reps, we.note
     FROM workout_exercises we JOIN exercises e ON e.id = we.exercise_id
     WHERE we.workout_id = ?
     ORDER BY we.position, we.id`,
    workoutId
  );
}

export async function addWorkoutEntry(db: SQLiteDatabase, workoutId: number, exerciseId: number) {
  await db.runAsync(
    `INSERT INTO workout_exercises (workout_id, exercise_id, position)
     VALUES (?, ?, (SELECT COALESCE(MAX(position), -1) + 1 FROM workout_exercises WHERE workout_id = ?))`,
    workoutId,
    exerciseId,
    workoutId
  );
}

export async function updateWorkoutEntry(
  db: SQLiteDatabase,
  id: number,
  fields: { target_sets: number | null; target_reps: number | null; note: string }
) {
  await db.runAsync(
    'UPDATE workout_exercises SET target_sets = ?, target_reps = ?, note = ? WHERE id = ?',
    fields.target_sets,
    fields.target_reps,
    fields.note.trim(),
    id
  );
}

export async function deleteWorkoutEntry(db: SQLiteDatabase, id: number) {
  await db.runAsync('DELETE FROM workout_exercises WHERE id = ?', id);
}

/** Saves the entries' order as shown, after the user moves one up or down. */
export async function reorderWorkoutEntries(db: SQLiteDatabase, orderedIds: number[]) {
  await db.withTransactionAsync(async () => {
    for (const [position, id] of orderedIds.entries()) {
      await db.runAsync('UPDATE workout_exercises SET position = ? WHERE id = ?', position, id);
    }
  });
}

export type WorkoutItem = {
  workout_id: number;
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
    `SELECT w.id AS workout_id, w.name AS workout_name, w.notes AS workout_notes,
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
  workout_name: string;
  target_sets: number | null;
  target_reps: number | null;
  note: string;
};

/** Where the exercise appears in the active plan, with the planned sets and reps. */
export function listActiveTargets(db: SQLiteDatabase, exerciseId: number) {
  return db.getAllAsync<ExerciseTarget>(
    `SELECT w.name AS workout_name, we.target_sets, we.target_reps, we.note
     FROM workout_exercises we
     JOIN workouts w ON w.id = we.workout_id
     JOIN plans p ON p.id = w.plan_id
     WHERE p.active = 1 AND we.exercise_id = ?
     ORDER BY w.position, we.position`,
    exerciseId
  );
}
