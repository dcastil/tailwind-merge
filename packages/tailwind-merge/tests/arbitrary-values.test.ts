import { expect, test } from 'vitest'

import { twMerge } from '../src'

test('handles simple conflicts with arbitrary values correctly', () => {
    expect(twMerge('m-[2px] m-[10px]')).toBe('m-[10px]')
    expect(
        twMerge(
            'm-[2px] m-[11svmin] m-[12in] m-[13lvi] m-[14vb] m-[15vmax] m-[16mm] m-[17%] m-[18em] m-[19px] m-[10dvh]',
        ),
    ).toBe('m-[10dvh]')
    expect(
        twMerge('h-[10px] h-[11cqw] h-[12cqh] h-[13cqi] h-[14cqb] h-[15cqmin] h-[16cqmax]'),
    ).toBe('h-[16cqmax]')
    expect(twMerge('z-20 z-[99]')).toBe('z-[99]')
    expect(twMerge('my-[2px] m-[10rem]')).toBe('m-[10rem]')
    expect(twMerge('cursor-pointer cursor-[grab]')).toBe('cursor-[grab]')
    expect(twMerge('m-[2px] m-[calc(100%-var(--arbitrary))]')).toBe(
        'm-[calc(100%-var(--arbitrary))]',
    )
    expect(twMerge('m-[2px] m-[length:var(--mystery-var)]')).toBe('m-[length:var(--mystery-var)]')
    expect(twMerge('opacity-10 opacity-[0.025]')).toBe('opacity-[0.025]')
    expect(twMerge('scale-75 scale-[1.7]')).toBe('scale-[1.7]')
    expect(twMerge('brightness-90 brightness-[1.75]')).toBe('brightness-[1.75]')

    // Handling of value `0`
    expect(twMerge('min-h-[0.5px] min-h-[0]')).toBe('min-h-[0]')
    expect(twMerge('text-[0.5px] text-[color:0]')).toBe('text-[0.5px] text-[color:0]')
    expect(twMerge('text-[0.5px] text-(--my-0)')).toBe('text-[0.5px] text-(--my-0)')
})

test('handles quarter-millimeter lengths correctly', () => {
    expect(twMerge('text-[1Q] text-red-500')).toBe('text-[1Q] text-red-500')
    expect(twMerge('text-red-500 text-[1Q]')).toBe('text-red-500 text-[1Q]')
    expect(twMerge('text-[1Q] text-lg')).toBe('text-lg')
    expect(twMerge('text-lg text-[1Q]')).toBe('text-[1Q]')
    expect(twMerge('border-[1Q] border-red-500')).toBe('border-[1Q] border-red-500')
    expect(twMerge('outline-[1Q] outline-red-500')).toBe('outline-[1Q] outline-red-500')
})

test('merges font-relative lengths independently of colors', () => {
    expect(twMerge('text-red-500 text-[1ic]')).toBe('text-red-500 text-[1ic]')
    expect(twMerge('text-[1ric] text-red-500')).toBe('text-[1ric] text-red-500')
    expect(twMerge('text-lg text-[1rcap]')).toBe('text-[1rcap]')
    expect(twMerge('border-red-500 border-[.5rch]')).toBe('border-red-500 border-[.5rch]')
    expect(twMerge('text-red-500 text-[var(--1ic)]')).toBe('text-[var(--1ic)]')
})

test('handles lengths using the --spacing() function correctly', () => {
    expect(twMerge('border-[--spacing(4)] border-transparent')).toBe(
        'border-[--spacing(4)] border-transparent',
    )
    expect(twMerge('border-[--spacing(4)] border-2')).toBe('border-2')
    expect(twMerge('border-y-[--spacing(4)] border-y-transparent')).toBe(
        'border-y-[--spacing(4)] border-y-transparent',
    )
    expect(twMerge('text-[--spacing(4)] text-red-500')).toBe('text-[--spacing(4)] text-red-500')
    expect(twMerge('text-[--spacing(4)] text-lg')).toBe('text-lg')
    expect(twMerge('outline-[--spacing(1)] outline-red-500')).toBe(
        'outline-[--spacing(1)] outline-red-500',
    )
})

test('handles arbitrary length conflicts with labels and modifiers correctly', () => {
    expect(twMerge('hover:m-[2px] hover:m-[length:var(--c)]')).toBe('hover:m-[length:var(--c)]')
    expect(twMerge('hover:focus:m-[2px] focus:hover:m-[length:var(--c)]')).toBe(
        'focus:hover:m-[length:var(--c)]',
    )
    expect(twMerge('border-b border-[color:rgb(var(--color-gray-500-rgb)/50%))]')).toBe(
        'border-b border-[color:rgb(var(--color-gray-500-rgb)/50%))]',
    )
    expect(twMerge('border-[color:rgb(var(--color-gray-500-rgb)/50%))] border-b')).toBe(
        'border-[color:rgb(var(--color-gray-500-rgb)/50%))] border-b',
    )
    expect(
        twMerge('border-b border-[color:rgb(var(--color-gray-500-rgb)/50%))] border-some-coloooor'),
    ).toBe('border-b border-some-coloooor')
})

test.each([
    "content-[']:_hello']",
    'content-["]:_hello"]',
    String.raw`content-['it\'s]:_hello']`,
    String.raw`content-["say\"]:_hello"]`,
    String.raw`content-['\\']`,
])('handles quoted delimiters in arbitrary values: %s', (className) => {
    expect(twMerge(className, "content-['world']")).toBe("content-['world']")
    expect(twMerge("content-['world']", className)).toBe(className)
})

test('handles complex arbitrary value conflicts correctly', () => {
    expect(twMerge('grid-rows-[1fr,auto] grid-rows-2')).toBe('grid-rows-2')
    expect(twMerge('grid-rows-[repeat(20,minmax(0,1fr))] grid-rows-3')).toBe('grid-rows-3')
    expect(twMerge('line-clamp-[calc(var(--characters)/100)] line-clamp-3')).toBe('line-clamp-3')
    expect(twMerge('line-clamp-2 line-clamp-[var(--lines)]')).toBe('line-clamp-[var(--lines)]')
})

test('handles ambiguous arbitrary values correctly', () => {
    expect(twMerge('mt-2 mt-[calc(theme(fontSize.4xl)/1.125)]')).toBe(
        'mt-[calc(theme(fontSize.4xl)/1.125)]',
    )
    expect(twMerge('p-2 p-[calc(theme(fontSize.4xl)/1.125)_10px]')).toBe(
        'p-[calc(theme(fontSize.4xl)/1.125)_10px]',
    )
    expect(twMerge('mt-2 mt-[length:theme(someScale.someValue)]')).toBe(
        'mt-[length:theme(someScale.someValue)]',
    )
    expect(twMerge('mt-2 mt-[theme(someScale.someValue)]')).toBe('mt-[theme(someScale.someValue)]')
    expect(twMerge('text-2xl text-[length:theme(someScale.someValue)]')).toBe(
        'text-[length:theme(someScale.someValue)]',
    )
    expect(twMerge('text-2xl text-[calc(theme(fontSize.4xl)/1.125)]')).toBe(
        'text-[calc(theme(fontSize.4xl)/1.125)]',
    )
    expect(
        twMerge('bg-cover bg-[percentage:30%] bg-[size:200px_100px] bg-[length:200px_100px]'),
    ).toBe('bg-[percentage:30%] bg-[length:200px_100px]')
    expect(
        twMerge(
            'bg-none bg-[url(.)] bg-[image:.] bg-[url:.] bg-[linear-gradient(.)] bg-linear-to-r',
        ),
    ).toBe('bg-linear-to-r')
    expect(
        twMerge('border-[color-mix(in_oklab,var(--background),var(--calendar-color)_30%)] border'),
    ).toBe('border-[color-mix(in_oklab,var(--background),var(--calendar-color)_30%)] border')
    expect(twMerge('font-[400] font-[600]')).toBe('font-[600]')
    expect(twMerge('font-[var(--a)] font-[var(--b)]')).toBe('font-[var(--b)]')
    expect(twMerge('font-[weight:var(--a)] font-[var(--b)]')).toBe('font-[var(--b)]')
    expect(twMerge('font-[400] font-[weight:var(--b)]')).toBe('font-[weight:var(--b)]')
    expect(twMerge('font-[weight:var(--a)] font-[weight:var(--b)]')).toBe('font-[weight:var(--b)]')
    expect(twMerge('font-[family-name:var(--a)] font-[var(--b)]')).toBe(
        'font-[family-name:var(--a)] font-[var(--b)]',
    )
})

test('keeps literal font families separate from font weights', () => {
    expect(twMerge("font-bold font-['Open_Sans']")).toBe("font-bold font-['Open_Sans']")
    expect(twMerge('font-[Inter] font-[600]')).toBe('font-[Inter] font-[600]')
    expect(twMerge('font-serif font-[600_]')).toBe('font-serif font-[600_]')
    expect(twMerge('font-[600_] font-serif')).toBe('font-[600_] font-serif')
    expect(twMerge('font-serif font-[Open_Sans]')).toBe('font-[Open_Sans]')
    expect(twMerge('font-["Open_Sans"] font-sans')).toBe('font-sans')
    expect(twMerge('font-[Inter] font-[var(--weight)]')).toBe('font-[Inter] font-[var(--weight)]')
})

test.each([
    'normal',
    'bold',
    'bolder',
    'lighter',
    'theme(fontFamily.mono)',
    '--theme(--font-mono)',
    'env(app-font,serif)',
])('treats font-[%s] as a font family', (value) => {
    const family = `font-[${value}]`
    expect(twMerge('font-bold', family)).toBe(`font-bold ${family}`)
    expect(twMerge(family, 'font-bold')).toBe(`${family} font-bold`)
    expect(twMerge('font-serif', family)).toBe(family)
})

test('handles arbitrary custom properties correctly', () => {
    expect(twMerge('bg-red bg-(--other-red) bg-bottom bg-(position:-my-pos)')).toBe(
        'bg-(--other-red) bg-(position:-my-pos)',
    )
    expect(
        twMerge(
            'shadow-xs shadow-(shadow:--something) shadow-red shadow-(--some-other-shadow) shadow-(color:--some-color)',
        ),
    ).toBe('shadow-(--some-other-shadow) shadow-(color:--some-color)')
    expect(twMerge('font-(--a) font-(--b)')).toBe('font-(--b)')
    expect(twMerge('font-(weight:--a) font-(--b)')).toBe('font-(--b)')
    expect(twMerge('font-(family-name:--a) font-(--b)')).toBe('font-(family-name:--a) font-(--b)')
})
