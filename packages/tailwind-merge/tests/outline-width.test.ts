import { expect, test } from 'vitest'
import { twMerge } from '../src'

test.each([
    'outline-(number:--w)',
    'outline-[number:var(--w)]',
    'outline-(percentage:--w)',
    'outline-[percentage:var(--w)]',
    'outline-(length:--w)',
    'outline-[length:var(--w)]',
    'outline-[3px]',
])('merges %s as outline width', (width) => {
    expect(twMerge(`${width} outline-[#f00]`)).toBe(`${width} outline-[#f00]`)
    expect(twMerge(`outline-[#f00] ${width}`)).toBe(`outline-[#f00] ${width}`)
    expect(twMerge(`outline-2 ${width}`)).toBe(width)
    expect(twMerge(`${width} outline-2`)).toBe('outline-2')
})

test.each(['outline-(size:--c)', 'outline-[position:var(--c)]', 'outline-(--c)'])(
    'keeps %s separate from outline width',
    (color) => {
        expect(twMerge(`${color} outline-2`)).toBe(`${color} outline-2`)
        expect(twMerge(`outline-2 ${color}`)).toBe(`outline-2 ${color}`)
    },
)
