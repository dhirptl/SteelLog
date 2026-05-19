export const CREATE_TABLES = `
  CREATE TABLE IF NOT EXISTS exercises (
    id            TEXT PRIMARY KEY,
    name          TEXT NOT NULL,
    muscle_primary TEXT NOT NULL,
    muscles_secondary TEXT NOT NULL,
    equipment     TEXT NOT NULL,
    gif_url       TEXT NOT NULL,
    instructions  TEXT NOT NULL,
    cached_at     TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS workouts (
    id              TEXT PRIMARY KEY,
    user_id         TEXT NOT NULL,
    name            TEXT NOT NULL,
    split           TEXT NOT NULL,
    started_at      TEXT NOT NULL,
    finished_at     TEXT,
    duration_seconds INTEGER,
    notes           TEXT DEFAULT '',
    synced_at       TEXT
  );

  CREATE TABLE IF NOT EXISTS workout_exercises (
    id          TEXT PRIMARY KEY,
    workout_id  TEXT NOT NULL,
    exercise_id TEXT NOT NULL,
    order_index INTEGER NOT NULL,
    synced_at   TEXT,
    FOREIGN KEY (workout_id) REFERENCES workouts(id),
    FOREIGN KEY (exercise_id) REFERENCES exercises(id)
  );

  CREATE TABLE IF NOT EXISTS workout_sets (
    id                   TEXT PRIMARY KEY,
    workout_exercise_id  TEXT NOT NULL,
    set_number           INTEGER NOT NULL,
    weight_kg            REAL NOT NULL,
    reps                 INTEGER NOT NULL,
    is_completed         INTEGER NOT NULL DEFAULT 0,
    logged_at            TEXT NOT NULL,
    synced_at            TEXT,
    FOREIGN KEY (workout_exercise_id) REFERENCES workout_exercises(id)
  );

  CREATE TABLE IF NOT EXISTS personal_records (
    id           TEXT PRIMARY KEY,
    user_id      TEXT NOT NULL,
    exercise_id  TEXT NOT NULL,
    weight_kg    REAL NOT NULL,
    reps         INTEGER NOT NULL,
    one_rep_max  REAL NOT NULL,
    achieved_at  TEXT NOT NULL,
    synced_at    TEXT
  );

  CREATE TABLE IF NOT EXISTS body_stats (
    id          TEXT PRIMARY KEY,
    user_id     TEXT NOT NULL,
    weight_kg   REAL NOT NULL,
    height_cm   REAL NOT NULL,
    recorded_at TEXT NOT NULL,
    synced_at   TEXT
  );

  CREATE TABLE IF NOT EXISTS schema_version (
    version INTEGER PRIMARY KEY
  );
`;
