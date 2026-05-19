# SteelLog

Offline-first gym tracking app built with React Native, Expo, SQLite, and Supabase.

## Features

- Log workouts with sets, reps, and weight
- Progressive overload suggestions and PR detection
- Workout history with expandable session details
- Progress charts (strength, weekly volume, body weight)
- Offline-first SQLite storage with cloud sync when configured

## Quick start

```bash
npm install
npx expo start
```

Press `i` for iOS simulator or `a` for Android emulator.

## Environment variables

Copy `.env.example` to `.env`:

```
EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_ANON_KEY=
EXPO_PUBLIC_RAPIDAPI_KEY=
```

Without these variables the app runs in **local dev mode** using a fixed local user ID — all data stays on device.

### Supabase setup

1. Create a project at [supabase.com](https://supabase.com)
2. Copy Project URL and anon key into `.env`
3. Run migrations:

```bash
npx supabase link --project-ref YOUR_REF
npx supabase db push
```

Or paste `supabase/migrations/20260519000000_initial_schema.sql` into the SQL editor.

### ExerciseDB (RapidAPI)

1. Subscribe to [ExerciseDB on RapidAPI](https://rapidapi.com/justin-WFnsXH_t6/api/exercisedb)
2. Add your key as `EXPO_PUBLIC_RAPIDAPI_KEY`

Exercise GIFs and metadata are cached in SQLite for 7 days.

## Scripts

| Command | Description |
|---------|-------------|
| `npm start` | Start Expo dev server |
| `npm run ios` | Open iOS simulator |
| `npm run android` | Open Android emulator |
| `npm test` | Run Jest unit tests |
| `eas build -p ios -e preview` | Build iOS preview |

## Project structure

```
app/           Expo Router screens
src/
  components/  Reusable UI
  db/          SQLite schema, migrations, queries
  hooks/       Data hooks
  services/    Supabase, sync, ExerciseDB, notifications
  store/       Zustand state
  types/       TypeScript interfaces
  utils/       Helpers and theme tokens
supabase/      Postgres migrations + RLS
```

## Tech stack

- Expo SDK 54 + Expo Router 6
- expo-sqlite (offline storage)
- Zustand + AsyncStorage persist
- Supabase Auth + Postgres sync
- Victory Native XL charts
- ExerciseDB via RapidAPI
