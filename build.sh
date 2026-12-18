#!/bin/sh
# Rebuild tv.bundle.js (and the TV copy of supabase) so the TV app runs on older Samsung TVs.
cd "$(dirname "$0")"
cat polyfills.js core.js tv.js > /tmp/tv.all.js
npx --yes esbuild@0.24 /tmp/tv.all.js --target=chrome56 --minify --outfile=tv.bundle.js
npx --yes esbuild@0.24 vendor/supabase.js --target=chrome56 --minify --outfile=vendor/supabase.legacy.js
