// @ts-check

const fs = require('node:fs')

const closesMatcher = /aria-label="This (?:commit|pull request) closes issue #(\d+)\."/g
const releaseTagMarkerRegex = /<!--\s*release-commenter:\s*tag=([^;\s>]+)(?:;[^>]*)?\s*-->/i
const releaseTagUrlRegex = /https:\/\/github\.com\/([^/\s]+)\/([^/\s]+)\/releases\/tag\/([^)\s]+)/gi

const defaultCommentTemplate = 'This was addressed in release {release_link}.'

const apiVersionHeader = '2022-11-28'
const npmRegistryUrl = process.env.NPM_REGISTRY_URL || 'https://registry.npmjs.org'

const eventPath = process.env.GITHUB_EVENT_PATH
const repository = process.env.GITHUB_REPOSITORY
const apiUrl = process.env.GITHUB_API_URL || 'https://api.github.com'
const graphqlUrl = process.env.GITHUB_GRAPHQL_URL || `${apiUrl}/graphql`
const githubServerUrl = process.env.GITHUB_SERVER_URL || 'https://github.com'
const githubRunId = process.env.GITHUB_RUN_ID || ''

if (require.main === module) {
    main().catch((error) => {
        const message = error instanceof Error ? error.message : String(error)
        logError(message)
        process.exit(1)
    })
}

/**
 * @typedef {{
 *   packageName: string | null
 *   major: number
 *   minor: number
 *   patch: number
 *   prerelease: string[]
 *   isPrerelease: boolean
 * }} ParsedTag
 */

/**
 * @typedef {{
 *   tag_name: string
 *   name?: string | null
 *   html_url?: string | null
 *   draft?: boolean
 * }} ReleaseRecord
 */

/**
 * @typedef {{
 *   tag: string
 *   name: string
 *   htmlUrl: string
 * }} ReleaseInfo
 */

/**
 * @typedef {{
 *   release?: ReleaseRecord
 * }} EventPayload
 */

/**
 * @typedef {{
 *   sha: string
 * }} CommitRecord
 */

/**
 * @typedef {{
 *   status: string
 *   ahead_by?: number
 *   commits: CommitRecord[]
 * }} CompareData
 */

/**
 * @typedef {{
 *   body?: string | null
 *   html_url: string
 * }} IssueComment
 */

/**
 * @typedef {{
 *   tag: string
 *   commentUrl: string
 * }} ReleaseComment
 */

/**
 * @typedef {{
 *   issueNumber: number
 *   commentUrl: string
 * }} PostedComment
 */

/**
 * @typedef {{
 *   issueNumber: number
 *   existingTag: string
 *   commentUrl: string
 * }} SkippedTarget
 */

/**
 * @typedef {{
 *   issueNumber: number
 *   kind: 'duplicate' | 'previous-release'
 *   existingTag: string
 *   commentUrl: string
 * }} GuardViolation
 */

/**
 * @typedef {{
 *   name: string
 * }} GraphQLLabelNode
 */

/**
 * @typedef {{
 *   __typename: 'Issue' | 'PullRequest'
 *   number: number
 * }} GraphQLTimelineSubject
 */

/**
 * @typedef {{
 *   __typename: 'ConnectedEvent' | 'DisconnectedEvent'
 *   isCrossRepository: boolean
 *   subject?: GraphQLTimelineSubject | null
 * }} GraphQLTimelineNode
 */

/**
 * @typedef {{
 *   bodyHTML?: string
 *   number: number
 *   labels?: { nodes?: GraphQLLabelNode[] | null } | null
 *   timelineItems?: { nodes?: GraphQLTimelineNode[] | null } | null
 * }} GraphQLAssociatedPrNode
 */

/**
 * @typedef {{
 *   node: GraphQLAssociatedPrNode
 * }} GraphQLAssociatedPrEdge
 */

/**
 * @typedef {{
 *   messageHeadlineHTML?: string
 *   messageBodyHTML?: string
 *   associatedPullRequests?: { edges?: GraphQLAssociatedPrEdge[] | null } | null
 * }} GraphQLCommitResource
 */

/**
 * @typedef {{
 *   resource?: GraphQLCommitResource | null
 * }} GraphQLCommitQueryData
 */

/**
 * @typedef {{
 *   prereleasePrefix: string
 *   currentSha: string
 * }} ShaPrereleaseContext
 */

/**
 * @typedef {{
 *   versions?: Record<string, unknown>
 * }} NpmPackument
 */

/**
 * @typedef {{
 *   baseRef: string
 *   headRef: string
 *   sourceVersion: string
 *   aheadBy: number
 * }} ShaBaseResolution
 */

/**
 * `baseRef` is null only for a package's 0.1.0 first release, where no base exists to compare against.
 *
 * @typedef {{
 *   baseRef: string | null
 *   headRef: string
 * }} CompareRefs
 */

/**
 * @typedef {{
 *   npmVersion: string
 *   parsedVersion: ParsedTag
 *   sha: string
 * }} ShaPrereleaseCandidate
 */

/**
 * @typedef {{
 *   candidates: ShaPrereleaseCandidate[]
 *   usedSameCoreVersion: boolean
 *   fallbackCoreVersion: ParsedTag | null
 * }} ShaPrereleaseCandidateSelection
 */

/**
 * Action entrypoint.
 *
 * @returns {Promise<void>}
 */
async function main() {
    if (!repository) {
        throw new Error('Missing GITHUB_REPOSITORY')
    }

    const [owner, repo] = repository.split('/')
    if (!owner || !repo) {
        throw new Error(`Invalid GITHUB_REPOSITORY value: "${repository}"`)
    }

    const payload = readEventPayload()
    const token = getInput('github-token') || process.env.GITHUB_TOKEN
    if (!token) {
        throw new Error('Missing github-token input')
    }

    const headTagInput = getInput('head-tag')
    const baseTagInput = getInput('base-tag')
    const npmPackageNameInput = getInput('npm-package-name')
    const dryRun = parseBooleanInput(getInput('dry-run', 'false'))

    const currentTag = headTagInput || payload?.release?.tag_name
    if (!currentTag) {
        throw new Error(
            'Could not determine current tag. Set head-tag input or trigger from release.published',
        )
    }

    const currentVersion = parseTag(currentTag)
    if (!currentVersion) {
        throw new Error(`Current tag "${currentTag}" is not semver-compatible`)
    }
    const shaPrereleaseContext = getShaPrereleaseContext(currentVersion)

    // Releases are per package with namespaced tags; un-prefixed tags (legacy v* history) belong to the fallback package. All base-tag selection and existing-comment guards are scoped to the current tag's package so the packages release independently of each other.
    const fallbackPackageName = getInput('fallback-package-name', 'tailwind-merge')
    const currentPackageName = resolveTagPackageName(currentVersion, fallbackPackageName)

    log(`Current tag: ${currentTag}`)
    log(`Current package: ${currentPackageName}`)
    log(`Dry run: ${dryRun}`)

    const currentRelease = await getCurrentRelease(token, owner, repo, currentTag, payload?.release)
    const releaseLabel = currentRelease.name || currentRelease.tag
    const npmPackageName = npmPackageNameInput || currentPackageName
    const releaseUrl = shaPrereleaseContext
        ? npmVersionUrl(npmPackageName, currentTag)
        : currentRelease.htmlUrl
    if (shaPrereleaseContext) {
        log(`Using npm release URL for prerelease tag: ${releaseUrl}`)
    }

    const commentTemplate = getInput('comment-template', defaultCommentTemplate)
    const labelTemplate = getInput('label-template')
    const skipLabelTemplate = getInput('skip-label')

    const resolvedComment = commentTemplate
        ? resolveTemplate(commentTemplate, releaseLabel, currentRelease.tag, releaseUrl).trim()
        : ''
    const labels = parseTemplateList(labelTemplate, releaseLabel, currentRelease.tag, releaseUrl)
    const skipLabels = parseTemplateList(
        skipLabelTemplate,
        releaseLabel,
        currentRelease.tag,
        releaseUrl,
    )

    const { baseRef, headRef } = await resolveCompareRefs(
        token,
        owner,
        repo,
        currentTag,
        currentVersion,
        shaPrereleaseContext,
        baseTagInput,
        npmPackageName,
        fallbackPackageName,
    )

    if (baseRef === null) {
        log(
            `${currentTag} is the first release of ${currentPackageName} (0.1.0 with no prior release history) — there is no base to compare against, skipping release comments.`,
        )
        return
    }

    log(`Base ref: ${baseRef}`)
    log(`Head ref: ${headRef}`)
    log(`Compare range: ${baseRef}...${headRef}`)

    const compareData = await requestJson(
        token,
        'GET',
        `/repos/${owner}/${repo}/compare/${encodeURIComponent(baseRef)}...${encodeURIComponent(headRef)}`,
    )
    /** @type {CompareData} */
    const comparePayload = compareData
    const commits = comparePayload.commits || []
    log(`Compare status: ${comparePayload.status}`)
    log(`Commits in range: ${commits.length}`)

    if (!commits.length) {
        log('No commits found in compare range. Nothing to do.')
        return
    }

    let targets = await collectLinkedIssuesAndPrs(
        token,
        owner,
        repo,
        commits,
        skipLabels,
        currentPackageName,
    )
    log(`Resolved targets: ${targets.length}`)

    if (!targets.length) {
        log('No linked issues/PRs found. Nothing to do.')
        return
    }

    if (currentVersion.isPrerelease) {
        targets = await filterTargetsWithoutReleaseComments(
            targets,
            currentPackageName,
            fallbackPackageName,
            `${owner}/${repo}`,
            async (issueNumber) =>
                requestPaginated(token, `/repos/${owner}/${repo}/issues/${issueNumber}/comments`),
        )
        if (!targets.length) {
            log('All prerelease targets already have release comments. Nothing to do.')
            return
        }
    }

    const guardViolations = await checkGuardViolations(
        token,
        owner,
        repo,
        targets,
        currentVersion,
        fallbackPackageName,
    )
    if (guardViolations.length > 0) {
        const details = guardViolations
            .slice(0, 20)
            .map(
                (violation) =>
                    `#${violation.issueNumber} (${violation.kind}, existing ${violation.existingTag}) ${violation.commentUrl}`,
            )
            .join('\n')

        throw new Error(
            `Guard check failed. Found ${guardViolations.length} target(s) with existing release comments.\n${details}`,
        )
    }

    let commentBody = ''
    if (resolvedComment) {
        commentBody = `${resolvedComment}\n\n${releaseCommentMarker(
            currentTag,
            currentVersion.isPrerelease,
            getCurrentRunUrl(),
        )}`
    }

    if (dryRun && commentBody) {
        log(`Dry run comment body:\n${commentBody}`)
    }

    await postCommentsAndLabels(token, owner, repo, targets, commentBody, labels, dryRun)

    if (dryRun) {
        log('Dry run complete; no comments/labels were posted.')
    } else {
        log('Completed posting release comments/labels.')
    }
}

/**
 * Resolves the compare refs for this run from manual input, SHA-prerelease npm strategy,
 * or semver-stable release history strategy.
 *
 * @param {string} token
 * @param {string} owner
 * @param {string} repo
 * @param {string} currentTag
 * @param {ParsedTag} currentVersion
 * @param {ShaPrereleaseContext | null} shaPrereleaseContext
 * @param {string} baseTagInput
 * @param {string} npmPackageName
 * @param {string} fallbackPackageName
 * @returns {Promise<CompareRefs>}
 */
async function resolveCompareRefs(
    token,
    owner,
    repo,
    currentTag,
    currentVersion,
    shaPrereleaseContext,
    baseTagInput,
    npmPackageName,
    fallbackPackageName,
) {
    let baseRef = ''
    let headRef = currentTag

    if (baseTagInput) {
        baseRef = baseTagInput
        if (shaPrereleaseContext) {
            headRef = shaPrereleaseContext.currentSha
        }
        log(`Using manual base ref input: ${baseRef}`)
    } else if (shaPrereleaseContext) {
        const shaResolution = await resolveShaPrereleaseBaseRef(
            token,
            owner,
            repo,
            npmPackageName,
            currentVersion,
            shaPrereleaseContext,
        )
        baseRef = shaResolution.baseRef
        headRef = shaResolution.headRef
        log(
            `Resolved SHA compare range from npm: version=${shaResolution.sourceVersion} base_sha=${baseRef} head_sha=${headRef} ahead_by=${shaResolution.aheadBy}`,
        )
    } else {
        const releases = await requestPaginated(token, `/repos/${owner}/${repo}/releases`)
        /** @type {ReleaseRecord[]} */
        const publishedReleases = releases.filter((release) => !release.draft)
        baseRef = pickBaseTag(currentTag, currentVersion, publishedReleases, '', fallbackPackageName)
    }

    return { baseRef, headRef }
}

/**
 * Resolves linked issue/PR numbers only from commits and PRs that change the released package. A shared comparison range or associated PR alone does not establish that a change ships in this release.
 *
 * @param {string} token
 * @param {string} owner
 * @param {string} repo
 * @param {CommitRecord[]} commits
 * @param {string[]} skipLabels
 * @param {string} currentPackageName
 * @returns {Promise<number[]>}
 */
async function collectLinkedIssuesAndPrs(token, owner, repo, commits, skipLabels, currentPackageName) {
    const packagePaths = releasePackagePaths(currentPackageName)
    /** @type {Set<number>} */
    const linkedIssuesPrs = new Set()
    /** @type {Map<number, boolean>} */
    const prScope = new Map()

    for (const commit of commits) {
        if (
            !(await hasPackageChanges(
                token,
                `/repos/${owner}/${repo}/commits/${commit.sha}`,
                packagePaths,
            ))
        ) {
            continue
        }
        const commitUrl = `https://github.com/${owner}/${repo}/commit/${commit.sha}`

        const data = await requestGraphQL(
            token,
            `
            query($url: URI!) {
              resource(url: $url) {
                ... on Commit {
                  messageHeadlineHTML
                  messageBodyHTML
                  associatedPullRequests(first: 20) {
                    pageInfo {
                      hasNextPage
                    }
                    edges {
                      node {
                        bodyHTML
                        number
                        labels(first: 50) {
                          pageInfo {
                            hasNextPage
                          }
                          nodes {
                            name
                          }
                        }
                        timelineItems(itemTypes: [CONNECTED_EVENT, DISCONNECTED_EVENT], first: 100) {
                          pageInfo {
                            hasNextPage
                          }
                          nodes {
                            ... on ConnectedEvent {
                              __typename
                              isCrossRepository
                              subject {
                                __typename
                                ... on Issue {
                                  number
                                }
                                ... on PullRequest {
                                  number
                                }
                              }
                            }
                            ... on DisconnectedEvent {
                              __typename
                              isCrossRepository
                              subject {
                                __typename
                                ... on Issue {
                                  number
                                }
                                ... on PullRequest {
                                  number
                                }
                              }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
            `,
            { url: commitUrl },
        )
        /** @type {GraphQLCommitQueryData} */
        const queryData = data

        const resource = queryData.resource
        if (!resource) continue

        /** @type {GraphQLAssociatedPrNode[]} */
        const scopedPrs = []
        for (const { node: pr } of resource.associatedPullRequests?.edges || []) {
            let inScope = prScope.get(pr.number)
            if (inScope === undefined) {
                inScope = await hasPackageChanges(
                    token,
                    `/repos/${owner}/${repo}/pulls/${pr.number}/files`,
                    packagePaths,
                )
                prScope.set(pr.number, inScope)
            }
            if (inScope) scopedPrs.push(pr)
        }

        const commitHtmlSegments = [
            resource.messageHeadlineHTML || '',
            resource.messageBodyHTML || '',
            ...scopedPrs.map((pr) => pr.bodyHTML || ''),
        ].join(' ')

        for (const match of commitHtmlSegments.matchAll(closesMatcher)) {
            const issueNumber = Number.parseInt(match[1], 10)
            if (Number.isInteger(issueNumber)) {
                linkedIssuesPrs.add(issueNumber)
            }
        }

        for (const pr of scopedPrs) {
            const prLabels = (pr.labels?.nodes || []).map((label) => label.name)
            if (shouldSkipPr(skipLabels, prLabels)) {
                log(`Skipping PR #${pr.number} because skip-label matched`)
                continue
            }

            linkedIssuesPrs.add(pr.number)

            const timelineNodes = (pr.timelineItems?.nodes || [])
                .filter(
                    (node) =>
                        !node.isCrossRepository &&
                        node.subject &&
                        (node.subject.__typename === 'Issue' ||
                            node.subject.__typename === 'PullRequest') &&
                        Number.isInteger(node.subject.number),
                )
                .slice()
                .reverse()

            /** @type {Set<number>} */
            const seenTargets = new Set()
            for (const node of timelineNodes) {
                if (!node.subject) continue
                const targetNumber = node.subject.number
                if (seenTargets.has(targetNumber)) continue
                if (node.__typename === 'ConnectedEvent') {
                    linkedIssuesPrs.add(targetNumber)
                }
                seenTargets.add(targetNumber)
            }
        }
    }

    return [...linkedIssuesPrs].sort((left, right) => left - right)
}

/**
 * Source ownership follows the release-drafter scopes: Vite bundles the configurator but consumes the library as a separate package. Historical library source/docs/tests paths remain eligible when a comparison reaches before the monorepo move; root infrastructure needs a manual changelog entry.
 *
 * @param {string} packageName
 * @returns {string[]}
 */
function releasePackagePaths(packageName) {
    switch (packageName) {
        case 'tailwind-merge':
            return ['packages/tailwind-merge/', 'src/', 'docs/', 'tests/']
        case '@tailwind-merge/vite':
            return ['packages/vite/', 'packages/plugin-core/', 'packages/configurator/']
        case '@tailwind-merge/next':
            return ['packages/next/', 'packages/plugin-core/', 'packages/configurator/']
        default:
            throw new Error(`No release notification paths configured for package ${packageName}`)
    }
}

/**
 * Checks paginated commit or PR file changes, including the old path of a rename out of the package. GitHub limits both endpoints to a fixed number of files; reaching that cap without a match is inconclusive and must fail before posting rather than silently omit a package's targets.
 *
 * @param {string} token
 * @param {string} pathname
 * @param {string[]} packagePaths
 * @returns {Promise<boolean>}
 */
async function hasPackageChanges(token, pathname, packagePaths) {
    const pageSize = 100
    const fileLimit = 3000
    for (let page = 1; ; page += 1) {
        /** @type {{ filename: string, previous_filename?: string }[] | { files?: { filename: string, previous_filename?: string }[] } | null} */
        const payload = await requestJson(token, 'GET', pathname, { per_page: pageSize, page })
        const files = Array.isArray(payload) ? payload : payload?.files
        if (!Array.isArray(files)) {
            throw new Error(`Missing changed-file data for ${pathname}`)
        }
        if (
            files.some((file) =>
                packagePaths.some(
                    (prefix) =>
                        file.filename.startsWith(prefix) ||
                        file.previous_filename?.startsWith(prefix),
                ),
            )
        ) {
            return true
        }
        if (files.length < pageSize) return false
        if (page * pageSize >= fileLimit) {
            throw new Error(`Cannot establish package scope for ${pathname}: changed-file limit reached`)
        }
    }
}

/**
 * Removes targets that already received a release-commenter comment for the same package.
 *
 * Prerelease runs can cover an overlapping compare range after a version bump because their
 * base is resolved from npm-published SHA prereleases. The first prerelease comment is the useful
 * signal for a PR or issue; later prerelease passes should keep moving without adding more noise.
 * Comments for other packages don't count: a PR touching two packages legitimately receives one
 * comment per package release.
 *
 * @param {number[]} targetNumbers
 * @param {string} currentPackageName
 * @param {string} fallbackPackageName
 * @param {string} repository `owner/repo` of the repository whose release links count as release comments
 * @param {(issueNumber: number) => Promise<IssueComment[]>} loadComments
 * @returns {Promise<number[]>}
 */
async function filterTargetsWithoutReleaseComments(
    targetNumbers,
    currentPackageName,
    fallbackPackageName,
    repository,
    loadComments,
) {
    /** @type {number[]} */
    const nextTargets = []
    /** @type {SkippedTarget[]} */
    const skippedTargets = []

    for (const issueNumber of targetNumbers) {
        const comments = await loadComments(issueNumber)
        const existingReleaseComment = findReleaseComment(
            comments,
            currentPackageName,
            fallbackPackageName,
            repository,
        )

        if (existingReleaseComment) {
            skippedTargets.push({
                issueNumber,
                existingTag: existingReleaseComment.tag,
                commentUrl: existingReleaseComment.commentUrl,
            })
            continue
        }

        nextTargets.push(issueNumber)
    }

    if (skippedTargets.length > 0) {
        log(
            `Skipping ${skippedTargets.length} prerelease target(s) that already have release comments:\n${formatSkippedTargetDetails(
                skippedTargets,
            )}`,
        )
    }

    return nextTargets
}

/**
 * Finds the first release-commenter marker or legacy release URL in a list of comments that belongs to the given package.
 *
 * @param {IssueComment[]} comments
 * @param {string} currentPackageName
 * @param {string} fallbackPackageName
 * @param {string} repository `owner/repo` of the repository whose release links count as release comments
 * @returns {ReleaseComment | null}
 */
function findReleaseComment(comments, currentPackageName, fallbackPackageName, repository) {
    for (const comment of comments) {
        const existingTag = extractReleaseTagFromComment(comment.body || '', repository)
        if (!existingTag) continue

        const existingVersion = parseTag(existingTag)
        if (!existingVersion) continue
        if (resolveTagPackageName(existingVersion, fallbackPackageName) !== currentPackageName) {
            continue
        }

        return {
            tag: existingTag,
            commentUrl: comment.html_url,
        }
    }

    return null
}

/**
 * Formats skipped prerelease targets for compact workflow logs.
 *
 * @param {SkippedTarget[]} skippedTargets
 * @returns {string}
 */
function formatSkippedTargetDetails(skippedTargets) {
    const details = skippedTargets
        .slice(0, 20)
        .map(
            (target) =>
                `#${target.issueNumber} (existing ${target.existingTag}) ${target.commentUrl}`,
        )
        .join('\n')

    if (skippedTargets.length <= 20) return details

    return `${details}\n...and ${skippedTargets.length - 20} more`
}

/**
 * Validates that targets do not already have release comments that would make this run unsafe. The guard is scoped to the current tag's package: comments left by another package's releases are expected on pull requests that touched both packages and never count as violations.
 *
 * @param {string} token
 * @param {string} owner
 * @param {string} repo
 * @param {number[]} targetNumbers
 * @param {ParsedTag} currentVersion
 * @param {string} fallbackPackageName
 * @returns {Promise<GuardViolation[]>}
 */
async function checkGuardViolations(
    token,
    owner,
    repo,
    targetNumbers,
    currentVersion,
    fallbackPackageName,
) {
    if (currentVersion.isPrerelease) {
        log('Current release is a prerelease, skipping stable-release duplicate guard')
        return []
    }

    const currentPackageName = resolveTagPackageName(currentVersion, fallbackPackageName)

    /** @type {GuardViolation[]} */
    const violations = []

    for (const issueNumber of targetNumbers) {
        const comments = await requestPaginated(
            token,
            `/repos/${owner}/${repo}/issues/${issueNumber}/comments`,
        )
        /** @type {IssueComment[]} */
        const issueComments = comments

        for (const comment of issueComments) {
            const existingTag = extractReleaseTagFromComment(comment.body || '', `${owner}/${repo}`)
            if (!existingTag) continue

            const existingVersion = parseTag(existingTag)
            if (!existingVersion) continue
            if (
                resolveTagPackageName(existingVersion, fallbackPackageName) !== currentPackageName
            ) {
                continue
            }

            if (compareSemver(existingVersion, currentVersion) === 0) {
                violations.push({
                    issueNumber,
                    kind: 'duplicate',
                    existingTag,
                    commentUrl: comment.html_url,
                })
                break
            }

            if (!existingVersion.isPrerelease) {
                violations.push({
                    issueNumber,
                    kind: 'previous-release',
                    existingTag,
                    commentUrl: comment.html_url,
                })
                break
            }
        }
    }

    return violations
}

/**
 * Posts comments and/or labels for all resolved targets, or logs them in dry-run mode.
 *
 * @param {string} token
 * @param {string} owner
 * @param {string} repo
 * @param {number[]} targets
 * @param {string} commentBody
 * @param {string[]} labels
 * @param {boolean} dryRun
 * @returns {Promise<void>}
 */
async function postCommentsAndLabels(token, owner, repo, targets, commentBody, labels, dryRun) {
    /** @type {PostedComment[]} */
    const postedComments = []

    for (const issueNumber of targets) {
        if (commentBody) {
            if (dryRun) {
                log(`Dry run: would comment on #${issueNumber}`)
            } else {
                const createdComment = await requestJson(
                    token,
                    'POST',
                    `/repos/${owner}/${repo}/issues/${issueNumber}/comments`,
                    undefined,
                    { body: commentBody },
                )
                const commentUrl = getIssueCommentUrl(createdComment)

                if (commentUrl) {
                    log(`Posted comment on #${issueNumber}: ${commentUrl}`)
                    postedComments.push({ issueNumber, commentUrl })
                } else {
                    log(`Posted comment on #${issueNumber}; GitHub response did not include a URL`)
                }
            }
        }

        if (labels.length > 0) {
            if (dryRun) {
                log(`Dry run: would add labels [${labels.join(', ')}] to #${issueNumber}`)
            } else {
                await requestJson(
                    token,
                    'POST',
                    `/repos/${owner}/${repo}/issues/${issueNumber}/labels`,
                    undefined,
                    { labels },
                )
            }
        }
    }

    if (!dryRun) {
        writePostedCommentsSummary(postedComments)
    }
}

/**
 * Extracts the comment URL from the GitHub issue-comment creation response.
 *
 * @param {unknown} createdComment
 * @returns {string}
 */
function getIssueCommentUrl(createdComment) {
    if (!createdComment || typeof createdComment !== 'object') return ''

    const commentUrl = /** @type {{html_url?: unknown}} */ (createdComment).html_url

    return typeof commentUrl === 'string' ? commentUrl : ''
}

/**
 * Appends posted comment URLs to the GitHub Actions job summary for later run-level inspection.
 *
 * @param {PostedComment[]} postedComments
 */
function writePostedCommentsSummary(postedComments) {
    if (!postedComments.length) return

    const stepSummaryPath = process.env.GITHUB_STEP_SUMMARY
    if (!stepSummaryPath) return

    fs.appendFileSync(stepSummaryPath, `\n${formatPostedCommentsSummary(postedComments)}\n`, 'utf8')
    log(`Wrote ${postedComments.length} posted comment URL(s) to the workflow summary`)
}

/**
 * Formats posted comment URLs as a compact Markdown summary section.
 *
 * @param {PostedComment[]} postedComments
 * @returns {string}
 */
function formatPostedCommentsSummary(postedComments) {
    const commentList = postedComments
        .map((comment) => `- #${comment.issueNumber}: ${comment.commentUrl}`)
        .join('\n')

    return `### Release commenter posted comments\n\n${commentList}`
}

/**
 * Writes a namespaced log line for easier workflow debugging.
 *
 * @param {string} message
 */
function log(message) {
    // eslint-disable-next-line no-console -- Intentional logging
    console.log(`[release-commenter] ${message}`)
}

/**
 * Writes a namespaced error line for easier workflow debugging.
 *
 * @param {string} message
 */
function logError(message) {
    const normalizedMessage = message.startsWith('Error:') ? message : `Error: ${message}`
    // eslint-disable-next-line no-console -- Error logging for action run diagnostics
    console.error(`[release-commenter] ${normalizedMessage}`)
}

/**
 * Reads an action input by name and returns a normalized string value.
 *
 * @param {string} name
 * @param {string} [fallback]
 * @returns {string}
 */
function getInput(name, fallback = '') {
    // GitHub Actions exposes JS action inputs as INPUT_<NAME> where only spaces are normalized.
    // For compatibility with local runs and historical code, also support "-" -> "_" fallback.
    const canonicalKey = `INPUT_${name.replace(/ /g, '_').toUpperCase()}`
    const legacyKey = canonicalKey.replaceAll('-', '_')
    return (process.env[canonicalKey] ?? process.env[legacyKey] ?? fallback).trim()
}

/**
 * Parses typical truthy string forms used in workflow inputs.
 *
 * @param {string} rawValue
 * @returns {boolean}
 */
function parseBooleanInput(rawValue) {
    return ['1', 'true', 'yes', 'on'].includes(rawValue.trim().toLowerCase())
}

/**
 * @typedef {{
 *   packageName: string | null
 *   versionText: string
 * }} TagNameSplit
 */

/**
 * Splits an optional package prefix off a tag and normalizes the version text. Monorepo release tags are `<package-name>@<version>` where the package name may itself be scoped (`@scope/name`), so the split happens at the last `@` past position 0; tags without a package prefix are the repo's pre-monorepo history and keep the legacy leading-`v` handling.
 *
 * @param {string} rawTag
 * @returns {TagNameSplit}
 */
function splitTagPackageName(rawTag) {
    let normalized = rawTag.trim()
    if (normalized.startsWith('refs/tags/')) {
        normalized = normalized.slice('refs/tags/'.length)
    }

    const separatorIndex = normalized.lastIndexOf('@')
    if (separatorIndex > 0) {
        return {
            packageName: normalized.slice(0, separatorIndex),
            versionText: normalized.slice(separatorIndex + 1),
        }
    }

    return {
        packageName: null,
        versionText: normalized.startsWith('v') ? normalized.slice(1) : normalized,
    }
}

/**
 * Resolves which package a parsed tag belongs to. Tags without a package prefix (legacy `v*` and plain npm version strings) belong to the fallback package, so the pre-monorepo release history stays attached to it.
 *
 * @param {ParsedTag} version
 * @param {string} fallbackPackageName
 * @returns {string}
 */
function resolveTagPackageName(version, fallbackPackageName) {
    return version.packageName ?? fallbackPackageName
}

/**
 * Parses a semver tag with an optional `<package-name>@` namespace prefix and optional legacy `v` or `refs/tags/` prefixes.
 *
 * @param {string | null | undefined} tag
 * @returns {ParsedTag | null}
 */
function parseTag(tag) {
    if (!tag) return null
    const { packageName, versionText } = splitTagPackageName(tag)

    const match = versionText.match(
        /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+([0-9A-Za-z.-]+))?$/,
    )
    if (!match) return null

    const [, majorRaw, minorRaw, patchRaw, prereleaseRaw] = match
    const prerelease = prereleaseRaw ? prereleaseRaw.split('.') : []

    return {
        packageName,
        major: Number.parseInt(majorRaw, 10),
        minor: Number.parseInt(minorRaw, 10),
        patch: Number.parseInt(patchRaw, 10),
        prerelease,
        isPrerelease: prerelease.length > 0,
    }
}

/**
 * Compares two prerelease identifiers according to semver precedence rules.
 *
 * @param {string} a
 * @param {string} b
 * @returns {-1 | 0 | 1}
 */
function comparePrereleaseIdentifiers(a, b) {
    const aIsNumber = /^[0-9]+$/.test(a)
    const bIsNumber = /^[0-9]+$/.test(b)

    if (aIsNumber && bIsNumber) {
        const aNumber = Number.parseInt(a, 10)
        const bNumber = Number.parseInt(b, 10)
        return aNumber === bNumber ? 0 : aNumber < bNumber ? -1 : 1
    }

    if (aIsNumber && !bIsNumber) return -1
    if (!aIsNumber && bIsNumber) return 1
    if (a === b) return 0
    return a < b ? -1 : 1
}

/**
 * Compares two parsed semver values.
 *
 * @param {ParsedTag} a
 * @param {ParsedTag} b
 * @returns {-1 | 0 | 1}
 */
function compareSemver(a, b) {
    if (a.major !== b.major) return a.major < b.major ? -1 : 1
    if (a.minor !== b.minor) return a.minor < b.minor ? -1 : 1
    if (a.patch !== b.patch) return a.patch < b.patch ? -1 : 1

    if (!a.isPrerelease && !b.isPrerelease) return 0
    if (a.isPrerelease && !b.isPrerelease) return -1
    if (!a.isPrerelease && b.isPrerelease) return 1

    const maxLength = Math.max(a.prerelease.length, b.prerelease.length)
    for (let index = 0; index < maxLength; index += 1) {
        const aIdentifier = a.prerelease[index]
        const bIdentifier = b.prerelease[index]

        if (aIdentifier === undefined) return -1
        if (bIdentifier === undefined) return 1

        const identifierComparison = comparePrereleaseIdentifiers(aIdentifier, bIdentifier)
        if (identifierComparison !== 0) return identifierComparison
    }

    return 0
}

/**
 * Compares only the major/minor/patch parts of two parsed semver values.
 *
 * SHA-suffixed prerelease identifiers are commit hashes, so their lexical semver ordering is not a
 * meaningful proxy for publish time or git ancestry. Core-version comparison lets the prerelease
 * fallback keep all candidates from the nearest previous version line and then choose the actual
 * nearest ancestor by GitHub compare distance.
 *
 * @param {ParsedTag} a
 * @param {ParsedTag} b
 * @returns {-1 | 0 | 1}
 */
function compareCoreVersion(a, b) {
    if (a.major !== b.major) return a.major < b.major ? -1 : 1
    if (a.minor !== b.minor) return a.minor < b.minor ? -1 : 1
    if (a.patch !== b.patch) return a.patch < b.patch ? -1 : 1

    return 0
}

/**
 * Normalizes commit SHA casing.
 *
 * @param {string} value
 * @returns {string}
 */
function normalizeSha(value) {
    return value.toLowerCase()
}

/**
 * Checks whether a prerelease identifier looks like a git SHA.
 *
 * @param {string} value
 * @returns {boolean}
 */
function isShaLike(value) {
    return /^[0-9a-f]{7,40}$/i.test(value)
}

/**
 * Compares only major/minor/patch semver parts.
 *
 * @param {ParsedTag} a
 * @param {ParsedTag} b
 * @returns {boolean}
 */
function sameCoreVersion(a, b) {
    return compareCoreVersion(a, b) === 0
}

/**
 * Formats the stable semver core for messages and workflow diagnostics.
 *
 * @param {ParsedTag} version
 * @returns {string}
 */
function formatCoreVersion(version) {
    return `${version.major}.${version.minor}.${version.patch}`
}

/**
 * Picks candidate npm SHA prereleases to compare against the current prerelease.
 *
 * Prefer same-core candidates because a dev publish usually advances within the same package
 * version. On the first dev publish after a version bump, use all candidates from the highest lower
 * core version instead of choosing one full semver value; with hash suffixes, semver prerelease
 * ordering would otherwise sort by SHA text and can select an older commit.
 *
 * @param {ShaPrereleaseCandidate[]} matchingDevCandidates
 * @param {ParsedTag} currentVersion
 * @returns {ShaPrereleaseCandidateSelection}
 */
function pickShaPrereleaseCandidatePool(matchingDevCandidates, currentVersion) {
    const sameCoreCandidates = matchingDevCandidates.filter((candidate) =>
        sameCoreVersion(candidate.parsedVersion, currentVersion),
    )

    if (sameCoreCandidates.length > 0) {
        return {
            candidates: sameCoreCandidates,
            usedSameCoreVersion: true,
            fallbackCoreVersion: null,
        }
    }

    const fallbackCandidates = matchingDevCandidates.filter(
        (candidate) => compareCoreVersion(candidate.parsedVersion, currentVersion) < 0,
    )
    const fallbackCoreVersion = fallbackCandidates.reduce(
        /**
         * @param {ParsedTag | null} highestCore
         * @param {ShaPrereleaseCandidate} candidate
         * @returns {ParsedTag | null}
         */
        (highestCore, candidate) =>
            !highestCore || compareCoreVersion(candidate.parsedVersion, highestCore) > 0
                ? candidate.parsedVersion
                : highestCore,
        null,
    )
    const candidates = fallbackCoreVersion
        ? fallbackCandidates.filter((candidate) =>
              sameCoreVersion(candidate.parsedVersion, fallbackCoreVersion),
          )
        : []

    return {
        candidates,
        usedSameCoreVersion: false,
        fallbackCoreVersion,
    }
}

/**
 * Gets prerelease prefix (everything before the last prerelease segment).
 *
 * @param {ParsedTag} version
 * @returns {string}
 */
function getPrereleasePrefix(version) {
    return version.prerelease.slice(0, -1).join('.')
}

/**
 * Detects prerelease tags where the final identifier is a git SHA.
 *
 * @param {ParsedTag} version
 * @returns {ShaPrereleaseContext | null}
 */
function getShaPrereleaseContext(version) {
    if (!version.isPrerelease || version.prerelease.length < 2) return null
    const maybeSha = version.prerelease[version.prerelease.length - 1]
    if (!isShaLike(maybeSha)) return null

    const prereleasePrefix = getPrereleasePrefix(version)
    if (!prereleasePrefix) return null

    return {
        prereleasePrefix,
        currentSha: normalizeSha(maybeSha),
    }
}

/**
 * Builds release display metadata from release-event payload when tags match.
 *
 * @param {string} currentTag
 * @param {ReleaseRecord | undefined} payloadRelease
 * @returns {ReleaseInfo | null}
 */
function releaseLabelAndUrl(currentTag, payloadRelease) {
    if (payloadRelease?.tag_name === currentTag) {
        return {
            tag: payloadRelease.tag_name,
            name: payloadRelease.name || payloadRelease.tag_name,
            htmlUrl:
                payloadRelease.html_url ||
                `https://github.com/${repository}/releases/tag/${currentTag}`,
        }
    }

    return null
}

/**
 * Expands template placeholders for release name/tag/link values.
 *
 * @param {string} rawTemplate
 * @param {string} releaseLabel
 * @param {string} releaseTag
 * @param {string} releaseUrl
 * @returns {string}
 */
function resolveTemplate(rawTemplate, releaseLabel, releaseTag, releaseUrl) {
    return rawTemplate
        .split('{release_link}')
        .join(`[${releaseLabel}](${releaseUrl})`)
        .split('{release_name}')
        .join(releaseLabel)
        .split('{release_tag}')
        .join(releaseTag)
}

/**
 * Resolves a comma-separated label list template into concrete label names.
 *
 * @param {string} rawTemplate
 * @param {string} releaseLabel
 * @param {string} releaseTag
 * @param {string} releaseUrl
 * @returns {string[]}
 */
function parseTemplateList(rawTemplate, releaseLabel, releaseTag, releaseUrl) {
    if (!rawTemplate) return []
    return resolveTemplate(rawTemplate, releaseLabel, releaseTag, releaseUrl)
        .split(',')
        .map((entry) => entry.trim())
        .filter(Boolean)
}

/**
 * Decodes URL-encoded tag values when possible.
 *
 * @param {string} rawTag
 * @returns {string}
 */
function decodeTag(rawTag) {
    try {
        return decodeURIComponent(rawTag)
    } catch {
        return rawTag
    }
}

/**
 * Extracts a previously-commented release tag from marker or release URL.
 *
 * The URL fallback recognizes release comments posted before the marker existed, which link to the release in this repository. Links to other repositories' releases are ignored: un-prefixed tags count as the fallback package's legacy tags, so a maintainer comment linking to a dependency's release like `v6.0.0` would otherwise look like an earlier release comment and fail the stable-release guard.
 *
 * @param {string | null | undefined} body
 * @param {string} repository `owner/repo` of the repository whose release links count
 * @returns {string | null}
 */
function extractReleaseTagFromComment(body, repository) {
    if (!body) return null

    const markerMatch = body.match(releaseTagMarkerRegex)
    if (markerMatch) return decodeTag(markerMatch[1])

    for (const [, linkOwner, linkRepo, tag] of body.matchAll(releaseTagUrlRegex)) {
        // GitHub owner and repository names are case-insensitive.
        if (`${linkOwner}/${linkRepo}`.toLowerCase() === repository.toLowerCase()) {
            return decodeTag(tag)
        }
    }

    return null
}

/**
 * Builds an HTML marker persisted in each release comment for guard checks.
 *
 * @param {string} tag
 * @param {boolean} isPrerelease
 * @param {string | null} runUrl
 * @returns {string}
 */
function releaseCommentMarker(tag, isPrerelease, runUrl) {
    const runFragment = runUrl ? `; run_url=${runUrl}` : ''
    return `<!-- release-commenter: tag=${tag}; prerelease=${isPrerelease}${runFragment} -->`
}

/**
 * Builds the URL for the current workflow run when available.
 *
 * @returns {string | null}
 */
function getCurrentRunUrl() {
    if (!repository || !githubRunId) return null
    return `${githubServerUrl}/${repository}/actions/runs/${githubRunId}`
}

/**
 * Reads and parses the GitHub event payload file.
 *
 * @returns {EventPayload}
 */
function readEventPayload() {
    if (!eventPath) {
        throw new Error('Missing GITHUB_EVENT_PATH')
    }
    return JSON.parse(fs.readFileSync(eventPath, 'utf8'))
}

/**
 * Builds an API URL path under the current GitHub API base URL.
 *
 * @param {string} pathname
 * @returns {string}
 */
function githubApiPath(pathname) {
    return `${apiUrl}${pathname}`
}

/**
 * Builds an npm registry URL path under the current registry base URL.
 *
 * @param {string} packageName
 * @returns {string}
 */
function npmRegistryPath(packageName) {
    const registryRoot = npmRegistryUrl.endsWith('/') ? npmRegistryUrl.slice(0, -1) : npmRegistryUrl
    return `${registryRoot}/${encodeURIComponent(packageName)}`
}

/**
 * Converts a git-like tag string into an npm version string, dropping any package namespace prefix.
 *
 * @param {string} tag
 * @returns {string}
 */
function npmVersionFromTag(tag) {
    return splitTagPackageName(tag).versionText
}

/**
 * Builds the npm package version URL for a given tag.
 *
 * @param {string} packageName
 * @param {string} tag
 * @returns {string}
 */
function npmVersionUrl(packageName, tag) {
    const version = npmVersionFromTag(tag)
    return `https://www.npmjs.com/package/${packageName}/v/${encodeURIComponent(version)}`
}

/**
 * Executes an authenticated GitHub REST request and parses JSON responses.
 *
 * @template T
 * @param {string} token
 * @param {string} method
 * @param {string} pathname
 * @param {Record<string, string | number | boolean | null | undefined>} [queryParams]
 * @param {unknown} [body]
 * @returns {Promise<T | null>}
 */
async function requestJson(token, method, pathname, queryParams, body) {
    const url = new URL(githubApiPath(pathname))
    if (queryParams) {
        for (const [key, value] of Object.entries(queryParams)) {
            if (value === undefined || value === null || value === '') continue
            url.searchParams.set(key, String(value))
        }
    }

    const response = await fetch(url, {
        method,
        headers: {
            Accept: 'application/vnd.github+json',
            Authorization: `Bearer ${token}`,
            'X-GitHub-Api-Version': apiVersionHeader,
            'Content-Type': 'application/json',
        },
        body: body ? JSON.stringify(body) : undefined,
    })

    if (response.status === 204) {
        return null
    }

    if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`${method} ${pathname} failed (${response.status}): ${errorText}`)
    }

    return /** @type {Promise<T>} */ (response.json())
}

/**
 * Executes a REST request and returns `null` for not-found resources.
 *
 * @template T
 * @param {string} token
 * @param {string} method
 * @param {string} pathname
 * @param {Record<string, string | number | boolean | null | undefined>} [queryParams]
 * @param {unknown} [body]
 * @returns {Promise<T | null>}
 */
async function requestJsonOrNull(token, method, pathname, queryParams, body) {
    try {
        return await requestJson(token, method, pathname, queryParams, body)
    } catch (error) {
        if (error instanceof Error && error.message.includes('failed (404):')) {
            return null
        }
        throw error
    }
}

/**
 * Fetches all pages from a REST list endpoint with `per_page=100`.
 *
 * @template T
 * @param {string} token
 * @param {string} pathname
 * @param {Record<string, string | number | boolean | null | undefined>} [baseQueryParams]
 * @returns {Promise<T[]>}
 */
async function requestPaginated(token, pathname, baseQueryParams) {
    /** @type {T[]} */
    const records = []
    for (let page = 1; ; page += 1) {
        const pageData = await requestJson(token, 'GET', pathname, {
            ...baseQueryParams,
            per_page: 100,
            page,
        })
        if (!Array.isArray(pageData) || pageData.length === 0) break
        const typedPageData = /** @type {T[]} */ (pageData)
        records.push(...typedPageData)
        if (pageData.length < 100) break
    }
    return records
}

/**
 * Executes an authenticated GraphQL request.
 *
 * @template T
 * @param {string} token
 * @param {string} query
 * @param {Record<string, unknown>} variables
 * @returns {Promise<T>}
 */
async function requestGraphQL(token, query, variables) {
    const response = await fetch(graphqlUrl, {
        method: 'POST',
        headers: {
            Accept: 'application/vnd.github+json',
            Authorization: `Bearer ${token}`,
            'X-GitHub-Api-Version': apiVersionHeader,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ query, variables }),
    })

    if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`POST /graphql failed (${response.status}): ${errorText}`)
    }

    const payload = /** @type {{data: T, errors?: Array<{message: string}>}} */ (
        await response.json()
    )
    if (payload.errors?.length) {
        throw new Error(
            `GraphQL errors: ${payload.errors
                .map((graphQLError) => graphQLError.message)
                .join('; ')}`,
        )
    }

    return payload.data
}

/**
 * Fetches all published npm versions for a package.
 *
 * @param {string} packageName
 * @returns {Promise<string[]>}
 */
async function fetchNpmVersions(packageName) {
    const response = await fetch(npmRegistryPath(packageName), {
        headers: {
            Accept: 'application/json',
        },
    })

    if (!response.ok) {
        const errorText = await response.text()
        throw new Error(
            `npm registry request failed (${response.status}) for ${packageName}: ${errorText}`,
        )
    }

    const packument = /** @type {NpmPackument} */ (await response.json())
    return Object.keys(packument.versions || {})
}

/**
 * Resolves a base SHA for SHA-suffixed prerelease tags by using npm-published versions
 * with the same prerelease prefix and choosing the nearest ancestor in git history.
 *
 * @param {string} token
 * @param {string} owner
 * @param {string} repo
 * @param {string} packageName
 * @param {ParsedTag} currentVersion
 * @param {ShaPrereleaseContext} currentContext
 * @returns {Promise<ShaBaseResolution>}
 */
async function resolveShaPrereleaseBaseRef(
    token,
    owner,
    repo,
    packageName,
    currentVersion,
    currentContext,
) {
    const npmVersions = await fetchNpmVersions(packageName)
    log(
        `Using npm SHA prerelease strategy for ${packageName} (${currentContext.prereleasePrefix}), checking ${npmVersions.length} npm version(s)`,
    )

    /** @type {ShaPrereleaseCandidate[]} */
    const matchingDevCandidates = []
    for (const npmVersion of npmVersions) {
        const parsedNpmVersion = parseTag(npmVersion)
        if (!parsedNpmVersion) continue

        const npmContext = getShaPrereleaseContext(parsedNpmVersion)
        if (!npmContext) continue
        if (npmContext.prereleasePrefix !== currentContext.prereleasePrefix) continue
        if (npmContext.currentSha === currentContext.currentSha) continue

        matchingDevCandidates.push({
            npmVersion,
            parsedVersion: parsedNpmVersion,
            sha: npmContext.currentSha,
        })
    }

    const candidateSelection = pickShaPrereleaseCandidatePool(matchingDevCandidates, currentVersion)
    const candidatePool = candidateSelection.candidates

    if (!candidatePool.length) {
        throw new Error(
            `No prior npm versions found for ${packageName} with prerelease prefix "${currentContext.prereleasePrefix}" (same core ${formatCoreVersion(
                currentVersion,
            )} or earlier core versions)`,
        )
    }

    log(
        candidateSelection.usedSameCoreVersion
            ? `Found ${candidatePool.length} prior same-core dev version(s)`
            : `No same-core prior dev versions found; falling back to highest prior core version ${formatCoreVersion(
                  /** @type {ParsedTag} */ (candidateSelection.fallbackCoreVersion),
              )} (${candidatePool.length} candidate(s))`,
    )

    /** @type {Map<string, string>} */
    const shaToVersion = new Map()
    for (const candidate of candidatePool) {
        if (!shaToVersion.has(candidate.sha)) {
            shaToVersion.set(candidate.sha, candidate.npmVersion)
        }
    }

    /** @type {{baseSha: string, sourceVersion: string, aheadBy: number} | null} */
    let bestMatch = null

    for (const [candidateSha, sourceVersion] of shaToVersion.entries()) {
        try {
            const compareResponse = await requestJson(
                token,
                'GET',
                `/repos/${owner}/${repo}/compare/${encodeURIComponent(candidateSha)}...${encodeURIComponent(currentContext.currentSha)}`,
            )
            /** @type {CompareData} */
            const comparePayload = /** @type {CompareData} */ (compareResponse)

            if (comparePayload.status !== 'ahead') continue
            const aheadBy = comparePayload.ahead_by ?? Number.POSITIVE_INFINITY
            if (!Number.isFinite(aheadBy) || aheadBy <= 0) continue

            if (!bestMatch || aheadBy < bestMatch.aheadBy) {
                bestMatch = {
                    baseSha: candidateSha,
                    sourceVersion,
                    aheadBy,
                }
            }
        } catch (error) {
            const message = error instanceof Error ? error.message : String(error)
            log(
                `Skipping npm candidate ${sourceVersion} (${candidateSha}) because compare failed: ${message}`,
            )
        }
    }

    if (!bestMatch) {
        throw new Error(
            `Could not resolve an ancestor prerelease commit for ${currentContext.currentSha} from npm-published versions`,
        )
    }

    log(
        `Selected npm prerelease base: version=${bestMatch.sourceVersion} base_sha=${bestMatch.baseSha} head_sha=${currentContext.currentSha} ahead_by=${bestMatch.aheadBy}`,
    )

    return {
        baseRef: bestMatch.baseSha,
        headRef: currentContext.currentSha,
        sourceVersion: bestMatch.sourceVersion,
        aheadBy: bestMatch.aheadBy,
    }
}

/**
 * Resolves display metadata for the current release tag.
 *
 * @param {string} token
 * @param {string} owner
 * @param {string} repo
 * @param {string} currentTag
 * @param {ReleaseRecord | undefined} payloadRelease
 * @returns {Promise<ReleaseInfo>}
 */
async function getCurrentRelease(token, owner, repo, currentTag, payloadRelease) {
    const directRelease = releaseLabelAndUrl(currentTag, payloadRelease)
    if (directRelease) return directRelease

    const apiRelease = await requestJsonOrNull(
        token,
        'GET',
        `/repos/${owner}/${repo}/releases/tags/${encodeURIComponent(currentTag)}`,
    )

    if (apiRelease) {
        return {
            tag: apiRelease.tag_name,
            name: apiRelease.name || apiRelease.tag_name,
            htmlUrl:
                apiRelease.html_url ||
                `https://github.com/${owner}/${repo}/releases/tag/${currentTag}`,
        }
    }

    return {
        tag: currentTag,
        name: currentTag,
        htmlUrl: `https://github.com/${owner}/${repo}/releases/tag/${currentTag}`,
    }
}

/**
 * Picks the most recent semver-compatible base tag for comparison, considering only releases of the same package. Legacy un-prefixed tags count as the fallback package's releases, so the first namespaced release still finds the pre-monorepo history as its base.
 *
 * Returns null for a 0.1.0 release with no same-package history: 0.1.0 is always a package's first version in this repo, so having no base is the expected state rather than an error, and the caller skips commenting (use a manual base-tag input if comments are wanted for a first release). Every other empty result still throws — for a version above 0.1.0, missing history means release tooling is broken, and failing loudly beats silently skipping comments.
 *
 * @param {string} currentTag
 * @param {ParsedTag} currentVersion
 * @param {ReleaseRecord[]} allReleases
 * @param {string} manualBaseTag
 * @param {string} fallbackPackageName
 * @returns {string | null}
 */
function pickBaseTag(currentTag, currentVersion, allReleases, manualBaseTag, fallbackPackageName) {
    if (manualBaseTag) {
        const parsedManualTag = parseTag(manualBaseTag)
        if (!parsedManualTag) {
            throw new Error(`Input base-tag "${manualBaseTag}" is not a valid semver tag`)
        }
        return manualBaseTag
    }

    const currentPackageName = resolveTagPackageName(currentVersion, fallbackPackageName)

    /** @type {Array<{tag: string, version: ParsedTag}>} */
    const parsedReleases = []
    for (const release of allReleases) {
        const version = parseTag(release.tag_name)
        if (!version) continue
        if (resolveTagPackageName(version, fallbackPackageName) !== currentPackageName) continue
        parsedReleases.push({ tag: release.tag_name, version })
    }

    const candidates = parsedReleases
        .filter((release) => release.tag !== currentTag)
        .filter((release) => compareSemver(release.version, currentVersion) < 0)
        .filter((release) => (currentVersion.isPrerelease ? true : !release.version.isPrerelease))
        .sort((left, right) => compareSemver(right.version, left.version))

    if (!candidates.length) {
        if (isFirstReleaseVersion(currentVersion)) {
            return null
        }

        const mode = currentVersion.isPrerelease ? 'all semver tags' : 'stable tags'
        throw new Error(
            `Could not find previous release tag for ${currentTag} (package ${currentPackageName}) in ${mode}`,
        )
    }

    return candidates[0].tag
}

/**
 * Checks for the stable 0.1.0 version that every package in this repo starts its release history with.
 *
 * @param {ParsedTag} version
 * @returns {boolean}
 */
function isFirstReleaseVersion(version) {
    return version.major === 0 && version.minor === 1 && version.patch === 0 && !version.isPrerelease
}

/**
 * Returns true when an associated PR should be skipped based on labels.
 *
 * @param {string[]} skipLabels
 * @param {string[]} prLabels
 * @returns {boolean}
 */
function shouldSkipPr(skipLabels, prLabels) {
    if (!skipLabels.length) return false
    return skipLabels.some((skipLabel) => prLabels.includes(skipLabel))
}

module.exports = {
    __testing: {
        checkGuardViolations,
        collectLinkedIssuesAndPrs,
        compareCoreVersion,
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
}
