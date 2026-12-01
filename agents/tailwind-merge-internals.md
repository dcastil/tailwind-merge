# tailwind-merge internals guide

This file is a practical map for agent-driven changes in this repo.

Since the 2026-08-10 monorepo migration the library lives in `packages/tailwind-merge/`; all `src/`, `tests/`, `docs/`, and `scripts/` paths in this file are relative to that package directory unless a path starts with `packages/` or `.github/`.

Links from the library's `docs/` to repository-wide files must traverse three parents; for example, `../../../.github/CONTRIBUTING.md`. Resolve relative links from the owning document after moving files, not from the repository root.

## How merge execution works

1. `twMerge` in `src/lib/tw-merge.ts` is created via `createTailwindMerge(getDefaultConfig)`.
2. `createTailwindMerge` in `src/lib/create-tailwind-merge.ts`:
    - lazily builds config utils on first call,
    - joins inputs via `twJoin`,
    - caches final joined-input results,
    - calls `mergeClassList` on cache miss.
3. `mergeClassList` in `src/lib/merge-classlist.ts`:
    - parses classes,
    - walks from right to left so "last class wins",
    - resolves class group IDs and asymmetric conflicts,
    - keeps non-Tailwind/external classes untouched.
4. `createClassGroupUtils` in `src/lib/class-group-utils.ts`:
    - compiles class definitions into a recursive map + validator list,
    - maps class names to class group IDs,
    - assigns arbitrary properties (`[key:value]`) synthetic group IDs prefixed with `ARBITRARY_PROPERTY_PREFIX` (e.g. `arbitrary..key`) so distinct properties conflict independently,
    - returns conflicting groups, including postfix-modifier conflicts.
5. `createParseClassName` in `src/lib/parse-class-name.ts`:
    - parses stacked modifiers with bracket/paren depth tracking,
    - supports important modifier (`!`) and legacy v3 position,
    - supports optional prefix and `experimentalParseClassName` override.
6. `createSortModifiers` in `src/lib/sort-modifiers.ts`:
    - alphabetically sorts non-sensitive modifiers,
    - preserves placement around arbitrary/order-sensitive modifiers.

The unstable tooling entry point also exports `createClassGroupLookup` from `src/lib/class-group-lookup.ts`. It runs one candidate through `mergeClassList` with an observing class-map function and returns every successful lookup, including a slash class's intermediate base. The configurator uses this to preserve lookup dependencies during pruning. Keep this instrumentation outside the normal merge path; it is an adapter for build-time inspection, not a second implementation of modifier or lookup semantics. Both built ESM/CJS export checks exercise it.

## Performance constraints in hot-path code

The hot paths are `src/lib/merge-classlist.ts` and `src/lib/class-group-utils.ts`; `src/lib/parse-class-name.ts` runs per class on cache misses. When editing these files, preserve the existing V8-oriented patterns:

- Keep call sites monomorphic: functions are deliberately split per input type (see the `create*` factories and the "monomorphic" comments in `class-group-utils.ts` and `parse-class-name.ts`); do not merge them back into one polymorphic function.
- Keep object shapes consistent: always define optional properties explicitly (as `undefined`/`null`) so objects created in different branches share a hidden class; result objects are built through factory functions for this reason.
- Pre-allocate arrays where the final length is known (see `concatArrays` in `src/lib/utils.ts`) instead of spreading or pushing, and return shared constants like `EMPTY_CONFLICTS` instead of fresh empty arrays.
- Avoid adding function calls or allocations in hot loops when an inline check works.

## Files to edit by intent

- Add or change Tailwind utility support:
    - `src/lib/default-config.ts`
    - Usually paired with tests in `tests/tailwind-css-versions.test.ts` and focused utility tests.
    - For a full Tailwind CSS version update, follow `agents/tailwind-css-version-update.md`.

- Change conflict behavior:
    - `src/lib/default-config.ts` (`conflictingClassGroups`, `conflictingClassGroupModifiers`)
    - `tests/class-group-conflicts.test.ts`
    - `tests/conflicts-across-class-groups.test.ts`

- Any `default-config.ts` change also flows into `packages/configurator`: its emitted-module snapshots (`tests/__snapshots__/**/*.snap.ts`) copy the default config's groups and conflicts, and the vanilla-coverage ratchet lists the default config's gaps (see [configurator development](./configurator.md#debugging-and-validation)). Run the configurator suite and review both snapshot diffs.

- Change parser/modifier behavior:
    - `src/lib/parse-class-name.ts`
    - `src/lib/sort-modifiers.ts`
    - `tests/modifiers.test.ts`
    - `tests/arbitrary-variants.test.ts`
    - `tests/experimental-parse-class-name.test.ts`

- Change config extension APIs:
    - `src/lib/extend-tailwind-merge.ts`
    - `src/lib/create-tailwind-merge.ts`
    - `src/lib/merge-configs.ts`
    - `tests/create-tailwind-merge.test.ts`
    - `tests/extend-tailwind-merge.test.ts`
    - `tests/merge-configs.test.ts`
    - `tests/type-generics.test.ts`

- Change validators:
    - `src/lib/validators.ts`
    - `tests/validators.test.ts`
    - Any impacted arbitrary-value tests

## Testing strategy in this repo

- Unit/behavior tests are granular by feature area in `tests/*.test.ts`.
- Color-function regression tests should verify preservation of length utilities and replacement of other colors in `tests/colors.test.ts`. `colorFunctionRegex` in `src/lib/validators.ts` is the single list of color functions: both the length validator and the mask position validator exclude values matching it, so extend that list instead of adding a utility-specific copy. Tailwind's own detection differs in one place: inside mask stops it treats `contrast-color()` and `device-cmyk()` as positions, which tailwind-merge accepts because such a class only produces a broken gradient.
- Mask axis conflicts are directional: each `mask-image-x-*` group overrides its left/right counterparts, and each `mask-image-y-*` group overrides top/bottom. A later edge class doesn't remove an earlier axis class: Tailwind emits edge rules after axis rules for both stop positions and stop colors (as it does for `border-r-*` after `border-x-*`), so the later edge class refines the axis. Keep `from`/`to` and position/color groups independent, with regressions in `tests/mask-image.test.ts`. The configurator copies these conflicts into emitted modules, so changes also require reviewing and updating its file snapshots.
- Mask stop arbitrary values need the mask-specific position validators: lengths, numbers, angles, and unlabeled variables are positions, while colors must remain independent. Generic background-position validators only recognize position labels and would misclassify these mask positions as colors. Keep changes scoped to masks; the configurator also serializes the validators into its emitted-module snapshots.
- `tests/tailwind-css-versions.test.ts` is the compatibility anchor for Tailwind feature coverage by version.
- `tests/docs-examples.test.ts` enforces that documented `twMerge(...) // -> ...` examples stay correct. Its extraction regex supports a limited set of characters (for example, `/` in arguments is excluded); verify new examples are collected and update the assertion count when adding supported examples.
- `tests/public-api.test.ts` guards runtime exports and broad type usage.
- `tests/tw-merge.benchmark.ts` is for performance benchmarking (`pnpm bench`), not correctness gating in CI. Since Vitest 5, benchmarks run through the `bench` fixture of a test (`bench(...).run()`); the top-level `bench()` export is gone. All benchmarks share one `test('twMerge')` without a `describe`, because CodSpeed builds a benchmark's ID from the file, the test names and the benchmark name, and this keeps the IDs from before Vitest 5 (`tw-merge.benchmark.ts::twMerge::init`) and with them the performance history. Benchmark hooks must be synchronous: for synchronous benchmarks the CodSpeed plugin calls `beforeAll`/`afterAll` without awaiting them. Vitest 5 also warns that the benchmarks access module export getters too often: the benchmarks import from `src/`, so every internal import goes through the module runner's getters. That overhead existed before and is part of every measurement, so results stay comparable over time; benchmarking the built `dist/` instead would remove it but change all baselines. When Vitest detects that it runs inside an AI coding agent, it switches to a minimal reporter that hides benchmark tables and console output; pass `--reporter=verbose` to see them.

Run a single test file or test by name with Vitest's filter syntax: `pnpm --filter tailwind-merge test:watch tests/modifiers.test.ts` or `pnpm --filter tailwind-merge test:watch -t "test name pattern"`.

Package-specific generation, scanning, and Vite test guidance lives in [configurator development](./configurator.md#debugging-and-validation) and [Vite plugin development](./vite-plugin.md#testing-and-remaining-coverage).

Vitest is set up as one project per package: each package's `vitest.config.mts` carries its aliases and plugins, and the root `vitest.config.mts` aggregates them (plus an inline project for `.github/actions/**/*.test.mjs`, since the local actions aren't workspace packages) so root `pnpm test` runs everything with coverage. Because collection is scoped to those projects, stray test files elsewhere in the repo — notably full repo copies in `.claude/` worktrees, which the pre-monorepo root config silently collected and ran as duplicates — never join the suite.

The root coverage configuration measures `packages/*/src/**/*.ts`, including the configurator and Vite plugin. In projects mode, package-local coverage settings do not control the aggregate report. Coverage is diagnostic, with no percentage threshold; use uncovered branches to guide behavioral tests rather than weakening assertions or padding the percentage. The Vitest report does not capture code executed by spawned CLI/build processes, so interpret unmeasured entrypoints alongside their integration tests.

Recommended local sequence for non-trivial changes:

1. `pnpm lint`
2. `pnpm test:types`
3. `pnpm test`
4. `pnpm --filter tailwind-merge build`
5. `pnpm --filter tailwind-merge test:exports`

## Build and packaging

- Build uses Rollup (`scripts/rollup.config.mjs`) to produce:
    - ESM and CJS bundles,
    - ES5 variants,
    - unified type declarations.
- The `build` script passes Rollup `--forceExit` because the TypeScript Rollup plugin can leave referenced file-watch handles open after a non-watch build has already written all outputs.
- Babel 8 performs the final target-specific transforms for all four JavaScript bundles. Its `@babel/preset-env` `bugfixes` behavior is unconditional, and the removed `loose: true` option is preserved through top-level assumptions plus the `transform-typeof-symbol` exclusion in `scripts/rollup.config.mjs`. The config deliberately replaces the migration guide's `arrayLikeIsIterable` with `iterableIsArray` because Babel disallows enabling both and every transformed spread and destructuring operand is an array; this suppresses generic iterable helpers and keeps the generated JavaScript bundles equivalent in size and behavior to the Babel 7 bundles.
- TypeScript 6 requires the source `rootDir` to be explicit when declaration output is redirected by Rollup, so `tsconfig.json` fixes it to `src`. Module resolution uses `Bundler`, matching the Rollup build and avoiding the deprecated `Node`/`node10` resolver.
- Export smoke tests:
    - `scripts/test-built-package-exports.cjs`
    - `scripts/test-built-package-exports.mjs`
    - Both scripts execute the default and ES5 bundles so build-tool upgrades cannot break only the legacy entry point unnoticed.
- `pnpm test:types` type-checks both the source and the test suite with the development compiler. `scripts/typescript-compatibility/consumer.ts` separately compiles the built declaration bundle with the `typescript-compat` compiler alias pinned to TypeScript 3.8.3. `pnpm test:exports` includes the compatibility check because TypeScript 3.8 is the documented minimum consumer version; keep the alias excluded from Renovate updates and treat any increase to this floor as a major-version change.
- `scripts/update-readme.mjs` (run in the `version` script via `zx`) generates two targets from `docs/README.md`: the package `README.md` shipped to npm, and the section between the `tailwind-merge-docs` markers in the repo-level `README.md`; it fails the version step loudly when the repo README's markers are missing.
- The `version` script also runs the repo-wide `scripts/update-pinned-links.mjs` (repo root, dependency-free Node; the vite package additionally runs `scripts/pin-readme-links.mjs`, see the release guide), which re-pins every link pinned to the package's newest existing tag onto the tag being released, verifying targets against the working tree and failing loudly — without touching anything — when a linked path no longer resolves. Older-tag links are deliberately historical and stay untouched, changelog directories are excluded from scanning entirely, and the `twm-historical` query parameter on a link shields it individually for the rare historical link elsewhere.

For the Vite package's tsdown build, workspace/published export split, and packed-consumer gate, read [Vite build and packaging](./vite-plugin.md#build-and-packaging).

## CI Behavior And Security

Treat this section as the source of truth for CI and publish security guardrails. Keep detailed CI guidance here instead of duplicating it in `AGENTS.md` unless a rule is critical enough to be visible before opening specialized docs.

- The repo uses a pnpm workspace rooted at `pnpm-workspace.yaml`; the root manifest is a private orchestrator (`tailwind-merge-monorepo`), the library is the `packages/tailwind-merge` workspace package, and `.github/actions/metrics-report` is a workspace package so action dependencies share the root lockfile.
- CI steps that target the library use `pnpm --filter tailwind-merge <script>`; build artifacts live at `packages/tailwind-merge/dist`, and `npm publish`/version-stamping steps run with `working-directory: packages/tailwind-merge` because npm operates on the manifest in its working directory.
- The metrics-report action measures the PR base branch by checking it out in place, so `.github/actions/metrics-report/src/utils/path.mjs` resolves the library root per call, falling back to the repo root for pre-monorepo base branches where the library manifest still sat there. `pnpm --filter tailwind-merge build` works on both layouts because the pre-monorepo root package carried the same name.
- Since pnpm 11, pnpm no longer reads pnpm-specific settings from `.npmrc` or the `pnpm` field in `package.json`; keep repository settings in `pnpm-workspace.yaml`. pnpm 12 also fails on settings in `pnpm-workspace.yaml` it doesn't recognize, so a misspelled setting no longer gets ignored silently. It also pins its own version in a separate first YAML document of `pnpm-lock.yaml` (`packageManagerDependencies` plus one integrity-pinned `@pnpm/exe.*` entry per platform), which is why a pnpm update touches the lockfile even when no dependency changes.
- CI enables Corepack so the root `packageManager` pin selects the pnpm version before every frozen install. For pnpm major updates, run both `pnpm install` and `pnpm install --frozen-lockfile` with the new pinned version, and commit any lockfile migration produced by the non-frozen install.
- `pnpm-workspace.yaml` sets `minimumReleaseAge: 4320` (minutes, i.e. three days) with `minimumReleaseAgeStrict: true`, so dependency versions must be at least three days old before pnpm installs them. It also allows the `esbuild` dependency build script because the metrics action imports esbuild directly.
- `.github/renovate.json` sets `minimumReleaseAge: "4 days"` (all datasources) so Renovate never proposes versions that pnpm strict mode would reject during lockfile updates; the extra day over pnpm's three days is a deliberate buffer against boundary races. If the pnpm cooldown changes, keep the Renovate value at least as large. Renovate exempts vulnerability alerts from its cooldown, but pnpm strict mode still blocks immature versions at install time; use pnpm's `minimumReleaseAgeExclude` if a security fix must land early.
- Peer dependency ranges are floors chosen by hand: the oldest version a package supports (for example the configurator's `tailwind-merge` peer starts at the first release with the API it uses, and the Next.js plugin's `next` peer at the release that added what it relies on). The global `rangeStrategy: bump` would raise them to every new release, so a `.github/renovate.json` rule sets `rangeStrategy: widen` for `peerDependencies`: Renovate leaves a peer range alone while new versions satisfy it and only proposes widening it when a version falls outside, which still needs validation before merging. Raise a peer floor by hand when the code starts depending on a newer version.
- `.github/workflows/test.yml` runs `pnpm lint`, `pnpm test:types`, `pnpm test`, `pnpm --filter tailwind-merge build`, `pnpm --filter tailwind-merge test:exports`, then each plugin's `build` and `test:exports` (`@tailwind-merge/vite`, then `@tailwind-merge/next`) — the plugin steps after the library build because the packed-tarball gates resolve tailwind-merge through its published dist and types. The Next.js package's Vitest project spawns real Next.js processes and builds the library itself when its dist is missing (its global setup), so `pnpm test` stays independent of the build steps' order.
- `.github/workflows/benchmark.yml` runs `pnpm --filter tailwind-merge bench` with CodSpeed tokenless uploads for this public repository; do not pass static CodSpeed upload tokens to jobs that execute PR benchmark code. The job runs on `ubuntu-latest`, and the CodSpeed runner only supports specific Linux distributions, so when GitHub moves `ubuntu-latest` to a new Ubuntu release the benchmark step fails with `Unsupported system` until the pinned CodSpeed action is bumped to a release that supports it (this happened with Ubuntu 26.04, fixed by CodSpeed v5.5.0).
- `.github/workflows/codeql-analysis.yml` runs CodeQL for both JavaScript/TypeScript and GitHub Actions workflows; the JavaScript job builds the library and both plugins with explicit package filters, since the workspace root has no build script. The Actions analysis uses the `security-extended` query suite to catch workflow-specific security issues. It also runs on PRs that touch `.github/actions/**` or `.github/workflows/**` so CI-control-plane changes are scanned before merge.
- Every workflow should declare explicit least-privilege `permissions`; read-only build/test jobs use `contents: read`, and write scopes should appear only on the jobs that need them.
- Pin every `actions/checkout` use to an immutable commit and set `persist-credentials: false` unless the job must push commits or tags through git; checkout receives the job token even in read-only jobs.
- `actions/checkout` v7+ blocks fork pull request code under `pull_request_target` and PR-triggered `workflow_run`; never set `allow-unsafe-pr-checkout: true`. Keep `label.yml` checkout-free, keep the metrics comment job on the base SHA, and keep release-comment workflow runs restricted to successful `push` events on `main`.
- Third-party GitHub Actions that receive secrets or write-capable tokens are pinned to full commit SHAs with comments showing the source tag or branch.
- Artifact handoffs intentionally pair `actions/upload-artifact@v7` with `actions/download-artifact@v8` because the two actions have different latest major versions; do not try to align their version numbers unless upstream releases change.
- Local JavaScript GitHub Actions use `runs.using: node24`; keep action scripts compatible with the declared runner and avoid runtime-fragile ESM features, such as JSON module import assertion syntax, when a simple filesystem read works across supported Node versions.
- `.github/workflows/metrics-report.yml` keeps PR code execution in a read-only `generate-report` job and posts comments from a separate `post-comment` job that checks out trusted base-repo code. The metrics report action itself only writes the generated comment body to the artifact path and must not post PR comments directly. If a transition PR introduces or moves the trusted posting script, the workflow should skip the `post-comment` job at the job level until that script exists in the base checkout rather than running PR-provided posting code with write permissions.
- `.github/workflows/npm-publish.yml`:
    - publishes `dev` tag builds of tailwind-merge and both plugins on `main` pushes: one build job builds all three (library first, topologically) and runs every `test:exports` gate, one OIDC job stamps the manifests with `scripts/stamp-dev-version.mjs` (dev version plus the plugins' exact pins on the library's same-commit dev version) and publishes the library before the plugins. The plugin core and the configurator have no dev release; they ship inlined in the plugin bundles. A new package joins these jobs only after its npm trusted publisher exists, since a publish step without one fails on every push (bootstrap in the release guide),
    - publishes production on release events, routing by the namespaced tag prefix (`tailwind-merge@*` and legacy `v*` map to `packages/tailwind-merge`, `@tailwind-merge/vite@*` to `packages/vite`, `@tailwind-merge/next@*` to `packages/next`, anything else fails),
    - the release build job builds the library alongside the released package (`pnpm --filter tailwind-merge --filter "$PACKAGE_NAME" build` — a plugin's test:exports needs the library's published shape; duplicate filters collapse for tailwind-merge releases, and pnpm's topological order builds the library before a plugin) and runs the released package's `test:exports` unconditionally, plus `test:library-release` for plugin releases (registry check that the packed tailwind-merge range's lowest version ships the unstable-entry-point imports; see the Vite and Next.js guides),
    - publishes with `pnpm publish --access public --provenance --ignore-scripts --no-git-checks` (plus `--tag dev` in the dev flow): pnpm applies `publishConfig` field overrides at pack time (the vite exports swap) and implements npm trusted publishing natively — it fetches the GitHub OIDC id-token, exchanges it per package at the registry, and publishes through npm's own libnpmpublish vendored inside pnpm. `--provenance` must be explicit because pnpm reads it from flags/config, not from `publishConfig.provenance`; `--no-git-checks` because CI checkouts are detached HEADs (and the dev flow's version stamp dirties the tree),
    - the publish jobs enable corepack (for pnpm) and deliberately set no `registry-url` in setup-node: that input writes an `.npmrc` auth line referencing the unset `NODE_AUTH_TOKEN` env var, and pnpm fails config loading on unresolvable env references in `.npmrc`,
    - keeps linting, tests, and builds in non-OIDC jobs,
    - avoids dependency caches in the publish workflow,
    - grants `id-token: write` only to minimal publish jobs that download the verified `dist` artifact and run `pnpm publish --ignore-scripts`. The release publish job first runs `pnpm install --frozen-lockfile --ignore-scripts --filter "$PACKAGE_NAME"` because pnpm rewrites `workspace:` specifiers at publish time by reading the linked package's manifest from `node_modules` — without it, publishing a plugin fails with `ERR_PNPM_CANNOT_RESOLVE_WORKSPACE_PROTOCOL`. The filter installs only the released package's dependencies, and `--ignore-scripts` keeps dependency code from running in the job. The dev publish job runs the same filtered install for both plugins because their devDependencies keep the inlined plugin core's and configurator's `workspace:*` specifiers; tailwind-merge alone would need no install, since its specifiers are all `catalog:` and resolve from `pnpm-workspace.yaml`,
    - pins `actions/download-artifact` to an immutable commit in the OIDC jobs and keeps digest mismatches fatal so corrupted or substituted artifacts cannot reach npm publishing.
- `.github/workflows/label.yml` uses `pull_request_target` only for labeling metadata; do not add repository checkout or PR-code execution to that workflow. `gh` commands in that workflow must pass `--repo` explicitly because there is intentionally no `.git` checkout for repository inference.
- `.github/workflows/draft-release.yml` runs the release-drafter autolabeler under `pull_request_target` for the same reason: the plain `pull_request` token is read-only on fork PRs, so labeling fails with "Resource not accessible by integration" (seen on PR #689). Like `label.yml`, the `auto_label` job must stay checkout-free and never execute PR code.
- `.github/workflows/comment-released-prs-and-issues.yml`:
    - runs local action `.github/actions/release-commenter`,
    - runs on `release.published`, on manual `workflow_dispatch`, and after successful `npm Publish` workflow completion for `push` events on `main`,
    - keeps the `workflow_run` checkout on trusted default-branch code and reads the triggering main commit's package metadata through the GitHub API instead of checking out the triggering SHA,
    - supports manual `workflow_dispatch` with optional `head_tag`, `base_tag`, `dry_run`, and `npm_package_name`.

## Planned breaking changes for the next major version

Behavior that is wrong for the supported Tailwind CSS versions but stays because changing it would alter merge results that projects rely on. Fixing a merge result is technically a bug fix under `docs/versioning.md`, but [#761](https://github.com/dcastil/tailwind-merge/pull/761) showed that removing a long-standing conflict in a patch release still breaks visual output for real projects ([#768](https://github.com/dcastil/tailwind-merge/issues/768)), so such changes wait for a major version.

How to land each item:

1. Before the major, ship a minor release that adds a named opt-in option for the new behavior, and document it in the docs and the changelog so projects can migrate on their own schedule. A named option is easier to find and to search for in a codebase than a config override that requires knowing class group IDs. It is meant to exist only in the last minor versions of the current major, so adding it and removing it again with the major is fine.
2. In the major, make the new behavior the default, remove the option, the compatibility code, and their docs, and list the change in the migration guide, including that the option can be deleted from configs.

Items:

- **`font-size` → `leading` conflict.** `conflictingClassGroups['font-size']` in `src/lib/default-config.ts` removes earlier `leading-*` classes although Tailwind CSS v4 keeps them for font sizes without a line-height modifier (`text-lg` sets `line-height: var(--tw-leading, …)`, arbitrary sizes set no line-height). Removed in v3.7.1, restored in v3.7.2. Until the pre-major minor adds a named opt-in option, the documented opt-in is overriding `conflictingClassGroups: { 'font-size': [] }` (`docs/configuration.md`, "Font sizes and `leading-*` classes"); that minor should switch those docs to the option and keep the override working. In the major: delete the conflict and its comment, the option, and the opt-in docs subsection; flip the default test in `tests/conflicts-across-class-groups.test.ts`; and remove `COMPATIBILITY_CONFLICTS` from the configurator's `src/plan.ts` together with the divergence test in its `tests/generate.test.ts`, which then fail or become redundant.

## Practical guardrails

- Keep `README.md` edits synchronized with `docs/README.md`; source-of-truth is docs.
- Do not rely on `dist/` as edit target; regenerate instead.
- Favor targeted tests while iterating, then run full suite before finalizing.
- Any behavior change should include at least one regression test.
- Don't change long-standing merge results in a patch release, even to fix them; schedule the default change for the next major and add a named opt-in option in a minor before it (see [Planned breaking changes](#planned-breaking-changes-for-the-next-major-version)).
