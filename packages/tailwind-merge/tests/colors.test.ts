import { expect, test } from 'vitest'

import { twMerge } from '../src'

test('handles color conflicts properly', () => {
    expect(twMerge('bg-grey-5 bg-hotpink')).toBe('bg-hotpink')
    expect(twMerge('hover:bg-grey-5 hover:bg-hotpink')).toBe('hover:bg-hotpink')
    expect(twMerge('stroke-[hsl(350_80%_0%)] stroke-[10px]')).toBe(
        'stroke-[hsl(350_80%_0%)] stroke-[10px]',
    )
})

test('keeps widths and font sizes when a variable has a color fallback with percentages', () => {
    const ringColor = 'focus-visible:ring-[var(--ring,oklch(90%_0.2_110))]'
    expect(twMerge('focus-visible:ring-blue-500/50 focus-visible:ring-[3px]', ringColor)).toBe(
        `focus-visible:ring-[3px] ${ringColor}`,
    )
    const textColor = 'text-[var(--brand,hsl(0_70%_50%))]'
    expect(twMerge(textColor, 'text-sm')).toBe(`${textColor} text-sm`)
    expect(twMerge(textColor, 'text-red-500')).toBe('text-red-500')
})

test('handles color() functions with percentages correctly', () => {
    expect(twMerge('text-sm text-[color(display-p3_1_0_0/50%)]')).toBe(
        'text-sm text-[color(display-p3_1_0_0/50%)]',
    )
    expect(twMerge('text-[color(display-p3_1_0_0/50%)] text-sm')).toBe(
        'text-[color(display-p3_1_0_0/50%)] text-sm',
    )
    expect(twMerge('text-red-500 text-[color(display-p3_1_0_0/50%)]')).toBe(
        'text-[color(display-p3_1_0_0/50%)]',
    )
    expect(twMerge('text-[color(display-p3_1_0_0/50%)] text-red-500')).toBe('text-red-500')
    expect(twMerge('border-2 border-[color(display-p3_1_0_0/50%)]')).toBe(
        'border-2 border-[color(display-p3_1_0_0/50%)]',
    )
    expect(twMerge('border-[color(display-p3_1_0_0/50%)] border-2')).toBe(
        'border-[color(display-p3_1_0_0/50%)] border-2',
    )
    expect(twMerge('stroke-2 stroke-[color(display-p3_1_0_0/50%)]')).toBe(
        'stroke-2 stroke-[color(display-p3_1_0_0/50%)]',
    )
    expect(twMerge('stroke-[color(display-p3_1_0_0/50%)] stroke-2')).toBe(
        'stroke-[color(display-p3_1_0_0/50%)] stroke-2',
    )
})

test.each(['contrast-color(hsl(0_0%_0%))', 'device-cmyk(0%_0%_0%_100%)'])(
    'handles %s color functions with percentages correctly',
    (color) => {
        expect(twMerge('text-[12px]', `text-[${color}]`)).toBe(`text-[12px] text-[${color}]`)
        expect(twMerge(`text-[${color}]`, 'text-[12px]')).toBe(`text-[${color}] text-[12px]`)
        expect(twMerge('text-red-500', `text-[${color}]`)).toBe(`text-[${color}]`)
        expect(twMerge(`text-[${color}]`, 'text-red-500')).toBe('text-red-500')
        expect(twMerge('border-2', `border-[${color}]`)).toBe(`border-2 border-[${color}]`)
        expect(twMerge(`border-[${color}]`, 'border-2')).toBe(`border-[${color}] border-2`)
        expect(twMerge('stroke-2', `stroke-[${color}]`)).toBe(`stroke-2 stroke-[${color}]`)
        expect(twMerge(`stroke-[${color}]`, 'stroke-2')).toBe(`stroke-[${color}] stroke-2`)
    },
)

test('handles light-dark() functions with percentages correctly', () => {
    expect(twMerge('text-sm text-[light-dark(white,rgb(0_0_0/50%))]')).toBe(
        'text-sm text-[light-dark(white,rgb(0_0_0/50%))]',
    )
    expect(twMerge('text-[light-dark(white,rgb(0_0_0/50%))] text-sm')).toBe(
        'text-[light-dark(white,rgb(0_0_0/50%))] text-sm',
    )
    expect(twMerge('text-red-500 text-[light-dark(white,rgb(0_0_0/50%))]')).toBe(
        'text-[light-dark(white,rgb(0_0_0/50%))]',
    )
    expect(twMerge('text-[light-dark(white,rgb(0_0_0/50%))] text-red-500')).toBe('text-red-500')
    expect(twMerge('border-2 border-[light-dark(white,rgb(0_0_0/50%))]')).toBe(
        'border-2 border-[light-dark(white,rgb(0_0_0/50%))]',
    )
    expect(twMerge('border-[light-dark(white,rgb(0_0_0/50%))] border-2')).toBe(
        'border-[light-dark(white,rgb(0_0_0/50%))] border-2',
    )
    expect(twMerge('stroke-2 stroke-[light-dark(white,rgb(0_0_0/50%))]')).toBe(
        'stroke-2 stroke-[light-dark(white,rgb(0_0_0/50%))]',
    )
    expect(twMerge('stroke-[light-dark(white,rgb(0_0_0/50%))] stroke-2')).toBe(
        'stroke-[light-dark(white,rgb(0_0_0/50%))] stroke-2',
    )
})

test('handles --alpha() and uppercase color functions with percentages correctly', () => {
    expect(twMerge('text-lg text-[--alpha(red/50%)]')).toBe('text-lg text-[--alpha(red/50%)]')
    expect(twMerge('text-[--alpha(red/50%)] text-lg')).toBe('text-[--alpha(red/50%)] text-lg')
    expect(twMerge('text-red-500 text-[--alpha(red/50%)]')).toBe('text-[--alpha(red/50%)]')
    expect(twMerge('text-lg text-[RGB(0_0_0/50%)]')).toBe('text-lg text-[RGB(0_0_0/50%)]')
    expect(twMerge('border-2 border-[HSL(0_0%_0%)]')).toBe('border-2 border-[HSL(0_0%_0%)]')
    expect(twMerge('text-red-500 text-[RGB(0_0_0/50%)]')).toBe('text-[RGB(0_0_0/50%)]')
})
