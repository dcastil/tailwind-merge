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

test('only splits classes at HTML whitespace', () => {
    expect(twMerge('\tp-1\np-2\fp-3\rp-4 p-5')).toBe('p-5')
    expect(twMerge(' \t\n\f\r ')).toBe('')

    expect(twMerge("before:content-['序\u3000章']")).toBe("before:content-['序\u3000章']")
    expect(twMerge("before:content-['a\u00a0b']")).toBe("before:content-['a\u00a0b']")
    expect(twMerge("before:content-['a\u3000p-2\u3000b'] p-4")).toBe(
        "before:content-['a\u3000p-2\u3000b'] p-4",
    )
    expect(twMerge("before:content-['a\u00a0b'] before:content-['c\u3000d']")).toBe(
        "before:content-['c\u3000d']",
    )
    expect(twMerge('\u00a0foo bar\u3000')).toBe('\u00a0foo bar\u3000')
})
