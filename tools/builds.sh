#!/bin/sh
# Puts builds on the live page. Everything the page needs, twice: the live game in the root, the test build in test/.
#   tools/builds.sh test BRANCH   the live game stays as it is, BRANCH appears behind the "Test build" button
#   tools/builds.sh live BRANCH   BRANCH becomes the live game and the test button goes gray (only when the owner says promote)
#   tools/builds.sh clear         take the test build away
# Works on commits only: your files and the branch you are on are not touched.
set -e
cd "$(git rev-parse --show-toplevel)"
git fetch -q origin main
main=$(git rev-parse origin/main)
export GIT_INDEX_FILE=$(mktemp -u)
trap 'rm -f "$GIT_INDEX_FILE"' EXIT
put() { # the text of builds.json
  h=$(printf '{ "test": "%s" }\n' "$1" | git hash-object -w --stdin)
  git update-index --add --cacheinfo 100644,"$h",builds.json
}
case "$1" in
  test)
    from=$(git rev-parse "$2")
    v=$(git show "$from:index.html" | sed -n "s/.*GAME_VERSION = '\\([^']*\\)'.*/\\1/p")
    [ -n "$v" ] || { echo "no version in $2"; exit 1; }
    git read-tree "$main"
    git rm -rq --cached --ignore-unmatch test
    for d in assets src styles vendor; do git read-tree --prefix="test/$d/" "$from:$d"; done
    git update-index --add --cacheinfo 100644,"$(git rev-parse "$from:index.html")",test/index.html
    put "$v"
    new=$(git commit-tree "$(git write-tree)" -p "$main" -m "Test build $v") ;;
  live)
    from=$(git rev-parse "$2")
    git read-tree "$from"
    git rm -rq --cached --ignore-unmatch test
    put ""
    new=$(git commit-tree "$(git write-tree)" -p "$main" -p "$from" -m "Live: $(git log -1 --format=%s "$from")") ;;
  clear)
    git read-tree "$main"
    git rm -rq --cached --ignore-unmatch test
    put ""
    new=$(git commit-tree "$(git write-tree)" -p "$main" -m "No test build") ;;
  *) echo "test BRANCH, live BRANCH or clear"; exit 1 ;;
esac
git push origin "$new:refs/heads/main"
