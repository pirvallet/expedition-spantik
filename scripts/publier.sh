#!/bin/sh
# Publie l'appli sur https://pirvallet.github.io/expedition-spantik/
# Les tests et la vérification des types doivent passer, sinon rien n'est publié.
set -e
export PATH="$HOME/.local/node/current/bin:$PATH"
cd "$(dirname "$0")/.."
npm test
npm run build
touch dist/.nojekyll
DEPOT=$(git remote get-url origin)
VERSION=$(git rev-parse --short HEAD)
cd dist
rm -rf .git
git init -q -b gh-pages
git add -A
git -c user.name="$(git -C .. config user.name)" -c user.email="$(git -C .. config user.email)" commit -q -m "Publication de la version $VERSION"
git push -q -f "$DEPOT" gh-pages
rm -rf .git
echo "Publié : https://pirvallet.github.io/expedition-spantik/ (version $VERSION)"
