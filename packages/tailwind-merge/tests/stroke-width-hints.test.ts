import { expect, test } from 'vitest'

import { twMerge } from '../src'

test.each([
    'stroke-[percentage:var(--width)]',
    'stroke-(percentage:--width)',
    'stroke-(number:--width)',
])('merges %s as stroke width, independently of stroke color', (hint) => {
    expect(twMerge('stroke-2', hint)).toBe(hint)
    expect(twMerge(hint, 'stroke-2')).toBe('stroke-2')
    expect(twMerge('stroke-none', hint)).toBe('stroke-none ' + hint)
    expect(twMerge(hint, 'stroke-none')).toBe(hint + ' stroke-none')
})

test('keeps untyped stroke variables and explicit colors in the color group', () => {
    expect(twMerge('stroke-2 stroke-(--paint)')).toBe('stroke-2 stroke-(--paint)')
    expect(twMerge('stroke-(color:--paint) stroke-none')).toBe('stroke-none')
})
