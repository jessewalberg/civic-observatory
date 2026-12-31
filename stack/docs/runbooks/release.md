# Release runbook: reads, preview, launch, sign-up, rollback

How the docket is put on `civicobservatory.com`, loaded, checked and taken back. **This file authorizes nothing.** A step
that a visitor could notice waits for the owner's yes on the release card, for exactly what the card says. This repository
is public: no account, zone, database, token, attachment or rule ID, no address of a person and no `workers.dev` subdomain
belongs in this file, in a commit, in a pull request or in a run's output.

| Name | What it is |
| --- | --- |
| `civic-observatory` | The old app's Worker. It no longer serves the domain. Its deletion is on its own card (section 10). This repository also used the names `civic-pulse`, `civic-observatory-stack-staging` and `civic-observatory-stack-local`; none is used here. |
| `civic-docket-production` | The docket's Worker, stage `production` of `alchemy.run.ts`. |
| `civic-docket-preview` | The docket's Worker, stage `preview`, behind Cloudflare Access. |
| `civic-docket-Database-<stage>-…` | The stage's D1 database, as Alchemy names it. |
| `civicobservatory.com` | The one hostname. `www` does not resolve. It is the production Worker's custom domain, declared in `alchemy.run.ts`; its DNS record never changes. |
| The block | The zone answers 403 to any path that starts with `/_serverFn`, the old app's function path. The docket's functions are under `/_fn`, so it needs nothing of the block, and **nothing here reads or writes it through an API**: it is asked from outside, as a visitor would meet it. It stays as it is before, during and after. |
| The load | `bun run load <file> --stage <stage>`: an operator puts a release of the data into D1. Never part of a code release. |
| The switch | `settings.signup_open`, one row. Closed as released. |

Run everything from `stack/`, in a clean checkout of the commit it is about. The operator keeps two environment files on
their own machine and starts the commands through them (for example with a secret manager's `run --env-file`). They are
not in this repository, because they would say where the secrets are kept. Each provides one secret:

| File | Provides | Used for |
| --- | --- | --- |
| preview | `CLOUDFLARE_API_TOKEN` that may write Workers Scripts, D1, Secrets Store, and Access applications and service tokens of the account | `plan:preview`, `deploy:preview`, `--stage preview`, the reads that say "wider token" |
| production | `CLOUDFLARE_API_TOKEN`: the deploy token of section 1, step 2 | `plan:production`, `--stage production`, the reads |

The commands set the stage, the profile and `APP_RELEASE` themselves. In a shell started that way (`curl` reads the token
from a file descriptor, never from its arguments):

```sh
cf() { curl -sS "https://api.cloudflare.com/client/v4$1" -H @<(printf 'Authorization: Bearer %s' "$CLOUDFLARE_API_TOKEN") -H "Content-Type: application/json" "${@:2}"; }
ACCOUNT=$(cf "/accounts?per_page=2" | jq -r '.result | if length == 1 then .[0].id else error("not one account") end')
ZONE=$(cf "/zones?name=civicobservatory.com" | jq -r '.result | if length == 1 then .[0].id else error("not one zone") end')
```

The one read of where production stands. It changes nothing:

```sh
APP_RELEASE=$(git rev-parse HEAD) bun run check:production https://civicobservatory.com release
```

It says whether the domain serves the commit, and whether the block on `/_serverFn` is on.

## 1. Before the card

1. **The branch.** CI is green on the head and its review is closed. On that head, in a clean checkout:
   `bun install --frozen-lockfile`, `bun run check`, `bun run build`, `bun audit --prod --audit-level=high`, `check:docket`,
   `check:signup`, `check:pages`, `check:limits`, `check:load`, `check:release`, `unshare -rn bun run check:guard`.
2. **The deploy token.** An account-owned token of its own, with an end date, kept by the operator and as the secret
   `CLOUDFLARE_PRODUCTION_DEPLOY_TOKEN` of the GitHub environment `production`, whose only branch is `main`. Permission
   groups, and no other:

   | Resource | Group | Why |
   | --- | --- | --- |
   | Account | Workers Scripts Write | The Worker and its custom domain |
   | Account | D1 Write | The database and its migrations, and the load |
   | Account | Secrets Store Write | Alchemy binds its state store's token on every run, and binding needs Write |
   | Zone `civicobservatory.com` | Zone Read | The zone's ID for the domain |

   Nothing that can read or change a firewall rule, DNS, a zone setting or Access. Prove it, with the token:

   | Read | Expect |
   | --- | --- |
   | `cf "/accounts/$ACCOUNT/tokens/verify" \| jq .result.status` | `active` |
   | `cf "/zones/$ZONE/rulesets" \| jq .success` and `cf "/zones/$ZONE/dns_records" \| jq .success` | `false`, twice |
   | `cf "/zones/$ZONE/rulesets" --data '{}' \| jq '.errors[0].code'` | 10000 (denied). The empty ruleset is refused either way; a token that may write is told that it is invalid, and then **stop** |

   Older secrets of that environment stay until the old Worker is deleted (section 10); `production.yml` reads none of them.
3. **Reads** (the production file, unless it says "wider token"). None of them changes anything.

   | Read | Expect |
   | --- | --- |
   | Wider token: the zone's custom firewall rules (dashboard: the zone, Security, Custom rules) | One that blocks paths that start with `/_serverFn`, enabled |
   | `curl -so /dev/null -w '%{http_code}' https://civicobservatory.com/_serverFn/x` and `…/_fn/x` | 403, and not 403 |
   | `for s in production preview; do cf "/accounts/$ACCOUNT/workers/scripts/civic-docket-$s/settings" \| jq '.errors[0].code'; done` | `null` for `production` (it exists and serves the domain); `preview`'s is 10007 unless a preview is up |
   | `cf "/accounts/$ACCOUNT/workers/scripts" \| jq '[.result[].id \| select(startswith("civic-docket"))]'` | `civic-docket-production`, and the preview's only while one is up. `civic-docket-load` is never among them (section 6) |
   | `cf "/accounts/$ACCOUNT/d1/database?per_page=100" \| jq '[.result[] \| select(.name \| startswith("civic-docket-Database-production-")) \| .uuid]'` | Exactly one ID, and it is the `DB` binding of `civic-docket-production` (section 4). A second means a create slipped through. The preview's own database, `civic-docket-Database-preview-…`, is not counted |
   | Every Worker's settings, `bindings[] \| select(.type == "ratelimit")` | 860301 on `civic-docket-production` alone, 860311 on the preview alone (two bindings with one ID share their counts) |
   | **Workers Builds** of `civic-observatory` (dashboard: the Worker, Settings, Builds; the API wants a user's token) | Not connected. A connected repository deploys `main` by itself. If it is, its disconnect is a step of the card. `vite.config.ts` here refuses to build in it |
   | Wider token: `cf "/zones/$ZONE/settings/rum" \| jq .result.value`, or the zone's Web Analytics page | It is on: the page-speed script is added to pages asked for with `Accept: text/html`. The docket's pages say `no-transform`, which forbids it, and the release check asks that way and fails on it. Turn nothing on |
   | The zone's AI Labyrinth (Security, Settings, Bot traffic) | On 2026-11-25 one anonymous page of the old site carried its hidden link (`/cdn-cgi/content?id=…`, to a plain `curl`, not to a browser and not to the release check). It loads and runs nothing. The release check lets exactly that link pass, once a page: that host and path, an ID of that shape, its five attributes, its hidden style, no text. Anything else, or a second one, fails it. It says how many pages had it |
   | `bun run plan:production` | The existing `Database`, `SignupClientKey` and `Website`, and nothing to create, replace or delete: a routine release updates `Website` alone (its code and `APP_RELEASE`). A create of any of them, above all `Database`, means the stage lost its state: **stop**. No Access application. The domain is declared |
   **The repository's settings that the release rests on**, read in GitHub before the card, because the workflow's file cannot
   state them:

   | Setting | Must be |
   | --- | --- |
   | Environments, `production`: deployment branches | `main` and no other; no self-review, wait or reviewer is relied on |
   | Where `CLOUDFLARE_PRODUCTION_DEPLOY_TOKEN` is | In that environment alone, never a repository or organization secret |
   | Actions, General: fork pull requests | Approval required for all outside collaborators; **no** write token and **no** secrets sent to forks' workflows (both boxes off) |
   | Actions, General: workflow permissions | Read repository contents; Actions may not create or approve pull requests |
   | Branches: `main` | A push needs a pull request, force pushes and deletion are off. Whoever may push to `main` can start a release |
   | Collaborators | Who may write. **Anybody who may write may also run an old run again**, for 30 days, at that run's own commit and with that commit's workflow; a path filter does not stop it. A re-run of a finished release deploys its older commit again, and the check then says so. Give write to nobody who should not release |
   | Actions: workflow runs | Who may delete one is who may write. Never delete a run of `production.yml` (section 7) |
   | Workers Builds | Not connected (above) |

   `plan` changes nothing of the stage, but like every Alchemy run it uploads a temporary edge preview to read its state
   store's token.
4. **The contact address** receives mail that somebody reads (section 11).
5. **The preview rehearsal** (section 2) passed on the head the card is about.
6. **The data** to load is fresh and reviewed (C3), and its file is on the operator's machine.
7. **The card** says that the merge releases production: checks, one deploy, one check of the live site; that no step can
   change a firewall rule or DNS; that sign-up stays closed until its own decision; and that **each later merge that changes
   `stack/` or the workflow releases production and its card says so**.

## 2. The preview rehearsal

Systems-only staging. It never binds a domain and never touches `production`. `<subdomain>` is the account's own, which
no public text says.

1. **Names free:** section 1, step 3, for `preview`.
2. **The window.** The provider uploads the Worker and turns `workers.dev` on before it makes the Access application. So
   first make a temporary self-hosted Access application for `*civic-docket-preview.<subdomain>.workers.dev` whose only
   policy denies everyone (wider token, or the dashboard).
3. `bun run plan:preview`. It may create only `Database`, `SignupClientKey`, `Verifier`, `Website` with its bindings, and
   `Website/Access`; never a domain, a route, an update or a delete.
4. `bun run deploy:preview`. The first time the migration meets D1 itself.
5. **The door.** Anonymous requests for `https://civic-docket-preview.<subdomain>.workers.dev/`, `/api/health`,
   `/robots.txt` and a version preview URL are refused (403, or a redirect to Access), before and after the temporary
   application is deleted. Delete it and ask again. For up to two minutes a new name can answer as nobody's (404 without
   `x-commit-sha`): not the Worker; ask again. Then rotate the verifier's secret
   (`POST /accounts/{account}/access/service_tokens/{id}/rotate`), keep both values in the shell's memory, and export them
   as `CF_ACCESS_CLIENT_ID` and `CF_ACCESS_CLIENT_SECRET`, never typed into a command. A wrong secret is refused.
6. **The load, and that it is one transaction** (section 6). Each command prints `Stage: preview` first.

   | Do | Expect |
   | --- | --- |
   | `bun run load <a refused file> --stage preview`, for a truncated file, a file with a field called `owner`, and one with a meeting of a board its town does not list | Refused before any call; `/api/health` still says `"docket":null` |
   | `bun run load <file> --stage preview` | `Release 1: …` with the file's counts; `/api/health` names release 1, its items and towns |
   | The same command again | `Release 1 is this file already (… items, … meetings, … towns, … boards); nothing was written.` |
   | A file with fewer than 80% of the items, without and then with `--shrink "<why>"` | Refused; then loaded, with the reason in `releases`. Load the real file again |
   | Kill: start a load of a changed file and kill its process group 0.05, 0.1, 0.2, 0.25, 0.3 and 0.5 seconds after `Loading …` (the commands are below; the batch is done within half a second, so a later kill shows nothing) | After each, `/api/health` and `bun run report --stage preview` name the old release whole or the new one whole. Run the same command again: it loads, or says that it is there already |
   | Two at once: two changed files, started together | One loads; the other fails whole (`UNIQUE constraint failed: releases.seq`), and says which release is there |
   | `bun run load <file> --stage production` with the preview file's token | Refused: no `--production-approved` |
   | `bun run load <file> --stage production --production-approved $(git rev-parse HEAD)`, before production exists | Refused: no such Worker |

   The kill, in a folder outside the repository (`$OLDPWD` is `stack/` after `cd`), with `changed.json` the changed file there
   and `AFTER` the seconds. The load, its local Worker and Wrangler's process are one process group, whose number is in
   `load.pid`; the minus sign kills the group:

   ```sh
   rm -f load.pid load.log
   setsid bash -c 'echo $$ > load.pid; cd "$1" && exec bun scripts/load-docket.ts "$2" --stage preview' - "$OLDPWD" "$PWD/changed.json" > load.log 2>&1 &
   until grep -qs '^Loading' load.log; do sleep 0.05; done; sleep "$AFTER"; kill -KILL -- "-$(cat load.pid)"
   pgrep -g "$(cat load.pid)"   # nothing is left
   ```

7. `APP_RELEASE=$(git rev-parse HEAD) bun run check:production https://civic-docket-preview.<subdomain>.workers.dev preview`
   is green. Access sets its own cookie, `CF_Authorization`, on every answer it lets through, so this mode alone ignores a cookie
   of exactly that name; any other cookie fails it, and on the domain that one does too.
8. **Sign-up.** Only with made-up addresses at `example.com`.

   | Do | Expect |
   | --- | --- |
   | `bun run signup --stage preview open` | Reads back `open`; the page shows the form (Access lets the verifier in: a browser needs both headers) |
   | Sign up six times from one machine within an hour | Five stored, the sixth 429 with `Retry-After` |
   | 61 calls of one function in a minute, one after another | A 429 (the limit is approximate: say at which call) |
   | "Tell me when paid …", then "Remove my address" | Recorded once; the row is gone |
   | `bun run report --stage preview` | Counts only |
   | `bun run signup --stage preview closed` | Reads back `closed`; the page says that sign-up is not open, and a kept call is refused (403) |

   Then the clean-up of the test sign-ups, on the preview's database and no other. `NAME` must be the preview's, or stop:

   ```sh
   DB=$(cf "/accounts/$ACCOUNT/workers/scripts/civic-docket-preview/settings" | jq -r '.result.bindings[] | select(.type == "d1" and .name == "DB") | (.id // .database_id)')
   NAME=$(cf "/accounts/$ACCOUNT/d1/database/$DB" | jq -r .result.name); echo "$NAME"
   case "$NAME" in civic-docket-Database-preview-*) for T in signups signup_attempts counters; do cf "/accounts/$ACCOUNT/d1/database/$DB/query" --data "{\"sql\":\"DELETE FROM $T\"}" | jq -c '[.success, .result[0].meta.changes]'; done;; *) echo "not the preview";; esac
   bun run report --stage preview   # submissions 0, signups 0, signup_open false, no requests
   ```
9. **Withdrawal at the edge.** Ask for two items as a browser does, twice each. Load a file without them (above 80%). Both
   answer 410 at the next request, from two networks, with no `cf-cache-status: HIT` before or after and
   `must-revalidate` on every page. Load the whole file again: 200.
10. **Headers at the edge.** The stylesheet, a script and `/favicon.svg` carry every header of `public/_headers`; a page asked
    for with `Accept: text/html` says `no-transform` and holds no script of anybody else's. (`check:production` reads both.
    The preview's host is not in the zone; the domain is read again at the launch.)
11. **The cost of reading.** Crawl every sitemap URL with the verifier's headers (at most four at a time; 0 errors), then read
    what it cost, per kind of page, and write it into the record. The read credential is another one: an account-owned token
    with **Account Analytics Read** and nothing else ([SQL API](https://developers.cloudflare.com/analytics/analytics-engine/sql-api/),
    read 2026-11-25), in a shell of its own (`cf` and `ACCOUNT` as at the top). Neither the preview file's permissions nor the
    deploy token's include it, and neither should. The same token reads the GraphQL numbers:

    ```sh
    cf "/accounts/$ACCOUNT/analytics_engine/sql" --data "SELECT blob3 AS route, sum(_sample_interval) AS n, quantileWeighted(0.5)(double4, _sample_interval) AS rows_p50, max(double4) AS rows_max, quantileWeighted(0.95)(double2, _sample_interval) AS ms_p95 FROM civic_docket_requests WHERE blob1 = 'preview' AND timestamp > NOW() - INTERVAL '1' HOUR GROUP BY route"
    ```

    Weekly browser vs. bot page views by `pageKind` (`blob8`) and `referrerBucket` (`blob10`), using the same read-only
    Account Analytics Read token:

    ```sh
    cf "/accounts/$ACCOUNT/analytics_engine/sql" --data "SELECT blob8 AS page_kind, blob9 AS caller_class, blob10 AS referrer_bucket, sum(_sample_interval) AS n FROM civic_docket_requests WHERE blob1 = 'production' AND blob3 = 'ssr' AND blob4 = 'GET' AND double1 = 200 AND blob8 <> '' AND timestamp > NOW() - INTERVAL '7' DAY GROUP BY page_kind, caller_class, referrer_bucket ORDER BY page_kind, caller_class, referrer_bucket"
    ```

    CPU per request: the Worker's Metrics page, or the GraphQL Analytics API's `workersInvocationsAdaptive`
    (`quantiles { cpuTimeP50 cpuTimeP99 }`).
12. **The logs.** The Worker's log lines are our records and nothing else: no URL, query, address or email. Invocation logs
    are off (`cf "/accounts/$ACCOUNT/workers/scripts/civic-docket-preview/settings" | jq .result.observability`).
13. No temporary application is left; anonymous and wrong-secret requests are refused on both forms of the address.

## 3. The launch

The owner's yes merges the launch pull request (section 12) into `main`, and `production.yml` starts. It is the only way
production is deployed; the guard refuses it anywhere else.

| Step in the run | What it does | If it fails |
| --- | --- | --- |
| Install, audit, Biome, build, the four checks | On the exact commit, with no credential | Nothing happened |
| Deploy production | Alchemy applies the stage with the domain declared and `workers.dev` off | The old version keeps serving, or the new one, as the apply left it |
| Check `https://civicobservatory.com` | `scripts/check-production.ts https://civicobservatory.com release`: this commit is served, the data's counts agree, and the block answers from outside | The run is red; the new version stays. Section 7 |

Every later release is these steps and nothing else. The run never touches the data or the switch, and never moves the
domain: a failed check leaves the new version serving and the run red. **Loading during a run is not allowed**, nor opening
sign-up, nor any other write to the database: the release checks are not one snapshot (they read health, the sitemap, a head
of every page, then some pages whole), so a load in between can fail a correct release or pass data that no check saw. Load
before or after a run, never in it.

A release check reads about 30 pages whole and about as many first pages of filtered lists (every kind, board and town, whose
counts must add up to the items). The live check retries for up to five minutes while the edge switches over. Those reads
count as page requests in the report; the rest of the sitemap is asked for by its head, which is not counted. Leave the day
of a release out of a count of readers.

**A run that did not finish** (its machine died) is run again with `gh run rerun <run id>`, or the next push does it: it
deploys and checks the live site.

**What the run prints is public**, so the steps that hold a credential or read an answer print a closed vocabulary of this
repository's own (`scripts/public-log.ts`): which call, by a name of ours; the HTTP status; numeric error codes; counts, our commit,
instants; what it means for the run, and what to do. Never a provider's words: no message, no body, no header's value, no name of a
Worker, a person, a project or a path that is not one this file knows. A sentence can only be made of text written in these
scripts and of values of those kinds. No step reads or prints the account's `workers.dev` subdomain. Alchemy's output passes a list of allowed lines (`scripts/alchemy-output.ts`: the stage, our
resources by name, its own status words, counts, durations, our commit); the rest is replaced by how many lines are not shown. An
error nobody caught is printed as its class alone. `check:release` gives every field of every answer, and Alchemy's text, words that
occur nowhere in these scripts, in 4xx, 429 and 5xx, in failures and in cancelled steps, and compares every word of the whole
output with the scripts' own.

**What the log does not say, an operator can read** on their own machine: `check:production` run there writes the full text of
each such answer to a file of mode 600 in the machine's temporary folder, outside the repository, and prints its path. What
Alchemy said of a failed apply: `bun run plan:production`, whose output is not filtered there. Do not paste either anywhere public.

## 4. After the merge

The run is green and the domain is on the new Worker. Read, and record:

1. `gh run view` of that run: every step. Read its whole log once as a stranger would.
2. `https://civicobservatory.com` answers with this commit, and `/_serverFn/x` is 403 (the block stays on).
3. `APP_RELEASE=<merge commit> bun run check:production https://civicobservatory.com release` from another machine.
4. The Worker's bindings (`cf "/accounts/$ACCOUNT/workers/scripts/civic-docket-production/settings" | jq '.result.bindings[] | {name, type, namespace_id, simple}'`):
   `DB`, `REQUEST_RECORDS`, `SIGNUP_CLIENT_KEY` (`secret_text`), `LIMIT_CALLS` (860301, 60 in 60 s), `APP_ENV`, `APP_RELEASE`,
   `ASSETS` (the static files) and five plain-text values that Alchemy adds, `ALCHEMY_CLOUDFLARE_ACCOUNT_ID`, `ALCHEMY_PHASE`,
   `ALCHEMY_STACK_NAME`, `ALCHEMY_STAGE` and `ALCHEMY_WORKER_NAME` (none is secret, and the site never returns them), and
   nothing else. `…/subdomain` says both `false`.
5. `bun run report --stage production`: sign-up closed, 0 sign-ups.
6. A browser: home, a filter, an item, its town, method, privacy: no console error. A phone.
7. The log lines and `civic_docket_requests`: no URL, query, address, email, raw user-agent, or raw referer host.
8. `https://civicobservatory.com/_serverFn/x` is 403.
9. **IndexNow (once, only when approved on the launch card):** first verify with `bun scripts/submit-indexnow.ts --dry-run`
   that the live key file and `/sitemap.xml` pass, then run `bun scripts/submit-indexnow.ts --send` once to submit the live
   sitemap URLs to IndexNow (`200` or `202` expected; never retry automatically). Never run on non-production stages.

The old Worker and its data are deleted on their own card (section 10).

## 5. Sign-up, open and closed

The switch is a row in production's D1; no deploy turns it. Opening it is its own decision of the owner, after the launch:

```sh
bun run signup --stage production open --production-approved <the deployed commit>
bun run signup --stage production closed --production-approved <the deployed commit>
```

One statement, then a read back that is printed. Closing takes effect at the next call. If it says that the settings row is
missing, the docket is closed and takes no sign-up, and nothing was changed: put the row back, closed, with the stage's
token (`DB` and `NAME` as in section 2, step 8, for the stage it is about), then run the command again:

```sh
cf "/accounts/$ACCOUNT/d1/database/$DB/query" --data '{"sql":"INSERT INTO settings (id, signup_open) VALUES (1, 0)"}' | jq .success
```

`/api/health` says `open` only when the row does and the Worker has its key. `bun run report --stage production`
prints counts only, with page requests by UTC day. Before opening: the contact address answers, `SIGNUP_CLIENT_KEY` is bound (section 4), and `check:production
… release` is green.

## 6. The load

`bun run load <file> [--shrink "<why>"] [--stage preview|production [--production-approved <commit>]]`. Its first line says
the stage. Without `--stage` it is the local database.

1. The whole file is read and refused on this machine first (`README.md`, "Data"), before any call.
2. The stage's Worker is asked for what it is: its `APP_ENV` is the stage, its `DB` is one D1 database, and that database's
   name is the one Alchemy gives this app's database of this stage. For production its `APP_RELEASE` must be the commit of
   `--production-approved`. Anything else is refused.
3. A connection to that one database is opened, its tables are compared with this app's, and the load is **one `DB.batch()`
   of the D1 binding**, which [is one transaction](https://developers.cloudflare.com/d1/worker-api/d1-database/#batch) (read
   2026-11-25).
4. If the answer is lost, the current release is read again and said. A killed client: run the same command again.
   **"Already there"** is said only after counting: items, meetings, towns and boards as stored against the file's. Where they
   differ, the stored release is damaged: the command says so, writes nothing and ends with 1. Then find out who wrote to the
   database; load another reviewed file (a file with the same content counts as already there), or go back with
   [Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/).
5. **Nothing acts later than ten minutes**, and no clock of this machine is trusted for that. The read of the current release
   takes the time from the database itself; the batch holds that time, and the database refuses the whole batch if it arrives
   more than ten minutes away from it, however it was delayed. The connection's own Worker answers nothing after ten minutes
   counted from the time Cloudflare's API gave, so a preview that a killed client left behind can do nothing. A message about an
   uncertain outcome names that time by the database's clock and by this machine's; after it, what the database says is what is
   there. The switch (section 5) is held to the same.

**How it connects, and why.** Read 2026-11-25:

| Way | One transaction | What it exposes | Taken |
| --- | --- | --- | --- |
| [Remote bindings](https://developers.cloudflare.com/workers/local-development/#remote-bindings): a local Worker whose `DB` is the remote database, through Wrangler's own remote proxy (what `startRemoteProxySession` starts, with a deadline in front of it: `scripts/remote-proxy.ts`) | Yes. The binding sends a batch as one request, and Wrangler's proxy passes that request on to the same D1 service unchanged (`check:load` runs that proxy and counts) | Nothing is deployed. While the command runs: a proxy on this machine's loopback, without a password, that can run any statement on this one database; and an edge preview of the proxy, which answers only with the session's token. Measured on the edge, 2026-11-25, with such a preview of a name that is not deployed: it answers with its token at once and 404 without, and the name stays undeployed. The loopback one ends with the command, the preview at the latest after ten minutes, and nothing has to be deleted | **Yes** |
| A one-off operator Worker, deployed, used once with a one-time secret, deleted | Yes | A public address bound to the production database for seconds to minutes, and for as long as it takes if the client is killed before it deletes it. It is a deploy past the guard | No |
| D1's REST API | Its reference says nothing of a rollback | Nothing new | No |
| `wrangler d1 execute --file` ([import](https://developers.cloudflare.com/d1/best-practices/import-export-data/)) | A file's statements, not this batch with its bound values and its two guards; what a failed import leaves is not what one transaction leaves | Nothing new | No |

So run it on a machine nobody else uses at that moment. Reads and writes cost what D1 always costs; the load says how many
rows it wrote. Limits that matter ([limits](https://developers.cloudflare.com/d1/platform/limits/), read
2026-11-25): a statement of the batch is under 100 KB and a bound value under 2 MB (pieces are 80 KB), and each statement
under 30 seconds.

**Cloudflare Access.** If Access covers the whole account's `workers.dev` names, the pinned Wrangler cannot pass it without a
person ([as documented](https://developers.cloudflare.com/workers/local-development/#connect-to-access-protected-workers)),
and the session fails before anything is read or written. The rehearsal (section 2, step 6) shows which it is;
on 2026-11-25 it connected. Nothing is named `civic-docket-load` in the account: it is the name of the edge preview alone, and is never deployed.

**Wrangler's version.** From 4.72.0 (2026-03-10) Wrangler takes the token that the API gives for a session when the session's
exchange address does not answer
([changelog](https://github.com/cloudflare/workers-sdk/blob/main/packages/wrangler/CHANGELOG.md), #12771, read 2026-11-25).
Versions before it stop there. On 2026-11-25 that address answered 400 on this account, and 4.59.2, the pin until then, could
not connect ("Could not create remote preview session"); nothing was read or written. `check:load` plays the API as the edge
answers it.

## 7. Rollback

The owner's call. The domain is declared on the production Worker by `alchemy.run.ts`; nothing moves it, and nothing gives it
back to the old Worker. Never run the old app's own deploy while the docket is live.

**A failed run** before the apply changed nothing. After the apply, a failed live check leaves the new version serving and
the run red: fix forward, or roll back as below. Run the job again when its cause is known (`gh run rerun <run id>`, which
deploys that run's own commit again).

**A bad release:** disable the workflow (`gh workflow disable production.yml`), end any run that goes on (`gh run list
--workflow production.yml --limit 5`, `gh run cancel <id>`, wait until it has ended), close the switch (section 5) if needed,
and either redeploy the previous commit (re-run its last green run, or revert in a pull request) or roll the Worker back to
the version before (`VERSION` from the first command):

```sh
SCRIPT="/accounts/$ACCOUNT/workers/scripts/civic-docket-production"
cf "$SCRIPT/deployments" | jq -c '.result.deployments[:6][] | {created_on, versions}'
cf "$SCRIPT/deployments" --data "{\"strategy\":\"percentage\",\"versions\":[{\"percentage\":100,\"version_id\":\"$VERSION\"}]}" | jq -c '.success, .errors'
```

Enable the workflow again once the cause is fixed. Migrations and data are not rolled back. **Bad data** is replaced by
loading the earlier file again (`--shrink` if it is much smaller); D1's [Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/)
is the last resort, because it takes sign-ups back too.

**The block is gone.** Put it back in the dashboard. The release check fails on the domain until then.

**The domain is on no Worker.** Attach it again by deploying production (`alchemy.run.ts` declares it), then read it back
with `APP_RELEASE=<the deployed commit, all 40 characters> bun run check:production https://civicobservatory.com release`
(as in section 4).

## 8. Later releases

One pull request, one card that says the merge releases production, one run: checks, apply, check. A migration is applied
before the new version serves, so it must be safe for the version still running. Never edit an applied migration.

## 9. Rotations

- **Deploy token,** before its end date: mint a fresh one with the same groups, write it over the operator's copy and the
  environment's secret, then delete the old one.
- **The verifier's secret** is rotated whenever it is used (section 2, step 5).
- **The sign-up key** (`SignupClientKey`) lives in Alchemy's encrypted state. Renaming that logical ID mints another; callers'
  counts of the current hour start again, and nothing else changes.

## 10. Retiring the old Worker

The one-time cutover finished on 2026-12-17 and `civicobservatory.com` is served by `civic-docket-production`. The cutover's
steps, the give-back and `scripts/production-domain.ts` are gone from `production.yml` and the scripts, so no later run can
name the old Worker. What remains is the deletions, on a card of their own, because they delete things: the old Worker, its
data, its sign-in and payment vendors' projects, and the environment's older secrets. The block goes last, if at all;
whoever removes it also changes `check-production.ts`, which expects 403 on `/_serverFn`.

## 11. The contact address

`hello@civicobservatory.com` is on every page, and receives nothing: the zone has no MX record (public DNS, 2026-11-25).
Before the card can say that the site is ready:

1. [Email Routing](https://developers.cloudflare.com/email-routing/get-started/enable-email-routing/) (read 2026-11-25), in the
   dashboard: onboard `civicobservatory.com`. It adds MX, SPF and DKIM records to the zone, which are shown before they are
   made. This is the one change to the zone's DNS, it is a step of the card, and no release touches it.
2. Add the owner's mailbox as a destination address. Cloudflare sends it a message, and the owner follows its link.
3. A rule: `hello@civicobservatory.com` to that destination. No catch-all.
4. Send a real message from another provider's mailbox, and one that a visitor's reply would be. Both arrive in the inbox, not
   in spam; the owner answers one. Write the date into the record, never the mailbox.

## 12. Turning it on (the launch pull request, C4)

**Done.** `production.yml` is on `main` and the cutover finished on 2026-12-17 (section 10). This section is the record of
how it was turned on; nothing in it is a step any more.

`production.yml` is in this branch and starts on a push to `main`, so nothing starts it until its file is on `main`: GitHub
reads a push's workflows from the commit that was pushed. This branch is never pushed to `main`. The launch pull request:

- merges the docket's branch into `main`, with `stack/` and `.github/workflows/production.yml` in it. Its own merge commit
  is the first push that carries the workflow, and it changes `stack/`, so it starts the first run;
- changes the root `README.md`, which still says that no merge deploys.

`production.yml` starts only for pushes that change `stack/**` or the workflow itself
([path filters](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#onpushpull_requestpull_request_targetpathspaths-ignore),
read 2026-11-25). It leaves out all of the root app (`src/`, `server/`, `scripts/`, `migrations/`, `public/`, `wrangler.jsonc`, the
root `package.json` and `bun.lock`), `docs/` and `deploy.yml`. So after a merge that changes only those, production rightly
serves an older commit than `main`'s head: compare the live commit with the last commit that touched the two paths
(`git log -1 --format=%H main -- stack .github/workflows/production.yml`). `deploy.yml` keeps its two jobs for pull requests and
`main`; it has no secret and deploys nothing.

**Removed ahead of the launch pull request:** the root `package.json`'s `infra:staging` script (and root `alchemy` 0.94 devDependency) and the root `alchemy.run.ts`. They used Alchemy 0.94 without this folder's guard, and could have put an old staging Worker on `workers.dev` with no Access in front of it. Now "nothing deploys but through the guard" holds for the whole tree, and the root app is deployed by nothing any more.

## 13. Record

Fill one row per read. Times, counts and commits only.

| Check | Result |
| --- | --- |
| Head, CI, the checks of section 1, step 1 | |
| Deploy token: groups, end date, what it cannot read | |
| Reads of section 1, step 3 | |
| Contact address: a message received | |
| Preview: plan, deploy, the door before and after | 2026-11-25, first deployed at 69c7bca, everything below at 245a3b0. 5 to create and nothing else, 20 s. A probe twice a second through the first deploy saw 404 and then Access, never the Worker. Ten requests on both forms of the address refused, before and after the temporary application went, with no token and with a wrong secret |
| Preview: load, refusals, kill, two at once | At 69c7bca no session opened (Wrangler 4.59.2, section 6); at 245a3b0: three refused files, with the same words without a network. First load (with these pins, before they were committed) 363 items, 160 meetings, 13 towns, 64 boards, 2,037 rows, 6 s; a replacement 3,726 rows, 5 s; the same file again wrote nothing. 280 items refused, then loaded with a reason. Kills after 0.02, 0.05, 0.1, 0.15, 0.2 and 0.25 s left the old release whole, after 0.3 and 0.5 s the new one; after 1, 2, 3 and 5 s it was done. Two at once: one loaded, the other `UNIQUE constraint failed: releases.seq`. Production refused, without the approval and with no Worker there. Nothing named `civic-docket-load` |
| Preview: release check; sign-up; withdrawal; headers | Green. Sign-up in Chromium: five stored, the sixth 429 (`Retry-After` 3598), intent once, removal, report without an address, 429 at call 63 of a function, closed 403; cleaned up. Two items: 200 twice, 410 at the next request on both forms of the address and in Chromium, none of their fields on the 410 page, 200 after the whole file. From one network only. Seven declared headers on three static files; the page `no-transform`, with this app's script alone |
| Preview: rows read, ms and CPU per kind of page | 380 pages of the sitemap, four at a time, 6 s, 0 errors. Rows read: an item 2, a list at most 1,122, the sitemap 376, health 378. Worker ms p50 16, p95 32; CPU p50 5.3 ms, p99 25.5 ms. Log lines and records: none of the words, addresses or URLs that were sent |
| Launch: run, commit, minutes, the load's line | |
| After: holder, block, bindings, report, browser, log | |
