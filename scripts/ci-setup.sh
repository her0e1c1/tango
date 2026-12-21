#!/usr/bin/env bash

set -euo pipefail

repo=her0e1c1/tango
if [[ $# -gt 1 || ( $# -eq 1 && $1 != --apply ) ]]; then
  echo 'Usage: mise run ci-setup -- [--apply]' >&2
  exit 2
fi

apply_ruleset() {
  local name=$1 id method path payload
  payload=$(cat)
  id=$(gh api "repos/$repo/rulesets" --paginate --jq ".[] | select(.name == \"$name\") | .id")
  if [[ $id == *$'\n'* ]]; then
    echo "Multiple rulesets named $name" >&2
    exit 1
  fi
  if [[ -n $id ]]; then
    method=PUT path="repos/$repo/rulesets/$id"
  else
    method=POST path="repos/$repo/rulesets"
  fi
  if [[ $apply == true ]]; then
    gh api --method "$method" "$path" --input - <<< "$payload" >/dev/null
    echo "Applied: $name"
  else
    printf 'Would %s %s:\n%s\n' "$method" "$name" "$payload"
  fi
}

apply=false
[[ ${1-} == --apply ]] && apply=true

# Both required checks come from GitHub Actions (integration 15368).
apply_ruleset 'CI Required' <<'JSON'
{
  "name": "CI Required",
  "target": "branch",
  "enforcement": "active",
  "conditions": { "ref_name": { "include": ["~DEFAULT_BRANCH"], "exclude": [] } },
  "bypass_actors": [],
  "rules": [
    { "type": "required_status_checks", "parameters": {
      "strict_required_status_checks_policy": false,
      "do_not_enforce_on_create": false,
      "required_status_checks": [
        { "context": "Test", "integration_id": 15368 },
        { "context": "Require evidence", "integration_id": 15368 }
      ]
    } }
  ]
}
JSON

# Preserve the existing protection and review policy without adding an admin bypass.
apply_ruleset main <<'JSON'
{
  "name": "main",
  "target": "branch",
  "enforcement": "active",
  "conditions": { "ref_name": { "include": ["~DEFAULT_BRANCH"], "exclude": [] } },
  "bypass_actors": [],
  "rules": [
    { "type": "deletion" },
    { "type": "non_fast_forward" },
    { "type": "pull_request", "parameters": {
      "allowed_merge_methods": ["squash"],
      "dismiss_stale_reviews_on_push": false,
      "require_code_owner_review": false,
      "require_extra_approval_for_unattributed_changes": true,
      "require_last_push_approval": false,
      "required_approving_review_count": 0,
      "required_review_thread_resolution": true,
      "required_reviewers": []
    } },
    { "type": "copilot_code_review", "parameters": {
      "review_draft_pull_requests": true,
      "review_on_push": false
    } }
  ]
}
JSON
