# Family Planner

Phone app (`index.html`) and wall-TV dashboard (`tv.html`) for one family, synced live through Supabase.

- Phones: https://mauryajahaji.github.io/family-planner/
- TV: https://mauryajahaji.github.io/family-planner/tv.html (or the Samsung shell app in `tizen/`)
- Database setup: `schema.sql`. Full steps: `SETUP.md`.
- After editing `core.js` or `tv.js`, run `./build.sh` to rebuild `tv.bundle.js`.
- `dev/` holds an offline mock of Supabase and screenshot tests (not used by the live app).
