# Release workflow for agents

Use this guide when preparing release changelog entries and GitHub release text.

## Release model

Releases are per package. Each release belongs to exactly one workspace package and its git tag is namespaced with the package name:

- `tailwind-merge@3.7.0`
- `@tailwind-merge/vite@0.1.0`
- `@tailwind-merge/next@0.1.0`

Tags without a package prefix (`v3.6.0` and earlier) are the pre-monorepo history and belong to `tailwind-merge`. The publish workflow's tag routing and `scripts/update-pinned-links.mjs` treat them that way via a fallback; release-drafter does not (see below), so the first namespaced tailwind-merge release needs its draft assembled by hand.

The tag and version-commit format is set by each package's `release` script, which wraps `pnpm version` with `--tag-version-prefix=<package-name>@` and `--message=<package-name>@%s`. pnpm (since v11, still the case in v12) implements `pnpm version` natively instead of proxying to `npm version`, so it never reads npm's `tag-version-prefix`/`message` from `.npmrc`; running bare `pnpm version` yields a plain `v<version>` tag with a bare-version commit message, which the publish workflow's tag routing would treat as a legacy tailwind-merge tag. Both settings are pnpm rc options, but pnpm config is repo-wide (`pnpm-workspace.yaml`) while the prefix differs per package, hence the per-package script.

## Scope

- Applies to release preparation tasks like `tailwind-merge@3.4.1`.
- Covers:
    - Draft release ingestion from GitHub.
    - Changelog updates in `packages/tailwind-merge/docs/changelog/*-changelog.md` (each plugin gets its own changelog location with its first release).
    - Sponsor section generation and ordering.
    - GitHub Releases UI text formatting.
    - Release comments on PRs/issues via `.github/actions/release-commenter`.

## Release drafting

`.github/workflows/draft-release.yml` maintains one draft per package via release-drafter with per-package configs (`config-name`): `.github/release-drafter-tailwind-merge.yml`, `.github/release-drafter-vite.yml`, and `.github/release-drafter-next.yml`. Each config scopes itself with `tag-prefix` (previous-release lookup and version resolution consider only that package's tags) and `include-paths` (only PRs touching the package or its bundled source appear in its draft). Consequences to know:

- A PR touching several packages appears in each of their drafts — correct, since each release ships it.
- Both plugin scopes include `packages/plugin-core` and `packages/configurator` as well as their own directory: fixes in the shared code ship in both plugins' bundles and belong in both changelogs. The library remains a separate dependency with its own release scope.
- A PR touching none of those directories (repo infrastructure, CI, root docs) appears in no draft; mention it by hand in a changelog if it matters to users.
- First namespaced release per package: `tag-prefix` matches no existing release, and the pinned release-drafter (v7) then drafts from nothing rather than from full history — its previous-release lookup keeps only releases whose tag starts with the prefix, and without one it collects no pull requests at all. The draft therefore proposes version `0.1.0` and its body is the `no-changes-template` ("No changes") plus a warning banner, while the pre-existing unprefixed draft (`v3.6.1` for tailwind-merge) keeps the real, categorized pull request list and is never updated or removed by the drafter again. When publishing: copy the categorized list from that orphaned draft into the new one, then delete the orphaned draft; set the tag name and title by hand (for example `tailwind-merge@3.7.0` following `v3.6.0`); and write the Full Changelog compare line manually (`v3.6.0...tailwind-merge@3.7.0`). For the plugins the proposed `0.1.0` happens to be right, but their pull request lists are equally empty and must be written from the PRs touching the package, `packages/plugin-core`, and `packages/configurator`.
- Tag-pinned file links repo-wide (the AGENTS.md link policy) are maintained automatically: each publishable package's `version` lifecycle runs `scripts/update-pinned-links.mjs`, which rewrites every link pinned to that package's newest existing tag to the tag being released (logging each rewrite for release-time review), verifies each target path against the working tree (failing the version step loudly on unresolvable paths, touching nothing), remaps pre-monorepo root paths into the package directory, and leaves links pinned to older tags alone as deliberately historical. Historical links that sit at the newest tag anyway are covered by two escape hatches: changelog directories are never scanned (their entries — including the one for the latest release — always describe a specific past release), and a link carrying the `twm-historical` query parameter stays untouched and exempt from path validation. First release of a package is a no-op for it. Concretely: the tailwind-merge 3.7.0 release re-pinned the vite docs' `v3.6.0` links to `tailwind-merge@3.7.0` with `packages/tailwind-merge/` paths on its own. Relative README links are the complementary case, handled by `scripts/pin-readme-links.mjs`: the plugin's `version` lifecycle runs it after the re-pin to turn the README's `./docs/...` and `../../agents/...` links into absolute links pinned to the tag being released (staging the README for the version commit), because npm cannot resolve relative links, while the repo keeps them relative between releases; the dev-release stamp imports the same helper and pins to the commit instead. Links it has pinned to a tag are absolute from then on and fall under `update-pinned-links.mjs` at later releases. The library needs neither: its README is generated from `docs/README.md` with absolute links by `scripts/update-readme.mjs`.
- The autolabeler section lives only in the tailwind-merge config; labels are repo-wide.

## Publishing

`.github/workflows/npm-publish.yml` routes `release.published` events by tag prefix: `tailwind-merge@*` and legacy `v*` build and publish `packages/tailwind-merge`, `@tailwind-merge/vite@*` builds and publishes `packages/vite`, `@tailwind-merge/next@*` builds and publishes `packages/next`, and unknown prefixes fail the run. The build job runs repo-wide lint and tests, builds the library alongside the released package (a plugin's `test:exports` verifies its packed tarball against the library's published shape), runs the released package's `test:exports`, and for plugin releases `test:library-release`; publishing happens from the package directory in an isolated OIDC job via `pnpm publish` — after a scripts-disabled install of the released package's dependencies, which pnpm needs to rewrite `workspace:` specifiers (the plugins' tailwind-merge dependency), and with pnpm applying `publishConfig` overrides at pack time (the vite package's dist-exports swap) and handling npm trusted publishing natively, `--provenance` passed explicitly because pnpm does not read `publishConfig.provenance` (mechanics in `agents/tailwind-merge-internals.md`). Dev releases on `main` pushes cover the library and both plugins (see [Dev releases](#dev-releases)).

### First Vite release

Release the next tailwind-merge update before the Vite plugin. Dev builds of the plugin are a separate track from its first stable release: see [Dev releases](#dev-releases) below for the stamping script, the one-time bootstrap publish, and the trusted-publisher setup that automatic dev publishing depends on.

The selected initial plugin release is `0.1.0`, with no prerelease suffix or alternate dist-tag. It is the only new package intended for initial publication: the configurator is inlined and keeps an unstable direct API until a separately planned release. This is a sequencing decision, not a promise that the configurator stays unpublished forever.

Before publishing:

1. Done with `tailwind-merge@3.7.0`, which ships the generator's required `themeKey`, classification/parser exports, and matching configuration semantics; the plugin's `workspace:^` dependency now packs as `tailwind-merge: ^3.7.0` (the caret range keeps later library patches installable without a plugin release). The release build job guards this for every plugin release: `pnpm --filter @tailwind-merge/vite test:library-release` (the shared `scripts/check-library-release.mjs`, given the source trees to scan with `--sources`) resolves the dependency range's lowest version, downloads that release from npm, and fails unless it ships every value and type the bundled plugin core and configurator import from the unstable entry point — a packed check against the workspace library cannot establish that. When it fails, release the library first and bump the plugin's dependency to it; `--library-version` checks an arbitrary release by hand.
2. The trusted publisher for `@tailwind-merge/vite` is set up as part of the dev-release bootstrap (see [Dev releases](#dev-releases)); the stable release reuses it. The library's configuration does not cover a second package.
3. Set the plugin's release version when preparing that release. The plugin manifest carries no `private` flag since dev builds made it a published package; the configurator keeps `private: true` because it is never published. Add the plugin's initial changelog/release text and update the pre-release notices in its README/getting-started/versioning docs. The README's relative links need no manual pinning: the plugin's `version` lifecycle rewrites them to the release tag.
4. Run the library and plugin builds, packed-package gates, and repo-wide checks. The [Vite packaging guide](./vite-plugin.md#build-and-packaging) explains the pnpm export rewrite and which consumer behavior the gate verifies.

Field trials use dev builds (`@tailwind-merge/vite@dev`), which pin the same-commit library dev build. Trials against local checkouts must likewise resolve both packages to matching builds; installing only a plugin tarball while letting its library dependency resolve to a registry release does not meet that requirement.

### First Next.js release

The Next.js plugin follows the Vite plugin's model exactly: initial release `0.1.0`, the plugin core and the configurator inlined, the library as a regular dependency packed from `workspace:^`, `test:library-release` in the release build job (its `--sources` list covers the configurator, the plugin core, and the plugin), and a trusted publisher set up through the dev-release bootstrap below. The Next.js-specific facts a release must respect are in the [Next.js guide](./next-plugin.md#release-boundaries). Release the library update the plugin's imports need before the plugin, as for the Vite plugin.

### Dev releases

`scripts/stamp-dev-version.mjs` prepares a package for a dev publish; run it from the package directory. It stamps `<version>-dev.<sha>` (`GITHUB_SHA` in CI, `HEAD` locally), pins `workspace:` runtime dependencies to the exact same-SHA dev version of that workspace package (the plugins' bundled configurator imports the library's unstable entry point, so a registry release could lack the internals the same commit changed), and rewrites relative README links to commit-pinned absolute links so the npm page resolves them (through the shared `scripts/pin-readme-links.mjs`, see Release drafting above). `--check-registry` verifies that every pinned dependency version is already on npm; a local publish needs that, CI does not because it publishes the library first in the same job. The script dirties the working tree by design; restore the manifest and README from git after publishing locally.

npm cannot attach a trusted publisher to a package name that has never been published, so a plugin's first publish is a one-time local dev publish with a token — the only step of the whole flow that uses one — after which the trusted publisher covers all later dev and stable publishes. A new plugin stays out of the dev jobs until it is bootstrapped, because a publish step without a trusted publisher fails on every `main` push; both current plugins went through this. The bootstrap, on a clean checkout of the pushed `main` commit whose library dev release has finished publishing — shown for `@tailwind-merge/next`, the Vite plugin's was the same with `packages/vite`:

```bash
pnpm install --frozen-lockfile
pnpm --filter tailwind-merge --filter @tailwind-merge/next build
pnpm --filter @tailwind-merge/next test:exports
cd packages/next
node ../../scripts/stamp-dev-version.mjs --check-registry
pnpm publish --tag dev --access public --no-git-checks --ignore-scripts
git checkout -- package.json README.md
```

Publish without `--provenance`: provenance needs a CI OIDC token and fails locally. Then configure the trusted publisher (repository `dcastil/tailwind-merge`, workflow `npm-publish.yml`, no environment) on the package's npm access page or with `npx npm@latest trust github @tailwind-merge/next --file npm-publish.yml --repo dcastil/tailwind-merge --allow-publish` (`npm trust` needs npm 11.15 or newer). Then add the package to both dev jobs the way the plugins are wired: the build and `test:exports` filters, an artifact upload and download for its `dist`, the filtered install, a stamp line, and a publish step after the library's. With the trusted publishers in place, the publish workflow's dev jobs publish all three packages on every `main` push: the build job builds them and runs every `test:exports` gate, the OIDC job stamps all manifests with the script and publishes the library before the plugins, so the plugins' exact pins always resolve. A bootstrap publish sets `latest` as well as `dev` on the plugin, which npm does for a package's first version regardless of `--tag`; the first stable release moves `latest` to a real version.

The release commenter's dev pass stays library-only (it reads the library manifest for the head tag, and the action fails when npm has no prior dev version of a package); plugin dev builds do not comment on issues until that pass is extended.

## Release commenter behavior

The workflow `.github/workflows/comment-released-prs-and-issues.yml` uses the local action `.github/actions/release-commenter`.

- It runs for:
    - published GitHub releases,
    - manual workflow dispatch,
    - completed successful `npm Publish` runs triggered by `push` on `main` (dev-release comment pass, tailwind-merge only even though the same run also publishes the vite package's dev build; the synthetic head tag is `tailwind-merge@<version>-dev.<sha>`).
- Base-tag selection is scoped to the released tag's package. Legacy un-prefixed tags belong to the `fallback-package-name` input (default `tailwind-merge`).
- Target collection separately checks each commit's changed files, then the changed files of its associated PRs, before reading their closing references or connected-issue timelines. An unrelated package's commit or PR must not announce its issues as released. PR scope results are cached within the run. Each plugin's scope includes the bundled plugin core and configurator; the library scope includes its package directory plus historical root `src/`, `docs/`, and `tests/` paths for comparisons spanning the monorepo move. Root infrastructure remains outside automatic notification scope.
- Changed-file checks paginate both REST endpoints and include a rename's previous path, so changes moved out of a package still count. Missing file data or reaching GitHub's file-list cap without establishing scope fails before posting. Keep `releasePackagePaths()` in the action aligned with the release-drafter configs when adding packages or changing bundle ownership. Mocked tests cover mixed ranges, linked issues, pagination, renames, and dry runs without contacting GitHub.
- Automatic base-tag selection is semver-aware within the package:
    - Stable release tags compare to the package's previous stable tag (legacy `v*` tags included for tailwind-merge).
    - Prerelease tags with a SHA suffix (for example `tailwind-merge@3.4.1-dev.<sha>`) resolve base from npm-published versions of the package — the npm package name is derived from the tag prefix — with the same prerelease prefix, picking the nearest ancestor commit.
    - For SHA-suffixed prereleases, if no prior dev release exists for the same core version, resolution falls back to all dev releases from the highest lower core version (same prerelease prefix) and picks the nearest ancestor commit.
    - SHA-suffixed prerelease comments link to the npm published version page instead of GitHub release tags.
    - Other prerelease tags compare to the previous semver tag of the same package (including prereleases).
- A `0.1.0` release with no same-package history skips commenting gracefully (green run, logged): `0.1.0` is always a package's first version here, so a missing base is the expected state. Trigger manually with an explicit `base_tag` if comments are wanted for a first release. Any other missing-base case still fails loudly, because above `0.1.0` it means release tooling is broken.
- The action fails before posting if any target issue/PR already has a previous stable release-comment for the same package. Comments from other packages' releases never block — a PR touching two packages legitimately receives one comment per package release. These arrive from separate workflow runs at each package's own release time, and staying separate is deliberate: each comment notifies subscribers about that release, while editing an earlier comment into a combined one would notify nobody.
- A comment counts as an earlier release comment when it carries the action's hidden `<!-- release-commenter: tag=… -->` marker, or, for comments from before the marker existed, when it links to a release of this repository. Links to other repositories' releases don't count: un-prefixed tags count as legacy tailwind-merge tags, so a maintainer comment linking to a dependency's `v6.0.0` release once failed the guard for `tailwind-merge@3.7.2` on a Renovate PR.
- For prereleases, targets that already have a release-comment for the same package are skipped so repeated `-dev.*` ranges do not post duplicate dev comments. Later stable releases can still comment after a prerelease.
- Posted comment URLs are logged and added to the workflow run summary so all comments from one run can be inspected together.
- Manual trigger supports optional overrides:
    - `head_tag`
    - `base_tag`
    - `dry_run`
    - `npm_package_name`

To re-run after a failed release run, start the workflow manually instead of re-running the failed run: a re-run of the `release` event uses the workflow and action code at the release tag, while a manual run uses the code of the ref it is started from. Pass `--ref <branch>` to try a fix to the action from a pushed branch before it is merged, with `dry_run=true` first. The guard fails before posting anything, so a failed run leaves no partial comments behind.

Manual dry run example:

```bash
gh workflow run comment-released-prs-and-issues.yml \
  -f head_tag=tailwind-merge@3.4.1 \
  -f dry_run=true
```

## Inputs to collect first

1. Release tag and base compare range (for example `tailwind-merge@3.4.0...tailwind-merge@3.4.1`).
2. Draft release body from GitHub.
3. Current active GitHub sponsors.
4. Sponsor payout input from thanks.dev for the relevant time window.

`thanks.dev` input must come from the user. Do not infer or invent this data.

## Commands

Bump a package's version with `pnpm release <version|patch|minor|major>` run inside the package directory (for the library: `packages/tailwind-merge/`); see Release model above for why it is not bare `pnpm version`. pnpm requires a clean working tree, so commit the changelog first. pnpm runs the existing `preversion`, `version`, and `postversion` lifecycle scripts — each stages the files it rewrites itself, because pnpm only stages the manifest — and creates the version commit and an annotated namespaced tag. pnpm also normalizes the manifest when writing the new version (an empty `dependencies` object gets dropped), so keep the manifest free of such fields. To create the commit and tag locally without pushing, run with the `DANYS_MACHINE` variable unset (`env -u DANYS_MACHINE pnpm release minor`): the `preversion` pull and the `postversion` push are gated on it. The `version` step first re-pins tag-pinned links repo-wide via the shared `scripts/update-pinned-links.mjs` (see Release drafting notes above); for the library it then regenerates both the package README and the generated section of the repo-level README via its own `scripts/update-readme.mjs`, with links pinned to the new release tag.

Fetch draft release:

```bash
gh release view <tag> --json tagName,name,isDraft,body,url,createdAt,targetCommitish
```

Fetch active GitHub sponsors in start-date order:

```bash
gh api graphql -f query='query($login:String!){ user(login:$login){ sponsorshipsAsMaintainer(first:100, activeOnly:true, includePrivate:false, orderBy:{field:CREATED_AT, direction:ASC}){ nodes{ sponsorEntity{ ... on User{ login } ... on Organization{ login } } } } } }' -F login=dcastil
```

Check whether private active sponsors exist:

```bash
gh api graphql -f query='query($login:String!){ user(login:$login){ public: sponsorshipsAsMaintainer(first:100, activeOnly:true, includePrivate:false){ totalCount } all: sponsorshipsAsMaintainer(first:100, activeOnly:true, includePrivate:true){ totalCount } } }' -F login=dcastil
```

## Unreleased changelog section

Changelog entries are written when a change lands, not at release time. Each changelog that is in use keeps an `## Unreleased` section at the top, above the latest released version, collecting entries for everything merged since that release.

- Add or update the entry in the same session that merges a PR, approves it, or pushes changes to it, while the review context is fresh: what users will notice, behavior changes that need a mention (for example a merge result that changes), and caveats for custom configs. When pushing fixes to a PR branch anyway, the entry can go into that branch; otherwise commit it to `main` right after the merge.
- Don't ask contributors to write entries in their PRs: every PR would edit the same lines at the top of the changelog and conflict with the next merge, and the entries need to match the existing style anyway.
- Use the format of released entries (category headings, `by [@author](…) in [#123](…)`, indented sub-bullets for details). Leave out the Full Changelog line and the sponsor sentence; both are added at release time.
- Links to docs that will be pinned to a tag use the upcoming release tag (for example `blob/tailwind-merge@3.7.3/packages/tailwind-merge/docs/...`). They don't resolve until the release, and `scripts/update-pinned-links.mjs` never rewrites them because it skips changelog directories, so pick the version the release will actually get and correct it at release time if the bump type changes.
- Changes that affect no published package (CI, repo tooling, tests only) get no entry. Plugins get their own `Unreleased` section once they have a changelog.

## Changelog authoring rules

1. Update the matching major-version changelog file:
    - v3 releases: `packages/tailwind-merge/docs/changelog/v3-changelog.md`
    - v2 releases: `packages/tailwind-merge/docs/changelog/v2-changelog.md`
2. Rename the `## Unreleased` section to the new version (`## vX.Y.Z`), or add a new version section at the top if there is none. Cross-check it against the release draft so no merged PR is missing, and leave no `Unreleased` section behind; the next entry after the release starts a new one.
3. Keep category headings from draft release:
    - `### Bug Fixes`, `### New Features`, `### Documentation`, `### Other`, etc.
4. Keep full compare link in docs style, using the real tag names:
    - `**Full Changelog**: [\`tailwind-merge@A.B.C...tailwind-merge@X.Y.Z\`](https://github.com/dcastil/tailwind-merge/compare/tailwind-merge@A.B.C...tailwind-merge@X.Y.Z)` (the base is `vA.B.C` when it predates the monorepo)

## Sponsor rules

1. Preserve ordering convention from the most recent changelog sponsor sentence unless user explicitly asks otherwise.
2. Merge sponsor sources:
    - GitHub Sponsors (active sponsors, ordered by start date).
    - User-provided thanks.dev payouts for the release window.
3. Include thanks.dev sponsors only above the user-defined threshold.
    - Current default: include only amounts greater or equal to 1 USD.
4. Do not mention sub-threshold sponsors individually unless requested.
5. Keep summary phrases aligned with user preference:
    - Examples: `a private sponsor`, `and more via @thnxdev`.

## GitHub release body formatting

When producing text for GitHub Releases UI, transform docs formatting:

1. Keep headings and bullet content.
2. Convert markdown profile links to plain handles:
    - `[@name](https://github.com/name)` -> `@name`
3. Convert markdown PR links to plain URLs.
4. Keep the compare link as a Markdown link, like in the docs. GitHub doesn't turn a plain compare URL with namespaced tags into a working link, because the `@` in `tailwind-merge@A.B.C` breaks its autolinking:
    - `**Full Changelog**: [\`tailwind-merge@A.B.C...tailwind-merge@X.Y.Z\`](https://github.com/dcastil/tailwind-merge/compare/tailwind-merge@A.B.C...tailwind-merge@X.Y.Z)`

## Final output contract

1. Provide the release body in one copy-paste-ready markdown block.
2. If sponsor payout input is missing, stop and ask the user for thanks.dev data before finalizing sponsor lines.
