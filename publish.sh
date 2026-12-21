#!/bin/sh
# Publish the site: commit everything and push to GitHub. GitHub Pages redeploys
# automatically about 1 minute after each push, at the same address:
#   https://theanhtom1199.github.io/
#
# Usage (from this folder):   ./publish.sh "What changed"
# The pre-push hook (.githooks/pre-push) blocks the push if a forbidden string is found.
set -e
cd "$(dirname "$0")"
msg="${1:-Update site}"

git config core.hooksPath .githooks

if [ -z "$(git status --porcelain)" ]; then
  echo "Nothing to publish: no changes."
  exit 0
fi

git add -A
git status --short
git commit -q -m "$msg"
git push -q origin main
echo "Pushed. Live in ~1 minute at https://theanhtom1199.github.io/"
