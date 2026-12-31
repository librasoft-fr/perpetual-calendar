#!/bin/bash
# For the GitHub workflows: opens an issue, or comments on the one already open with this label.
#   report-issue.sh LABEL TITLE < body.md
set -euo pipefail
label=$1 title=$2
export GH_REPO=$GITHUB_REPOSITORY
body="$(cat)

[Détail de l'exécution]($GITHUB_SERVER_URL/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID)"

gh label create "$label" --color D93F0B --description "$title" --force
issue=$(gh issue list --label "$label" --state open --limit 1 --json number --jq '.[0].number // empty')
if [ -n "$issue" ]; then
  gh issue comment "$issue" --body "$body"
else
  gh issue create --title "$title" --label "$label" --body "$body"
fi
