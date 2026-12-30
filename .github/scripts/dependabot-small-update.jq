# Both auto-merge workflows read the PR commits and the base and head lockfiles in that order.
def stable_version:
  if type == "string" and test("^(0|[1-9][0-9]*)([.](0|[1-9][0-9]*)){2}$") then
    split(".") | map(tonumber)
  else null end;

# Indirect security updates can omit update-type. Require actual, stable version
# increases within the same major for every changed package in the lockfile.
def small_lockfile_update($base; $head):
  [($head | keys[]) as $key |
    select($key != "" and $base[$key] != $head[$key]) |
    [($base[$key].version | stable_version), ($head[$key].version | stable_version)]
  ] as $changes |
  ($base | keys) == ($head | keys) and $changes != [] and
  all($changes[]; .[0] != null and .[1] != null and .[0][0] == .[1][0] and .[0] < .[1]);

.[0] as $commits | .[1].packages as $base | .[2].packages as $head |
$commits[0] as $commit |
# An amended commit can keep the message while changing the code.
($commits | length) == 1 and $commit.sha == env.TESTED_SHA and
$commit.author.login == "dependabot[bot]" and $commit.commit.verification.verified == true and
(($head | keys) - ($base | keys) == []) and
($commit.commit.message | split("\n") |
  (map(select(startswith("- dependency-name:"))) | length) as $count |
  map(select(startswith("  update-type:"))) as $types |
  $count > 0 and
  if $types == [] then
    (map(select(. == "  dependency-type: indirect")) | length) == $count and
    small_lockfile_update($base; $head)
  else
    ($types | length) == $count and all($types[]; test("^  update-type: version-update:semver-(patch|minor)$"))
  end)
