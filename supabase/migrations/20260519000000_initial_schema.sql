-- SteelLog cloud schema (mirrors SQLite)

CREATE TABLE IF NOT EXISTS exercises (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  muscle_primary TEXT NOT NULL,
  muscles_secondary JSONB NOT NULL DEFAULT '[]',
  equipment TEXT NOT NULL,
  gif_url TEXT NOT NULL DEFAULT '',
  instructions TEXT NOT NULL DEFAULT '',
  cached_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS workouts (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  split TEXT NOT NULL,
  started_at TIMESTAMPTZ NOT NULL,
  finished_at TIMESTAMPTZ,
  duration_seconds INTEGER,
  notes TEXT DEFAULT '',
  synced_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS workout_exercises (
  id UUID PRIMARY KEY,
  workout_id UUID NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
  exercise_id TEXT NOT NULL REFERENCES exercises(id),
  order_index INTEGER NOT NULL,
  synced_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS workout_sets (
  id UUID PRIMARY KEY,
  workout_exercise_id UUID NOT NULL REFERENCES workout_exercises(id) ON DELETE CASCADE,
  set_number INTEGER NOT NULL,
  weight_kg REAL NOT NULL,
  reps INTEGER NOT NULL,
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  logged_at TIMESTAMPTZ NOT NULL,
  synced_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS personal_records (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  exercise_id TEXT NOT NULL REFERENCES exercises(id),
  weight_kg REAL NOT NULL,
  reps INTEGER NOT NULL,
  one_rep_max REAL NOT NULL,
  achieved_at TIMESTAMPTZ NOT NULL,
  synced_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS body_stats (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  weight_kg REAL NOT NULL,
  height_cm REAL NOT NULL,
  recorded_at TIMESTAMPTZ NOT NULL,
  synced_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT 'Athlete',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- RLS
ALTER TABLE workouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE workout_exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE workout_sets ENABLE ROW LEVEL SECURITY;
ALTER TABLE personal_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE body_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY workouts_select ON workouts FOR SELECT USING (user_id = auth.uid());
CREATE POLICY workouts_insert ON workouts FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY workouts_update ON workouts FOR UPDATE USING (user_id = auth.uid());
CREATE POLICY workouts_delete ON workouts FOR DELETE USING (user_id = auth.uid());

CREATE POLICY body_stats_select ON body_stats FOR SELECT USING (user_id = auth.uid());
CREATE POLICY body_stats_insert ON body_stats FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY body_stats_update ON body_stats FOR UPDATE USING (user_id = auth.uid());
CREATE POLICY body_stats_delete ON body_stats FOR DELETE USING (user_id = auth.uid());

CREATE POLICY pr_select ON personal_records FOR SELECT USING (user_id = auth.uid());
CREATE POLICY pr_insert ON personal_records FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY pr_update ON personal_records FOR UPDATE USING (user_id = auth.uid());
CREATE POLICY pr_delete ON personal_records FOR DELETE USING (user_id = auth.uid());

CREATE POLICY profiles_select ON profiles FOR SELECT USING (id = auth.uid());
CREATE POLICY profiles_insert ON profiles FOR INSERT WITH CHECK (id = auth.uid());
CREATE POLICY profiles_update ON profiles FOR UPDATE USING (id = auth.uid());

-- workout_exercises / workout_sets via parent workout ownership
CREATE POLICY we_select ON workout_exercises FOR SELECT
  USING (EXISTS (SELECT 1 FROM workouts w WHERE w.id = workout_id AND w.user_id = auth.uid()));
CREATE POLICY we_insert ON workout_exercises FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM workouts w WHERE w.id = workout_id AND w.user_id = auth.uid()));
CREATE POLICY we_update ON workout_exercises FOR UPDATE
  USING (EXISTS (SELECT 1 FROM workouts w WHERE w.id = workout_id AND w.user_id = auth.uid()));
CREATE POLICY we_delete ON workout_exercises FOR DELETE
  USING (EXISTS (SELECT 1 FROM workouts w WHERE w.id = workout_id AND w.user_id = auth.uid()));

CREATE POLICY ws_select ON workout_sets FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM workout_exercises we
    JOIN workouts w ON w.id = we.workout_id
    WHERE we.id = workout_exercise_id AND w.user_id = auth.uid()
  ));
CREATE POLICY ws_insert ON workout_sets FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM workout_exercises we
    JOIN workouts w ON w.id = we.workout_id
    WHERE we.id = workout_exercise_id AND w.user_id = auth.uid()
  ));
CREATE POLICY ws_update ON workout_sets FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM workout_exercises we
    JOIN workouts w ON w.id = we.workout_id
    WHERE we.id = workout_exercise_id AND w.user_id = auth.uid()
  ));
CREATE POLICY ws_delete ON workout_sets FOR DELETE
  USING (EXISTS (
    SELECT 1 FROM workout_exercises we
    JOIN workouts w ON w.id = we.workout_id
    WHERE we.id = workout_exercise_id AND w.user_id = auth.uid()
  ));

-- exercises are global read cache
ALTER TABLE exercises ENABLE ROW LEVEL SECURITY;
CREATE POLICY exercises_read ON exercises FOR SELECT TO authenticated USING (true);
CREATE POLICY exercises_write ON exercises FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY exercises_update ON exercises FOR UPDATE TO authenticated USING (true);
