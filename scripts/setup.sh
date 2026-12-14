#!/usr/bin/env bash
# Installs dependencies, creates .env files and runs migrations.
set -euo pipefail
cd "$(dirname "$0")/.."

# One random secret and key, shared by every service that needs them.
jwt=$(openssl rand -hex 32)
key=$(openssl rand -hex 24)

for dir in services/*/; do
  echo "== $dir"
  if [ ! -f "$dir.env" ]; then
    sed -e "s/^JWT_SECRET=.*/JWT_SECRET=$jwt/" -e "s/^INTERNAL_API_KEY=.*/INTERNAL_API_KEY=$key/" \
      "$dir.env.example" > "$dir.env"
  fi
  (cd "$dir" && npm install --no-audit --no-fund)
  if grep -q '"migrate:dev"' "${dir}package.json"; then (cd "$dir" && npm run migrate:dev); fi
done
(cd frontend && npm install --no-audit --no-fund)
echo "Setup complete. Run ./scripts/start.sh"
