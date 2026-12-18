# Family Planner: setup steps

## 1. Supabase (the family database)
1. supabase.com → Start your project → sign in with GitHub.
2. New project: name family-planner, region Mumbai (ap-south-1), Free plan. Save the database password yourself.
3. SQL Editor → New query → paste all of `site/schema.sql` → Run.
4. Authentication → Sign In / Providers:
   - Email: turn OFF "Confirm email" (the free email sender only mails project team members).
   - Turn ON "Allow anonymous sign-ins" (the TV uses this to get its own pairing code).
5. Project Settings → API: copy Project URL and the anon public key into `site/config.js`. Never share the service_role key.

## 2. Website (GitHub Pages)
1. github.com → New repository → name `family-planner`, Public, no README → Create.
2. The app files (everything in `site/`) go at the top of the repo, plus `tizen/` in its own folder.
3. Settings → Pages → Source: Deploy from a branch → `main` / root → Save.
4. Address: https://mauryajahaji.github.io/family-planner/ (phones) and .../tv.html (TV).

## 3. Phones (Papa, Maa, Lado, Babu)
Open https://mauryajahaji.github.io/family-planner/ in Chrome → New account → first phone picks "Start a new family", the others "Join my family" with the invite code from Settings. Chrome menu ⋮ → Add to Home screen.

## 4. Samsung TV (Tizen app)
Tizen Studio → new Web project from the `tizen/` folder → sign with your Samsung certificate (must include the TV's DUID) → TV in Developer Mode (Apps → type 12345 → Developer mode ON, host PC IP) → Device Manager → connect → Run As → Tizen Web Application.
The TV shows a 6-digit code → phone Settings → Link a TV.
Remote: arrows + OK move around Main; Back returns; Red button = Guest mode; number keys for PIN.

## 5. Fire Stick (backup)
Install "Downloader" from the Amazon store → download Fully Kiosk Browser from fully-kiosk.com → Start URL https://mauryajahaji.github.io/family-planner/tv.html. Start-on-boot needs the Fully PLUS licence (paid, one-time).

## Updating
Change files → push to GitHub → TV reloads itself nightly at 3 am (or restart the app). No reinstall.
