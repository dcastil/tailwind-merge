import { expect, test } from 'vitest'

import { twMerge } from '../src'

test('merges classes from same group correctly', () => {
    expect(twMerge('overflow-x-auto overflow-x-hidden')).toBe('overflow-x-hidden')
    expect(twMerge('basis-full basis-auto')).toBe('basis-auto')
    expect(twMerge('w-full w-fit')).toBe('w-fit')
    expect(twMerge('overflow-x-auto overflow-x-hidden overflow-x-scroll')).toBe('overflow-x-scroll')
    expect(twMerge('overflow-x-auto hover:overflow-x-hidden overflow-x-scroll')).toBe(
        'hover:overflow-x-hidden overflow-x-scroll',
    )
    expect(
        twMerge('overflow-x-auto hover:overflow-x-hidden hover:overflow-x-auto overflow-x-scroll'),
    ).toBe('hover:overflow-x-auto overflow-x-scroll')
    expect(twMerge('col-span-1 col-span-full')).toBe('col-span-full')
    expect(twMerge('columns-12 columns-auto')).toBe('columns-auto')
    expect(twMerge('columns-auto columns-2xl')).toBe('columns-2xl')
    expect(twMerge('gap-2 gap-px basis-px basis-3')).toBe('gap-px basis-3')
})

test('merges none values in sizing groups correctly', () => {
    expect(twMerge('max-w-lg max-w-none')).toBe('max-w-none')
    expect(twMerge('max-w-none max-w-lg')).toBe('max-w-lg')
    expect(twMerge('max-h-96 max-h-none')).toBe('max-h-none')
    expect(twMerge('max-h-none max-h-96')).toBe('max-h-96')
    expect(twMerge('max-h-[300px] max-h-none')).toBe('max-h-none')
    expect(twMerge('max-h-none max-h-screen')).toBe('max-h-screen')
})

test('merges classes from Font Variant Numeric section correctly', () => {
    expect(twMerge('lining-nums tabular-nums diagonal-fractions')).toBe(
        'lining-nums tabular-nums diagonal-fractions',
    )
    expect(twMerge('normal-nums tabular-nums diagonal-fractions')).toBe(
        'tabular-nums diagonal-fractions',
    )
    expect(twMerge('tabular-nums diagonal-fractions normal-nums')).toBe('normal-nums')
    expect(twMerge('tabular-nums proportional-nums')).toBe('proportional-nums')
})

test('merges transform-box classes correctly', () => {
    expect(twMerge('transform-content transform-border')).toBe('transform-border')
    expect(twMerge('transform-fill transform-stroke transform-view')).toBe('transform-view')
    expect(twMerge('transform-border hover:transform-view')).toBe(
        'transform-border hover:transform-view',
    )
    expect(twMerge('transform-border transform-3d transform-gpu')).toBe(
        'transform-border transform-3d transform-gpu',
    )
    expect(twMerge('transform-view transform-none')).toBe('transform-view transform-none')
})

test('merges translate-3d correctly', () => {
    expect(twMerge('translate-x-4 translate-z-2 translate-3d')).toBe(
        'translate-x-4 translate-z-2 translate-3d',
    )
    expect(twMerge('translate-3d translate-4')).toBe('translate-3d translate-4')
    expect(twMerge('translate-3d translate-none')).toBe('translate-none')
    expect(twMerge('translate-none translate-3d')).toBe('translate-3d')
    expect(twMerge('translate-3d hover:translate-none')).toBe('translate-3d hover:translate-none')
})
