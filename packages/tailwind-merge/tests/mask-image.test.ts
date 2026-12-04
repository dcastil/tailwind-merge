import { expect, test } from 'vitest'

import { twMerge } from '../src'

test('mask axis positions override earlier positions on both edges', () => {
    expect(twMerge('mask-t-from-50% mask-y-from-20%')).toBe('mask-y-from-20%')
    expect(twMerge('mask-l-from-10% mask-r-from-30% mask-x-from-20%')).toBe('mask-x-from-20%')
    expect(twMerge('mask-l-to-70% mask-r-to-90% mask-x-to-80%')).toBe('mask-x-to-80%')
    expect(twMerge('mask-t-from-10% mask-b-from-30% mask-y-from-20%')).toBe('mask-y-from-20%')
    expect(twMerge('mask-t-to-70% mask-b-to-90% mask-y-to-80%')).toBe('mask-y-to-80%')
})

test('mask axis colors override earlier colors on both edges', () => {
    expect(twMerge('mask-r-to-red-500 mask-x-to-blue-500')).toBe('mask-x-to-blue-500')
    expect(twMerge('mask-l-from-red-500 mask-r-from-green-500 mask-x-from-blue-500')).toBe(
        'mask-x-from-blue-500',
    )
    expect(twMerge('mask-l-to-red-500 mask-r-to-green-500 mask-x-to-blue-500')).toBe(
        'mask-x-to-blue-500',
    )
    expect(twMerge('mask-t-from-red-500 mask-b-from-green-500 mask-y-from-blue-500')).toBe(
        'mask-y-from-blue-500',
    )
    expect(twMerge('mask-t-to-red-500 mask-b-to-green-500 mask-y-to-blue-500')).toBe(
        'mask-y-to-blue-500',
    )
})

test('mask edge positions refine earlier axis positions', () => {
    expect(twMerge('mask-x-from-20% mask-l-from-10% mask-r-from-30%')).toBe(
        'mask-x-from-20% mask-l-from-10% mask-r-from-30%',
    )
    expect(twMerge('mask-x-to-80% mask-l-to-70% mask-r-to-90%')).toBe(
        'mask-x-to-80% mask-l-to-70% mask-r-to-90%',
    )
    expect(twMerge('mask-y-from-20% mask-t-from-10% mask-b-from-30%')).toBe(
        'mask-y-from-20% mask-t-from-10% mask-b-from-30%',
    )
    expect(twMerge('mask-y-to-80% mask-t-to-70% mask-b-to-90%')).toBe(
        'mask-y-to-80% mask-t-to-70% mask-b-to-90%',
    )
})

test('mask edge colors refine earlier axis colors', () => {
    expect(twMerge('mask-x-from-blue-500 mask-l-from-red-500 mask-r-from-green-500')).toBe(
        'mask-x-from-blue-500 mask-l-from-red-500 mask-r-from-green-500',
    )
    expect(twMerge('mask-x-to-blue-500 mask-l-to-red-500 mask-r-to-green-500')).toBe(
        'mask-x-to-blue-500 mask-l-to-red-500 mask-r-to-green-500',
    )
    expect(twMerge('mask-y-from-blue-500 mask-t-from-red-500 mask-b-from-green-500')).toBe(
        'mask-y-from-blue-500 mask-t-from-red-500 mask-b-from-green-500',
    )
    expect(twMerge('mask-y-to-blue-500 mask-t-to-red-500 mask-b-to-green-500')).toBe(
        'mask-y-to-blue-500 mask-t-to-red-500 mask-b-to-green-500',
    )
})

test('mask axis conflicts keep independent edges, stops, and value types', () => {
    expect(twMerge('mask-t-to-red-500 mask-b-to-green-500 mask-x-to-blue-500')).toBe(
        'mask-t-to-red-500 mask-b-to-green-500 mask-x-to-blue-500',
    )
    expect(twMerge('mask-l-from-10% mask-r-from-30% mask-y-from-20%')).toBe(
        'mask-l-from-10% mask-r-from-30% mask-y-from-20%',
    )
    expect(twMerge('mask-x-to-red-500 mask-y-to-blue-500')).toBe(
        'mask-x-to-red-500 mask-y-to-blue-500',
    )
    expect(twMerge('mask-l-from-10% mask-x-to-80%')).toBe('mask-l-from-10% mask-x-to-80%')
    expect(twMerge('mask-b-to-red-500 mask-y-from-blue-500')).toBe(
        'mask-b-to-red-500 mask-y-from-blue-500',
    )
    expect(twMerge('mask-r-to-50% mask-x-to-blue-500')).toBe('mask-r-to-50% mask-x-to-blue-500')
    expect(twMerge('mask-t-from-red-500 mask-y-from-20%')).toBe(
        'mask-t-from-red-500 mask-y-from-20%',
    )
})

test('mask axis conflicts support arbitrary values and variables', () => {
    expect(twMerge('mask-r-from-[length:12px] mask-x-from-[length:24px]')).toBe(
        'mask-x-from-[length:24px]',
    )
    expect(twMerge('mask-b-to-(color:--edge) mask-y-to-(color:--axis)')).toBe(
        'mask-y-to-(color:--axis)',
    )
})

test('mask arbitrary positions remain independent from colors', () => {
    for (const position of [
        '[20px]',
        '[20%]',
        '[length:20px]',
        '[number:20]',
        '[0]',
        '[.25turn]',
        '[angle:45deg]',
        '[var(--position)]',
        '[calc(100%-1rem)]',
        '(--position)',
        '(length:--position)',
        '(number:--position)',
        '(angle:--position)',
    ]) {
        expect(twMerge(`mask-r-from-red-500 mask-x-from-${position}`)).toBe(
            `mask-r-from-red-500 mask-x-from-${position}`,
        )
        expect(twMerge(`mask-b-to-${position} mask-y-to-blue-500`)).toBe(
            `mask-b-to-${position} mask-y-to-blue-500`,
        )
        expect(twMerge(`mask-l-from-10% mask-x-from-${position}`)).toBe(`mask-x-from-${position}`)
        expect(twMerge(`mask-t-to-${position} mask-y-to-80%`)).toBe('mask-y-to-80%')
        expect(twMerge(`mask-x-from-10% mask-r-from-${position}`)).toBe(
            `mask-x-from-10% mask-r-from-${position}`,
        )
    }
})

test('mask color functions with percentages remain independent from positions', () => {
    expect(twMerge('mask-r-from-50% mask-x-from-[hsl(0_0%_0%)]')).toBe(
        'mask-r-from-50% mask-x-from-[hsl(0_0%_0%)]',
    )
    expect(twMerge('mask-b-to-red-500 mask-y-to-[color(srgb_100%_0%_0%)]')).toBe(
        'mask-y-to-[color(srgb_100%_0%_0%)]',
    )
    expect(twMerge('mask-r-from-50% mask-x-from-[--alpha(red/50%)]')).toBe(
        'mask-r-from-50% mask-x-from-[--alpha(red/50%)]',
    )
})

test('linear, radial, and conic mask stops keep arbitrary positions separate from colors', () => {
    for (const shape of ['linear', 'radial', 'conic']) {
        expect(twMerge(`mask-${shape}-from-red-500 mask-${shape}-from-(--position)`)).toBe(
            `mask-${shape}-from-red-500 mask-${shape}-from-(--position)`,
        )
        expect(twMerge(`mask-${shape}-to-50% mask-${shape}-to-[20%]`)).toBe(
            `mask-${shape}-to-[20%]`,
        )
    }
})

test('mask axis conflicts respect modifiers and important classes', () => {
    expect(twMerge('hover:mask-r-to-red-500 hover:mask-x-to-blue-500')).toBe(
        'hover:mask-x-to-blue-500',
    )
    expect(twMerge('hover:mask-r-to-red-500 focus:mask-x-to-blue-500')).toBe(
        'hover:mask-r-to-red-500 focus:mask-x-to-blue-500',
    )
    expect(twMerge('mask-t-from-50%! mask-y-from-20%!')).toBe('mask-y-from-20%!')
    expect(twMerge('mask-t-from-50%! mask-y-from-20%')).toBe('mask-t-from-50%! mask-y-from-20%')
})

test('mask radial shapes use the class names Tailwind generates', () => {
    expect(twMerge('mask-circle mask-ellipse')).toBe('mask-ellipse')
    expect(twMerge('mask-ellipse mask-circle')).toBe('mask-circle')
    expect(twMerge('mask-radial-from-50% mask-ellipse md:mask-circle mask-circle')).toBe(
        'mask-radial-from-50% md:mask-circle mask-circle',
    )
    expect(twMerge('mask-circle mask-radial-closest-side mask-radial-at-top')).toBe(
        'mask-circle mask-radial-closest-side mask-radial-at-top',
    )
    expect(twMerge('mask-circle mask-none mask-add')).toBe('mask-circle mask-none mask-add')
})

test.each([
    ['mask-radial-at-bottom-left mask-radial-at-[35%_35%]', 'mask-radial-at-[35%_35%]'],
    ['mask-radial-at-[35%_35%] mask-radial-at-center', 'mask-radial-at-center'],
    ['mask-radial-at-center mask-radial-at-(--mask-position)', 'mask-radial-at-(--mask-position)'],
    ['mask-center mask-radial-at-[35%_35%]', 'mask-center mask-radial-at-[35%_35%]'],
])('merges radial mask center utilities: %s', (classes, expected) => {
    expect(twMerge(classes)).toBe(expected)
})

test.each([
    [
        'mask-linear-50 mask-linear-[70deg,transparent_10%,black,transparent_80%]',
        'mask-linear-[70deg,transparent_10%,black,transparent_80%]',
    ],
    ['mask-linear-[70deg] mask-linear-50', 'mask-linear-50'],
    ['mask-linear-(--my-mask) mask-linear-50', 'mask-linear-50'],
    ['-mask-linear-45 mask-linear-(--my-mask)', 'mask-linear-(--my-mask)'],
    [
        'mask-conic-50 mask-conic-[from_45deg,black,transparent]',
        'mask-conic-[from_45deg,black,transparent]',
    ],
    ['mask-conic-(--my-mask) mask-conic-50', 'mask-conic-50'],
    [
        'mask-linear-[70deg,transparent_10%,black,transparent_80%] mask-conic-50',
        'mask-linear-[70deg,transparent_10%,black,transparent_80%] mask-conic-50',
    ],
    [
        'mask-linear-from-20% mask-linear-(--my-mask) mask-linear-to-80%',
        'mask-linear-from-20% mask-linear-(--my-mask) mask-linear-to-80%',
    ],
])('merges values within a mask gradient family: %s', (classes, expected) => {
    expect(twMerge(classes)).toBe(expected)
})

test('mask gradients override an earlier mask image', () => {
    // Tailwind emits the `mask-image` utilities after the gradient utilities, which set `mask-image` too, so an earlier `mask-none` would win in the browser if it was kept.
    expect(twMerge('mask-none mask-b-from-50%')).toBe('mask-b-from-50%')
    expect(twMerge('mask-none mask-x-to-red-500')).toBe('mask-x-to-red-500')
    expect(twMerge('mask-none mask-linear-from-20%')).toBe('mask-linear-from-20%')
    expect(twMerge('mask-none -mask-linear-45')).toBe('-mask-linear-45')
    expect(twMerge('mask-[url(/mask.png)] mask-radial-to-80%')).toBe('mask-radial-to-80%')
    expect(twMerge('mask-(--my-mask) mask-radial-[circle,black,transparent]')).toBe(
        'mask-radial-[circle,black,transparent]',
    )
    expect(twMerge('mask-none mask-conic-from-50%')).toBe('mask-conic-from-50%')
    expect(twMerge('mask-none mask-conic-45')).toBe('mask-conic-45')
    expect(twMerge('hover:mask-none hover:mask-t-from-50%')).toBe('hover:mask-t-from-50%')

    // A later mask image still wins in the browser, and other variants and the radial shape, size and position utilities don't set `mask-image`.
    expect(twMerge('mask-b-from-50% mask-none')).toBe('mask-b-from-50% mask-none')
    expect(twMerge('mask-none hover:mask-t-from-50%')).toBe('mask-none hover:mask-t-from-50%')
    expect(twMerge('mask-none mask-circle mask-radial-closest-side mask-radial-at-top')).toBe(
        'mask-none mask-circle mask-radial-closest-side mask-radial-at-top',
    )
})
