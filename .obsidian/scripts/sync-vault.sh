#!/usr/bin/env bash
set -euo pipefail

VAULT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$VAULT_DIR"

BRANCH="$(git rev-parse --abbrev-ref HEAD 2>/dev/null || echo main)"

if [ -z "$(git status --porcelain)" ]; then
  echo "Vault is already clean. Pulling latest from origin/${BRANCH}..."
  git pull --rebase origin "$BRANCH" || true
  exit 0
fi

git add -A
CHANGED=$(git diff --cached --name-only | wc -l | tr -d ' ')
SUMMARY=$(git diff --cached --name-only | head -n 3 | tr '\n' ', ' | sed 's/, $//')
MSG="chore(vault): sync ${CHANGED} file(s) (${SUMMARY})"

git commit -m "$MSG"
git push origin "$BRANCH"
echo "Synced and pushed ${CHANGED} file(s) to origin/${BRANCH}."
