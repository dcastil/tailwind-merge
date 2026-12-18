import { fileURLToPath } from 'node:url'

import { describe, expect, test } from 'vitest'
import { createTailwindMerge, twMerge as defaultTwMerge } from 'tailwind-merge'

import { generate } from '../src'
import { loadDesignSystems } from '../src/design-system'
import { emitModule } from '../src/emit'
import { materializeConfig } from '../src/materialize'
import { prunePlan } from '../src/prune'

import { assertTailwindConformance, css, importEmittedModule } from './fixture-utils'

const base = fileURLToPath(new URL('.', import.meta.url))
const vanillaCss = "@import 'tailwindcss';"

const { code, config, plan } = await generate({ css: vanillaCss, base })
const generatedTwMerge = createTailwindMerge(() => config)

test.each(['compact', 'exact'] as const)('emits own __proto__ theme entries with %s encoding', async (encoding) => {
    const generated = await generate({
        css: css`
            @import 'tailwindcss';
            @theme {
                --color-__proto__-100: #111;
                --color-__proto__-200: #222;
                --color-__proto__-300: #333;
            }
        `,
        base,
        encoding,
    })
    const candidates = ['bg-__proto__-100', 'bg-__proto__-200', 'text-__proto__-300', 'text-__proto__-100']
    for (const plan of [generated.plan, prunePlan(generated.plan, candidates)]) {
        const expectedConfig = materializeConfig(plan)
        const inMemory = createTailwindMerge(() => expectedConfig)
        for (const format of ['ts', 'js'] as const) {
            const emitted = await importEmittedModule(emitModule(plan, { format }), format)
            for (const [first, second] of [[candidates[0], candidates[1]], [candidates[2], candidates[3]]]) {
                const input = `${first} ${second}`
                expect(inMemory(input)).toBe(second)
                expect(emitted.twMerge(input)).toBe(second)
            }
            expect(emitted.getConfig()).toEqual(expectedConfig)
        }
    }
})

describe('generate from vanilla Tailwind CSS', () => {
    test('merges existing classes like the default twMerge', () => {
        const classLists = [
            'p-2 p-3',
            'px-2 p-3',
            'p-3 px-2',
            'p-13 p-2',
            'p-px p-1',
            'm-auto -m-2',
            'inset-x-1 left-2',
            'left-2 inset-x-1',
            'w-4 h-4 size-8',
            'text-sm text-lg',
            'text-lg text-red-500',
            'text-red-500 text-lg',
            'text-xl text-[2rem]',
            'text-center text-left',
            'font-bold font-sans',
            'font-sans font-serif',
            'font-bold font-medium',
            'tracking-tight tracking-wide',
            'bg-red-500 bg-blue-600',
            'bg-red-500/50 bg-blue-600/80',
            'bg-linear-to-r bg-red-500',
            'from-red-500 via-blue-500 from-green-200',
            'rounded-lg rounded-t-md',
            'rounded-t-md rounded-lg',
            'border-2 border-red-500',
            'border-red-500 border-blue-500',
            'shadow shadow-lg',
            'shadow-lg shadow-red-500',
            'ring ring-2',
            'stroke-red-500 stroke-2',
            'stroke-2 stroke-[percentage:var(--width)]',
            'stroke-(percentage:--width) stroke-2',
            'stroke-2 stroke-(number:--width)',
            'stroke-none stroke-(number:--width)',
            'grid-cols-2 grid-cols-4',
            'aspect-video aspect-square',
            'hover:p-2 hover:p-4',
            'hover:focus:p-2 focus:hover:p-4',
            '!p-2 !p-3',
            'p-[2px] p-3',
            'bg-[url(/img.png)] bg-red-500',
            'bg-transparent bg-current bg-inherit',
            'text-transparent text-red-500',
        ]

        for (const classList of classLists) {
            expect({ classList, result: generatedTwMerge(classList) }).toEqual({
                classList,
                result: defaultTwMerge(classList),
            })
        }
    })

    test('matches Tailwind conflict semantics across the design-system class list', async () => {
        const { project: designSystem } = await loadDesignSystems({ css: vanillaCss, base })
        const conformance = assertTailwindConformance(designSystem, generatedTwMerge, plan)

        // The intended-divergence report: pairs where the generated config matches Tailwind while the default config doesn't — known misclassifications that exact theme knowledge fixes.
        expect(conformance.improvementsOverDefault).toMatchSnapshot()
    })

    test('intentionally diverges from default twMerge on nonexistent class names', () => {
        // The default config's permissive color scale swallows any `bg-*` value, so a typo conflicts away a real class. The generated config knows the theme exactly and leaves unknown classes alone, like any non-Tailwind class.
        expect(defaultTwMerge('bg-doesnotexist bg-red-500')).toBe('bg-red-500')
        expect(generatedTwMerge('bg-doesnotexist bg-red-500')).toBe('bg-doesnotexist bg-red-500')
    })

    test('intentionally diverges from default twMerge on font sizes after leading', () => {
        // The default config keeps the `font-size` → `leading` conflict only for compatibility. In Tailwind CSS v4 an earlier `leading-*` keeps applying after a font size without a line-height modifier, and the generated config follows that.
        expect(defaultTwMerge('text-base leading-7 text-lg')).toBe('text-lg')
        expect(generatedTwMerge('text-base leading-7 text-lg')).toBe('leading-7 text-lg')
        expect(generatedTwMerge('leading-7 text-[2rem]')).toBe('leading-7 text-[2rem]')

        // A line-height modifier still overrides `leading-*` in both
        expect(defaultTwMerge('leading-7 text-lg/8')).toBe('text-lg/8')
        expect(generatedTwMerge('leading-7 text-lg/8')).toBe('text-lg/8')
    })

    test('chooses the expected scale encodings', () => {
        expect(plan.report.scaleStrategies['color']).toBe('families')
        expect(plan.report.scaleStrategies['text']).toBe('mixed:isTshirtSize')
        expect(plan.report.scaleStrategies['spacing']).toBe('multiplier')
        expect(plan.report.scaleStrategies['font-weight']).toBe('enumerated')
    })

    test('needs no augmentations on the vanilla theme', () => {
        expect(plan.report.augmentedClassGroups).toEqual({})
        expect(plan.report.unassignedClasses).toEqual([])
    })

    test('emitted module matches its file snapshot', async () => {
        // A file snapshot instead of an inline one: the committed artifact is reviewable as real TypeScript and, living inside tests/, is type-checked against the library's public types by the package's `test:types` script.
        await expect(code).toMatchFileSnapshot('./__snapshots__/vanilla.snap.ts')
    })

    test("format: 'js' emits the same module minus the TypeScript syntax", async () => {
        const { code: jsCode } = await generate({ css: vanillaCss, base, format: 'js' })

        expect(jsCode).not.toContain('type Config')
        expect(jsCode).not.toContain('satisfies')
        // The exact delta to the TypeScript emission: the type import and the `satisfies` check — nothing that affects runtime behavior. This equality is deliberate; if the emitter grows another TS-only construct, this test forces the js format to account for it.
        expect(jsCode).toBe(
            code
                .replace(', type Config', '')
                .replace(' satisfies Config<string, never>', ''),
        )
    })

    test.each(['ts', 'js'] as const)('a pruned plan without validators imports none (%s)', async (format) => {
        // Literal-only usage leaves no validator behind; the import must go with the destructuring, or `noUnusedLocals` rejects the emitted TypeScript.
        const pruned = prunePlan(plan, ['flex', 'hidden'])
        const emitted = emitModule(pruned, { format })

        expect(emitted).not.toContain('validators as v')
        const module = await importEmittedModule(emitted, format)
        expect(module.twMerge('flex hidden')).toBe('hidden')
        expect(module.getConfig()).toEqual(materializeConfig(pruned))
    })

    test("a result's prune yields what generating with the prune option would have", async () => {
        // The fixture helper derives every pruned fixture from the unpruned one through this method instead of generating twice; the contract it relies on — same classification, same emission options — is pinned here against the real thing.
        const usedClasses = ['p-4', 'px-2', 'hover:text-red-500', 'text-[2rem]', 'bg-linear-to-r']
        const options = { css: vanillaCss, base, encoding: 'exact' as const, format: 'js' as const, banner: '// banner' }
        const generated = await generate({ ...options, prune: { usedClasses } })
        const reprunedFromFull = (await generate(options)).prune(usedClasses)
        const reprunedFromPruned = generated.prune(usedClasses)

        for (const repruned of [reprunedFromFull, reprunedFromPruned]) {
            expect(repruned.code).toBe(generated.code)
            expect(repruned.config).toEqual(generated.config)
            expect(repruned.plan.report.pruning).toEqual(generated.plan.report.pruning)
        }
        expect(generated.plan.report.pruning?.classifiedClassCount).toBe(usedClasses.length)
    })

    test('importSource substitutes the module the emitted code imports from', () => {
        const emitted = emitModule(plan, { importSource: '@tailwind-merge/vite/tailwind-merge' })

        expect(emitted).toContain("from '@tailwind-merge/vite/tailwind-merge'")
        expect(emitted).not.toContain("from 'tailwind-merge'")
    })
})
