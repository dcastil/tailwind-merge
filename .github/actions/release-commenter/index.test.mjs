import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'

import { afterEach, expect, test, vi } from 'vitest'

const require = createRequire(import.meta.url)
const {
    __testing: {
        checkGuardViolations,
        filterTargetsWithoutReleaseComments,
        findReleaseComment,
        formatPostedCommentsSummary,
        getIssueCommentUrl,
        npmVersionFromTag,
        parseTag,
        pickBaseTag,
        pickShaPrereleaseCandidatePool,
        postCommentsAndLabels,
        releaseCommentMarker,
    },
} = require('./index.js')

const originalFetch = globalThis.fetch
const originalStepSummaryPath = process.env.GITHUB_STEP_SUMMARY

afterEach(() => {
    globalThis.fetch = originalFetch

    if (originalStepSummaryPath === undefined) {
        delete process.env.GITHUB_STEP_SUMMARY
    } else {
        process.env.GITHUB_STEP_SUMMARY = originalStepSummaryPath
    }

    vi.restoreAllMocks()
})

test('filters prerelease targets that already have release comments', async () => {
    const commentsByIssueNumber = new Map([
        [
            669,
            [
                {
                    body: `This was addressed in release [v3.5.0-dev.1c12c561babd1b9260220d2e6af7a3e1fb58f2bb](https://www.npmjs.com/package/tailwind-merge/v/3.5.0-dev.1c12c561babd1b9260220d2e6af7a3e1fb58f2bb).\n\n${releaseCommentMarker(
                        'v3.5.0-dev.1c12c561babd1b9260220d2e6af7a3e1fb58f2bb',
                        true,
                        null,
                    )}`,
                    html_url: 'https://github.com/dcastil/tailwind-merge/pull/669#issuecomment-1',
                },
            ],
        ],
        [
            670,
            [
                {
                    body: 'A regular maintainer comment.',
                    html_url: 'https://github.com/dcastil/tailwind-merge/pull/670#issuecomment-1',
                },
            ],
        ],
        [
            671,
            [
                {
                    body: 'This was addressed in release [v3.6.0](https://github.com/dcastil/tailwind-merge/releases/tag/v3.6.0).',
                    html_url: 'https://github.com/dcastil/tailwind-merge/pull/671#issuecomment-1',
                },
            ],
        ],
    ])

    const targets = await filterTargetsWithoutReleaseComments(
        [669, 670, 671],
        'tailwind-merge',
        'tailwind-merge',
        'dcastil/tailwind-merge',
        async (issueNumber) => commentsByIssueNumber.get(issueNumber) || [],
    )

    expect(targets).toEqual([670])
})

test('keeps prerelease targets whose existing release comments belong to another package', async () => {
    const comments = [
        {
            body: `Done.\n\n${releaseCommentMarker('@tailwind-merge/vite@0.1.0-dev.1c12c561babd1b9260220d2e6af7a3e1fb58f2bb', true, null)}`,
            html_url: 'https://github.com/dcastil/tailwind-merge/pull/700#issuecomment-1',
        },
    ]

    const targets = await filterTargetsWithoutReleaseComments(
        [700],
        'tailwind-merge',
        'tailwind-merge',
        'dcastil/tailwind-merge',
        async () => comments,
    )

    expect(targets).toEqual([700])
})

test('ignores release-commenter markers when the tag is not semver-compatible', () => {
    expect(
        findReleaseComment(
            [
                {
                    body: '<!-- release-commenter: tag=not-a-semver-tag; prerelease=true -->',
                    html_url: 'https://github.com/dcastil/tailwind-merge/pull/669#issuecomment-1',
                },
            ],
            'tailwind-merge',
            'tailwind-merge',
            'dcastil/tailwind-merge',
        ),
    ).toBeNull()
})

test('only counts release links to the current repository as release comments', () => {
    const findTag = (body) =>
        findReleaseComment(
            [
                {
                    body,
                    html_url: 'https://github.com/dcastil/tailwind-merge/pull/741#issuecomment-1',
                },
            ],
            'tailwind-merge',
            'tailwind-merge',
            'dcastil/tailwind-merge',
        )?.tag ?? null

    // A maintainer comment linking to a dependency's release must not look like an earlier tailwind-merge release comment
    expect(
        findTag(
            'See [CodSpeed 6.0.0](https://github.com/CodSpeedHQ/codspeed-node/releases/tag/v6.0.0).',
        ),
    ).toBeNull()

    // Release comments posted before the marker existed link to this repository's release, in any letter case
    expect(
        findTag(
            'This was addressed in release [v3.6.0](https://github.com/dcastil/tailwind-merge/releases/tag/v3.6.0).',
        ),
    ).toBe('v3.6.0')
    expect(
        findTag(
            'This was addressed in release [v3.6.0](https://github.com/DCastil/Tailwind-Merge/releases/tag/v3.6.0).',
        ),
    ).toBe('v3.6.0')

    // A link to this repository's release still counts after a link to another repository's release
    expect(
        findTag(
            'Like [6.0.0](https://github.com/CodSpeedHQ/codspeed-node/releases/tag/v6.0.0), addressed in [v3.6.0](https://github.com/dcastil/tailwind-merge/releases/tag/v3.6.0).',
        ),
    ).toBe('v3.6.0')
})

test('parses namespaced, scoped, legacy, and plain tags with their package names', () => {
    expect(parseTag('tailwind-merge@3.7.0')).toMatchObject({
        packageName: 'tailwind-merge',
        major: 3,
        minor: 7,
        patch: 0,
        isPrerelease: false,
    })
    expect(parseTag('@tailwind-merge/vite@0.1.0')).toMatchObject({
        packageName: '@tailwind-merge/vite',
        major: 0,
        minor: 1,
        patch: 0,
        isPrerelease: false,
    })
    expect(parseTag('refs/tags/tailwind-merge@3.7.1')).toMatchObject({
        packageName: 'tailwind-merge',
        major: 3,
        minor: 7,
        patch: 1,
    })
    expect(
        parseTag('tailwind-merge@3.7.0-dev.1c12c561babd1b9260220d2e6af7a3e1fb58f2bb'),
    ).toMatchObject({
        packageName: 'tailwind-merge',
        isPrerelease: true,
    })
    expect(parseTag('v3.6.0')).toMatchObject({ packageName: null, major: 3, minor: 6, patch: 0 })
    expect(parseTag('3.6.0-dev.abc1234')).toMatchObject({ packageName: null, isPrerelease: true })
    expect(parseTag('tailwind-merge@not-a-version')).toBeNull()
    expect(parseTag('@1.2.3')).toBeNull()
})

test('derives npm versions from tags by dropping package and legacy prefixes', () => {
    expect(npmVersionFromTag('tailwind-merge@3.7.0-dev.abc1234')).toBe('3.7.0-dev.abc1234')
    expect(npmVersionFromTag('@tailwind-merge/vite@0.1.0')).toBe('0.1.0')
    expect(npmVersionFromTag('v3.6.0')).toBe('3.6.0')
    expect(npmVersionFromTag('refs/tags/v3.6.0')).toBe('3.6.0')
})

test('picks base tags only from the same package, with legacy tags owned by the fallback package', () => {
    const releases = [
        { tag_name: 'v3.5.0' },
        { tag_name: 'v3.6.0' },
        { tag_name: 'tailwind-merge@3.7.0' },
        { tag_name: '@tailwind-merge/vite@0.1.0' },
    ]

    expect(
        pickBaseTag(
            'tailwind-merge@3.7.1',
            parseVersion('tailwind-merge@3.7.1'),
            releases,
            '',
            'tailwind-merge',
        ),
    ).toBe('tailwind-merge@3.7.0')

    // The transition case: the first namespaced release compares against the pre-monorepo history.
    expect(
        pickBaseTag(
            'tailwind-merge@3.7.0',
            parseVersion('tailwind-merge@3.7.0'),
            [{ tag_name: 'v3.5.0' }, { tag_name: 'v3.6.0' }],
            '',
            'tailwind-merge',
        ),
    ).toBe('v3.6.0')

    expect(
        pickBaseTag(
            '@tailwind-merge/vite@0.2.0',
            parseVersion('@tailwind-merge/vite@0.2.0'),
            releases,
            '',
            'tailwind-merge',
        ),
    ).toBe('@tailwind-merge/vite@0.1.0')

    // 0.1.0 is always a package's first version, so having no history is expected and skips instead of failing.
    expect(
        pickBaseTag(
            '@tailwind-merge/vite@0.1.0',
            parseVersion('@tailwind-merge/vite@0.1.0'),
            [{ tag_name: 'v3.6.0' }],
            '',
            'tailwind-merge',
        ),
    ).toBeNull()

    // Above 0.1.0, missing same-package history means release tooling is broken — that still fails loudly.
    expect(() =>
        pickBaseTag(
            '@tailwind-merge/vite@0.2.0',
            parseVersion('@tailwind-merge/vite@0.2.0'),
            [{ tag_name: 'v3.6.0' }],
            '',
            'tailwind-merge',
        ),
    ).toThrow(/package @tailwind-merge\/vite/)
})

test('stable-release guard ignores existing comments from other packages', async () => {
    const commentsPage = [
        {
            body: `Done.\n\n${releaseCommentMarker('v3.6.0', false, null)}`,
            html_url: 'https://github.com/dcastil/tailwind-merge/pull/701#issuecomment-1',
        },
    ]
    globalThis.fetch = vi.fn(async () => ({
        ok: true,
        status: 200,
        json: async () => commentsPage,
    }))

    const violationsForOtherPackage = await checkGuardViolations(
        'token',
        'dcastil',
        'tailwind-merge',
        [701],
        parseVersion('@tailwind-merge/vite@0.2.0'),
        'tailwind-merge',
    )
    expect(violationsForOtherPackage).toEqual([])

    const violationsForSamePackage = await checkGuardViolations(
        'token',
        'dcastil',
        'tailwind-merge',
        [701],
        parseVersion('tailwind-merge@3.7.0'),
        'tailwind-merge',
    )
    expect(violationsForSamePackage).toMatchObject([
        { issueNumber: 701, kind: 'previous-release', existingTag: 'v3.6.0' },
    ])
})

test('stable-release guard ignores release links to other repositories', async () => {
    const commentsPage = [
        {
            body: '- [CodSpeed for Node.js 6.0.0](https://github.com/CodSpeedHQ/codspeed-node/releases/tag/v6.0.0) lists a breaking change.',
            html_url: 'https://github.com/dcastil/tailwind-merge/pull/741#issuecomment-1',
        },
    ]
    globalThis.fetch = vi.fn(async () => ({
        ok: true,
        status: 200,
        json: async () => commentsPage,
    }))

    const violations = await checkGuardViolations(
        'token',
        'dcastil',
        'tailwind-merge',
        [741],
        parseVersion('tailwind-merge@3.7.2'),
        'tailwind-merge',
    )
    expect(violations).toEqual([])
})

test('keeps every candidate from previous core version for first dev release after version bump', () => {
    const currentVersion = parseVersion('3.6.0-dev.d54f7e5713c653d0171971405344f7c6e44d418f')
    const selection = pickShaPrereleaseCandidatePool(
        [
            candidate('3.4.1-dev.ffffffffffffffffffffffffffffffffffffffff'),
            candidate('3.5.0-dev.1c12c561babd1b9260220d2e6af7a3e1fb58f2bb'),
            candidate('3.5.0-dev.ef91df55ea3be957e222aaa5963d0cac8b69d380'),
        ],
        currentVersion,
    )

    expect(selection.usedSameCoreVersion).toBe(false)
    expect(selection.fallbackCoreVersion).toMatchObject({
        major: 3,
        minor: 5,
        patch: 0,
    })
    expect(selection.candidates.map((entry) => entry.npmVersion)).toEqual([
        '3.5.0-dev.1c12c561babd1b9260220d2e6af7a3e1fb58f2bb',
        '3.5.0-dev.ef91df55ea3be957e222aaa5963d0cac8b69d380',
    ])
})

test('prefers same-core candidates for SHA dev release base selection', () => {
    const currentVersion = parseVersion('3.6.0-dev.d54f7e5713c653d0171971405344f7c6e44d418f')
    const selection = pickShaPrereleaseCandidatePool(
        [
            candidate('3.5.0-dev.ef91df55ea3be957e222aaa5963d0cac8b69d380'),
            candidate('3.6.0-dev.17041e17c5b9c96fcb0f4758c718799cb3af14a6'),
        ],
        currentVersion,
    )

    expect(selection.usedSameCoreVersion).toBe(true)
    expect(selection.candidates.map((entry) => entry.npmVersion)).toEqual([
        '3.6.0-dev.17041e17c5b9c96fcb0f4758c718799cb3af14a6',
    ])
})

test('logs posted comment URLs and writes them to the workflow summary', async () => {
    const summaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'release-commenter-'))
    const summaryPath = path.join(summaryDirectory, 'step-summary.md')
    process.env.GITHUB_STEP_SUMMARY = summaryPath

    const postedCommentUrls = [
        'https://github.com/dcastil/tailwind-merge/pull/669#issuecomment-1',
        'https://github.com/dcastil/tailwind-merge/issues/670#issuecomment-2',
    ]
    let requestIndex = 0
    globalThis.fetch = vi.fn(async () => ({
        ok: true,
        status: 201,
        json: async () => ({
            html_url: postedCommentUrls[requestIndex++],
        }),
    }))
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {})

    await postCommentsAndLabels('token', 'dcastil', 'tailwind-merge', [669, 670], 'Body', [], false)

    expect(consoleSpy).toHaveBeenCalledWith(
        `[release-commenter] Posted comment on #669: ${postedCommentUrls[0]}`,
    )
    expect(consoleSpy).toHaveBeenCalledWith(
        `[release-commenter] Posted comment on #670: ${postedCommentUrls[1]}`,
    )
    expect(fs.readFileSync(summaryPath, 'utf8')).toContain(
        formatPostedCommentsSummary([
            { issueNumber: 669, commentUrl: postedCommentUrls[0] },
            { issueNumber: 670, commentUrl: postedCommentUrls[1] },
        ]),
    )
})

test('extracts comment URLs from GitHub issue comment responses defensively', () => {
    expect(getIssueCommentUrl({ html_url: 'https://github.com/example/comment' })).toBe(
        'https://github.com/example/comment',
    )
    expect(getIssueCommentUrl({ html_url: 123 })).toBe('')
    expect(getIssueCommentUrl(null)).toBe('')
})

function parseVersion(version) {
    const parsedVersion = parseTag(version)
    if (!parsedVersion) {
        throw new Error(`Expected ${version} to be semver-compatible`)
    }

    return parsedVersion
}

function candidate(npmVersion) {
    return {
        npmVersion,
        parsedVersion: parseVersion(npmVersion),
        sha: npmVersion.split('.').at(-1),
    }
}
