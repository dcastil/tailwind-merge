import { expect, test } from 'vitest'

import { twMerge } from '../src'

test('handles wonky inputs', () => {
    expect(twMerge(' block')).toBe('block')
    expect(twMerge('block ')).toBe('block')
    expect(twMerge(' block ')).toBe('block')
    expect(twMerge('  block  px-2     py-4  ')).toBe('block px-2 py-4')
    expect(twMerge('  block  px-2', ' ', '     py-4  ')).toBe('block px-2 py-4')
    expect(twMerge('block\npx-2')).toBe('block px-2')
    expect(twMerge('\nblock\npx-2\n')).toBe('block px-2')
    expect(twMerge('  block\n        \n        px-2   \n          py-4  ')).toBe('block px-2 py-4')
    expect(twMerge('\r  block\n\r        \n        px-2   \n          py-4  ')).toBe(
        'block px-2 py-4',
    )
})

test('does not split classes on non-ASCII whitespace', () => {
    // U+3000 and U+00A0 are not HTML class separators, so they stay inside the class
    expect(twMerge("before:content-['\u5e8f\u3000\u7ae0']")).toBe("before:content-['\u5e8f\u3000\u7ae0']")
    expect(twMerge("before:content-['a\u00a0b'] block")).toBe("before:content-['a\u00a0b'] block")
    expect(twMerge('block\fpx-2\tpy-4')).toBe('block px-2 py-4')
})
