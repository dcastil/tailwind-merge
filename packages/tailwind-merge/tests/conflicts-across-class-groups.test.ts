import { expect, test } from 'vitest'

import { extendTailwindMerge, twMerge } from '../src'

test('handles conflicts across class groups correctly', () => {
    expect(twMerge('inset-1 inset-x-1')).toBe('inset-1 inset-x-1')
    expect(twMerge('inset-x-1 inset-1')).toBe('inset-1')
    expect(twMerge('inset-x-1 left-1 inset-1')).toBe('inset-1')
    expect(twMerge('inset-x-1 inset-1 left-1')).toBe('inset-1 left-1')
    expect(twMerge('inset-x-1 right-1 inset-1')).toBe('inset-1')
    expect(twMerge('inset-x-1 right-1 inset-x-1')).toBe('inset-x-1')
    expect(twMerge('inset-x-1 right-1 inset-y-1')).toBe('inset-x-1 right-1 inset-y-1')
    expect(twMerge('right-1 inset-x-1 inset-y-1')).toBe('inset-x-1 inset-y-1')
    expect(twMerge('inset-x-1 hover:left-1 inset-1')).toBe('hover:left-1 inset-1')
})

test('axis shorthands override logical sides', () => {
    // Since Tailwind CSS v4 the axis utilities compile to logical shorthand properties (px → padding-inline), which fully override their logical-side longhands (ps → padding-inline-start) in every writing mode.
    expect(twMerge('ps-2 px-4')).toBe('px-4')
    expect(twMerge('pe-2 px-4')).toBe('px-4')
    expect(twMerge('px-4 ps-2')).toBe('px-4 ps-2')
    expect(twMerge('pbs-2 py-4')).toBe('py-4')
    expect(twMerge('ms-2 mx-4')).toBe('mx-4')
    expect(twMerge('mbe-2 my-4')).toBe('my-4')
    expect(twMerge('start-2 inset-x-4')).toBe('inset-x-4')
    expect(twMerge('end-2 inset-x-4')).toBe('inset-x-4')
    expect(twMerge('inset-bs-2 inset-y-4')).toBe('inset-y-4')
    expect(twMerge('border-s-2 border-x-4')).toBe('border-x-4')
    expect(twMerge('border-be-2 border-y-4')).toBe('border-y-4')
    expect(twMerge('border-s-red-500 border-x-blue-500')).toBe('border-x-blue-500')
    expect(twMerge('border-bs-red-500 border-y-blue-500')).toBe('border-y-blue-500')
    expect(twMerge('scroll-ms-2 scroll-mx-4')).toBe('scroll-mx-4')
    expect(twMerge('scroll-mbs-2 scroll-my-4')).toBe('scroll-my-4')
    expect(twMerge('scroll-ps-2 scroll-px-4')).toBe('scroll-px-4')
    expect(twMerge('scroll-pbe-2 scroll-py-4')).toBe('scroll-py-4')
})

test('size overrides logical sizes', () => {
    expect(twMerge('inline-16 size-8')).toBe('size-8')
    expect(twMerge('block-16 size-8')).toBe('size-8')
    expect(twMerge('inline-16 block-16 size-8')).toBe('size-8')
    expect(twMerge('hover:inline-16 hover:size-8')).toBe('hover:size-8')

    expect(twMerge('size-8 inline-16')).toBe('size-8 inline-16')
    expect(twMerge('min-inline-16 size-8')).toBe('min-inline-16 size-8')
    expect(twMerge('hover:inline-16 size-8')).toBe('hover:inline-16 size-8')
    expect(twMerge('inline-16 w-8')).toBe('inline-16 w-8')
    expect(twMerge('block-16 h-8')).toBe('block-16 h-8')
})

test('place shorthands override align and justify longhands', () => {
    // place-content, place-items and place-self compile to the CSS shorthands that set both their align-* and justify-* longhands.
    expect(twMerge('content-start place-content-center')).toBe('place-content-center')
    expect(twMerge('justify-start place-content-center')).toBe('place-content-center')
    expect(twMerge('content-start justify-between place-content-center')).toBe(
        'place-content-center',
    )
    expect(twMerge('place-content-center content-start')).toBe('place-content-center content-start')
    expect(twMerge('items-start place-items-center')).toBe('place-items-center')
    expect(twMerge('items-baseline-last place-items-center')).toBe('place-items-center')
    expect(twMerge('justify-items-start place-items-center')).toBe('place-items-center')
    expect(twMerge('place-items-center items-start')).toBe('place-items-center items-start')
    expect(twMerge('self-start place-self-center')).toBe('place-self-center')
    expect(twMerge('justify-self-start place-self-center')).toBe('place-self-center')
    expect(twMerge('place-self-center justify-self-start')).toBe(
        'place-self-center justify-self-start',
    )
    expect(twMerge('items-start md:place-items-center')).toBe('items-start md:place-items-center')
    expect(twMerge('justify-items-start place-content-center')).toBe(
        'justify-items-start place-content-center',
    )
})

test('ring and shadow classes do not create conflict', () => {
    expect(twMerge('ring shadow')).toBe('ring shadow')
    expect(twMerge('ring-2 shadow-md')).toBe('ring-2 shadow-md')
    expect(twMerge('shadow ring')).toBe('shadow ring')
    expect(twMerge('shadow-md ring-2')).toBe('shadow-md ring-2')
})

test('touch classes do create conflicts correctly', () => {
    expect(twMerge('touch-pan-x touch-pan-right')).toBe('touch-pan-right')
    expect(twMerge('touch-none touch-pan-x')).toBe('touch-pan-x')
    expect(twMerge('touch-pan-x touch-none')).toBe('touch-none')
    expect(twMerge('touch-pan-x touch-pan-y touch-pinch-zoom')).toBe(
        'touch-pan-x touch-pan-y touch-pinch-zoom',
    )
    expect(twMerge('touch-manipulation touch-pan-x touch-pan-y touch-pinch-zoom')).toBe(
        'touch-pan-x touch-pan-y touch-pinch-zoom',
    )
    expect(twMerge('touch-pan-x touch-pan-y touch-pinch-zoom touch-auto')).toBe('touch-auto')
})

test('font-size classes override leading by default', () => {
    // Tailwind CSS v4 doesn't need this conflict, but it's kept for compatibility until the next major version
    expect(twMerge('text-xs leading-none text-sm')).toBe('text-sm')
    expect(twMerge('leading-6 text-lg')).toBe('text-lg')
    expect(twMerge('leading-none text-base')).toBe('text-base')
    expect(twMerge('leading-6 text-[1.5rem]')).toBe('text-[1.5rem]')
    expect(twMerge('leading-6 text-[length:12px]')).toBe('text-[length:12px]')
    expect(twMerge('leading-6 text-lg/7')).toBe('text-lg/7')

    // leading still overrides the line-height that font sizes set
    expect(twMerge('text-lg leading-6')).toBe('text-lg leading-6')
    expect(twMerge('text-lg/7 leading-6')).toBe('text-lg/7 leading-6')
})

test('font-size classes only override leading with a line-height modifier when opting into the Tailwind CSS v4 behavior', () => {
    const twMerge = extendTailwindMerge({
        override: {
            conflictingClassGroups: {
                'font-size': [],
            },
        },
    })

    // Arbitrary font sizes only set `font-size`, so they don't affect `leading-*`
    expect(twMerge('leading-6 text-[1.5rem]')).toBe('leading-6 text-[1.5rem]')
    expect(twMerge('leading-[1.75rem] text-[1.5rem]')).toBe('leading-[1.75rem] text-[1.5rem]')
    expect(twMerge('leading-6 text-[length:12px]')).toBe('leading-6 text-[length:12px]')
    expect(twMerge('leading-6 text-(length:--my-size)')).toBe('leading-6 text-(length:--my-size)')

    // Theme font sizes set `line-height: var(--tw-leading, …)`, so an earlier `leading-*` keeps applying
    expect(twMerge('leading-6 text-lg')).toBe('leading-6 text-lg')
    expect(twMerge('leading-none text-base')).toBe('leading-none text-base')
    expect(twMerge('text-sm leading-6 text-lg')).toBe('leading-6 text-lg')
    expect(twMerge('text-xs leading-none text-sm')).toBe('leading-none text-sm')

    // A line-height modifier sets `line-height` directly and overrides `leading-*`
    expect(twMerge('leading-6 text-lg/7')).toBe('text-lg/7')
    expect(twMerge('leading-6 text-[1.5rem]/6')).toBe('text-[1.5rem]/6')
    expect(twMerge('leading-6 text-[length:12px]/4')).toBe('text-[length:12px]/4')

    // Font sizes still override each other
    expect(twMerge('text-lg text-[1.5rem]')).toBe('text-[1.5rem]')
    expect(twMerge('text-[1.5rem] text-lg')).toBe('text-lg')
})

test('line-clamp classes do create conflicts correctly', () => {
    expect(twMerge('overflow-auto inline line-clamp-1')).toBe('line-clamp-1')
    expect(twMerge('line-clamp-1 overflow-auto inline')).toBe('line-clamp-1 overflow-auto inline')

    // `line-clamp-*` sets `overflow`, and Tailwind emits it before the overflow utilities, so an earlier per-axis class would win in the browser if it was kept.
    expect(twMerge('overflow-x-auto line-clamp-2')).toBe('line-clamp-2')
    expect(twMerge('overflow-y-auto line-clamp-2')).toBe('line-clamp-2')
    expect(twMerge('overflow-x-clip overflow-y-visible line-clamp-none')).toBe('line-clamp-none')
    expect(twMerge('overflow-y-auto line-clamp-[7]')).toBe('line-clamp-[7]')
    expect(twMerge('overflow-x-auto line-clamp-(--lines)')).toBe('line-clamp-(--lines)')
    expect(twMerge('hover:overflow-y-auto hover:line-clamp-2')).toBe('hover:line-clamp-2')

    // A later per-axis class overrides only its own axis, and other variants are left alone.
    expect(twMerge('line-clamp-2 overflow-x-auto')).toBe('line-clamp-2 overflow-x-auto')
    expect(twMerge('line-clamp-2 overflow-y-auto')).toBe('line-clamp-2 overflow-y-auto')
    expect(twMerge('overflow-y-auto hover:line-clamp-2')).toBe('overflow-y-auto hover:line-clamp-2')
})

test('truncate overrides the properties it sets', () => {
    expect(twMerge('text-clip truncate')).toBe('truncate')
    expect(twMerge('text-ellipsis truncate')).toBe('truncate')
    expect(twMerge('md:text-clip md:truncate')).toBe('md:truncate')
    expect(twMerge('overflow-visible overflow-x-auto overflow-y-scroll truncate')).toBe('truncate')
    expect(twMerge('whitespace-normal truncate')).toBe('truncate')
    expect(twMerge('truncate text-clip')).toBe('truncate text-clip')
    expect(twMerge('truncate text-ellipsis')).toBe('truncate text-ellipsis')
    expect(twMerge('truncate overflow-visible')).toBe('truncate overflow-visible')
    expect(twMerge('truncate whitespace-normal')).toBe('truncate whitespace-normal')
    expect(twMerge('whitespace-normal md:truncate')).toBe('whitespace-normal md:truncate')
})

test('sr utilities override the properties they reset', () => {
    // Tailwind emits `relative` after `sr-only`, so both classes leave the element in flow.
    expect(twMerge('relative sr-only')).toBe('sr-only')
    expect(twMerge('relative mb-1 sr-only')).toBe('sr-only')
    expect(twMerge('absolute fixed sticky sr-only')).toBe('sr-only')

    expect(twMerge('w-full h-screen size-full sr-only')).toBe('sr-only')
    expect(twMerge('inline-16 block-16 sr-only')).toBe('sr-only')
    expect(twMerge('p-4 px-2 ps-1 pt-1 m-4 mx-2 -mt-1 sr-only')).toBe('sr-only')
    expect(twMerge('overflow-auto overflow-x-visible whitespace-nowrap sr-only')).toBe('sr-only')

    // A later class is an intentional override, including across a variant.
    expect(twMerge('sr-only relative')).toBe('sr-only relative')
    expect(twMerge('sr-only p-4')).toBe('sr-only p-4')
    expect(twMerge('not-sr-only relative')).toBe('not-sr-only relative')
    expect(twMerge('sr-only not-sr-only')).toBe('not-sr-only')
    expect(twMerge('not-sr-only sr-only')).toBe('sr-only')
    expect(twMerge('relative md:sr-only')).toBe('relative md:sr-only')
    expect(twMerge('hover:p-4 hover:sr-only')).toBe('hover:sr-only')
    expect(twMerge('sr-only md:not-sr-only md:relative md:p-4')).toBe(
        'sr-only md:not-sr-only md:relative md:p-4',
    )

    // Tailwind emits these utilities after `not-sr-only` as well, so they apply once the element is revealed.
    expect(twMerge('relative p-4 not-sr-only')).toBe('relative p-4 not-sr-only')
    expect(twMerge('w-full overflow-auto whitespace-nowrap not-sr-only')).toBe(
        'w-full overflow-auto whitespace-nowrap not-sr-only',
    )
    expect(twMerge('sr-only md:relative md:p-4 md:not-sr-only')).toBe(
        'sr-only md:relative md:p-4 md:not-sr-only',
    )

    // `not-sr-only` does not restore border width, so a border has to survive both orders.
    expect(twMerge('border-2 sr-only')).toBe('border-2 sr-only')
    expect(twMerge('sr-only border-2')).toBe('sr-only border-2')
    expect(twMerge('border-t-2 not-sr-only')).toBe('border-t-2 not-sr-only')

    // `not-sr-only` does not reset min/max sizes either, so they have to survive the reveal too.
    expect(twMerge('min-w-full max-w-xs min-h-screen max-h-full sr-only')).toBe(
        'min-w-full max-w-xs min-h-screen max-h-full sr-only',
    )
    expect(twMerge('min-inline-full max-block-screen sr-only')).toBe(
        'min-inline-full max-block-screen sr-only',
    )
    expect(twMerge('min-w-full sr-only md:not-sr-only')).toBe('min-w-full sr-only md:not-sr-only')
})

test('translate-none conflicts with the translate classes in both directions', () => {
    expect(twMerge('translate-x-4 translate-none')).toBe('translate-none')
    expect(twMerge('translate-4 translate-y-2 translate-z-1 translate-none')).toBe('translate-none')

    // `translate-none` comes after the axis classes in Tailwind's stylesheet, so it would win in the browser if both were kept.
    expect(twMerge('translate-none translate-4')).toBe('translate-4')
    expect(twMerge('translate-none translate-x-4')).toBe('translate-x-4')
    expect(twMerge('translate-none translate-y-4')).toBe('translate-y-4')
    expect(twMerge('translate-none translate-z-4')).toBe('translate-z-4')
    expect(twMerge('translate-none -translate-x-1/2')).toBe('-translate-x-1/2')
    expect(twMerge('translate-none translate-x-[10px]')).toBe('translate-x-[10px]')
    expect(twMerge('translate-none translate-y-(--offset)')).toBe('translate-y-(--offset)')
    expect(twMerge('translate-none translate-x-4 translate-y-2')).toBe(
        'translate-x-4 translate-y-2',
    )
    expect(twMerge('hover:translate-none hover:translate-x-4')).toBe('hover:translate-x-4')

    // The axis classes still combine with each other, and other variants are left alone.
    expect(twMerge('translate-x-4 translate-y-2 translate-z-1')).toBe(
        'translate-x-4 translate-y-2 translate-z-1',
    )
    expect(twMerge('translate-none hover:translate-x-4')).toBe('translate-none hover:translate-x-4')
})

test('contain classes do create conflicts correctly', () => {
    expect(twMerge('contain-none contain-strict')).toBe('contain-strict')
    expect(twMerge('contain-content contain-[size_layout]')).toBe('contain-[size_layout]')
    expect(twMerge('contain-strict contain-(--my-contain)')).toBe('contain-(--my-contain)')
    expect(twMerge('contain-size contain-inline-size')).toBe('contain-inline-size')
    expect(twMerge('contain-none contain-layout')).toBe('contain-layout')
    expect(twMerge('contain-layout contain-none')).toBe('contain-none')
    expect(twMerge('contain-size contain-layout contain-paint contain-style')).toBe(
        'contain-size contain-layout contain-paint contain-style',
    )
    expect(twMerge('contain-strict contain-size contain-layout contain-paint contain-style')).toBe(
        'contain-size contain-layout contain-paint contain-style',
    )
    expect(twMerge('contain-size contain-layout contain-paint contain-style contain-content')).toBe(
        'contain-content',
    )
    expect(twMerge('contain-layout object-contain bg-contain')).toBe(
        'contain-layout object-contain bg-contain',
    )
})

test('scale-none conflicts with the scale classes in both directions', () => {
    expect(twMerge('scale-50 scale-none')).toBe('scale-none')
    expect(twMerge('scale-x-50 scale-none')).toBe('scale-none')
    expect(twMerge('scale-x-50 scale-y-75 scale-z-125 scale-3d scale-none')).toBe('scale-none')

    // `scale-none` comes after the other scale classes in Tailwind's stylesheet, so it would win in the browser if both were kept.
    expect(twMerge('scale-none scale-50')).toBe('scale-50')
    expect(twMerge('scale-none scale-x-50')).toBe('scale-x-50')
    expect(twMerge('scale-none scale-y-50')).toBe('scale-y-50')
    expect(twMerge('scale-none scale-z-50')).toBe('scale-z-50')
    expect(twMerge('scale-none scale-3d')).toBe('scale-3d')
    expect(twMerge('scale-none -scale-x-100')).toBe('-scale-x-100')
    expect(twMerge('scale-none scale-x-[1.7]')).toBe('scale-x-[1.7]')
    expect(twMerge('scale-none scale-y-(--my-scale)')).toBe('scale-y-(--my-scale)')
    expect(twMerge('scale-none scale-x-50 scale-y-75')).toBe('scale-x-50 scale-y-75')
    expect(twMerge('hover:scale-none hover:scale-x-50')).toBe('hover:scale-x-50')

    // The other scale classes still combine with each other, and other variants are left alone.
    expect(twMerge('scale-50 scale-x-75 scale-z-125 scale-3d')).toBe(
        'scale-50 scale-x-75 scale-z-125 scale-3d',
    )
    expect(twMerge('scale-none hover:scale-x-50')).toBe('scale-none hover:scale-x-50')
})

test('filter-none conflicts with the filter classes in both directions', () => {
    expect(twMerge('blur-sm filter-none')).toBe('filter-none')
    expect(twMerge('blur-sm brightness-50 drop-shadow-md filter-none')).toBe('filter-none')

    // `filter-none` comes after the other filter classes in Tailwind's stylesheet, so it would win in the browser if both were kept.
    expect(twMerge('filter-none blur-sm')).toBe('blur-sm')
    expect(twMerge('filter-none brightness-50')).toBe('brightness-50')
    expect(twMerge('filter-none contrast-125')).toBe('contrast-125')
    expect(twMerge('filter-none drop-shadow-md')).toBe('drop-shadow-md')
    expect(twMerge('filter-none grayscale')).toBe('grayscale')
    expect(twMerge('filter-none hue-rotate-90')).toBe('hue-rotate-90')
    expect(twMerge('filter-none invert')).toBe('invert')
    expect(twMerge('filter-none saturate-150')).toBe('saturate-150')
    expect(twMerge('filter-none sepia')).toBe('sepia')
    expect(twMerge('filter-none blur-[2px]')).toBe('blur-[2px]')
    expect(twMerge('filter-none brightness-(--my-brightness)')).toBe('brightness-(--my-brightness)')
    expect(twMerge('filter-none blur-sm grayscale')).toBe('blur-sm grayscale')
    expect(twMerge('hover:filter-none hover:blur-sm')).toBe('hover:blur-sm')

    // An arbitrary `filter` value also comes after the other filter classes in Tailwind's stylesheet, so a later filter class removes it, even with `filter-none` in between.
    expect(twMerge('filter-[blur(7px)] brightness-150')).toBe('brightness-150')
    expect(twMerge('filter-(--my-filter) blur-sm')).toBe('blur-sm')
    expect(twMerge('filter-[blur(7px)] filter-none brightness-150')).toBe('brightness-150')
    // `filter` sets the same `filter` value as the other filter classes, so it can go as well.
    expect(twMerge('filter blur-sm')).toBe('blur-sm')

    // `filter-none` still merges with the other `filter` classes.
    expect(twMerge('filter-none filter')).toBe('filter')
    expect(twMerge('filter filter-none')).toBe('filter-none')
    expect(twMerge('filter-none filter-[url(#a)]')).toBe('filter-[url(#a)]')
    expect(twMerge('filter-(--my-filter) filter-none')).toBe('filter-none')

    // The other filter classes still combine with each other, and other variants are left alone.
    expect(twMerge('blur-sm brightness-50 grayscale drop-shadow-md')).toBe(
        'blur-sm brightness-50 grayscale drop-shadow-md',
    )
    expect(twMerge('filter-none drop-shadow-none')).toBe('drop-shadow-none')
    expect(twMerge('drop-shadow-none filter-none')).toBe('filter-none')
    expect(twMerge('blur-sm filter')).toBe('blur-sm filter')
    expect(twMerge('filter-none drop-shadow-red-500')).toBe('filter-none drop-shadow-red-500')
    expect(twMerge('drop-shadow-red-500 filter-none')).toBe('drop-shadow-red-500 filter-none')
    expect(twMerge('filter-none hover:blur-sm')).toBe('filter-none hover:blur-sm')
    expect(twMerge('filter-none backdrop-blur-sm')).toBe('filter-none backdrop-blur-sm')
})

test('backdrop-filter-none conflicts with the backdrop filter classes in both directions', () => {
    expect(twMerge('backdrop-blur-sm backdrop-filter-none')).toBe('backdrop-filter-none')
    expect(twMerge('backdrop-blur-sm backdrop-opacity-50 backdrop-filter-none')).toBe(
        'backdrop-filter-none',
    )

    // `backdrop-filter-none` comes after the other backdrop filter classes in Tailwind's stylesheet, so it would win in the browser if both were kept.
    expect(twMerge('backdrop-filter-none backdrop-blur-sm')).toBe('backdrop-blur-sm')
    expect(twMerge('backdrop-filter-none backdrop-brightness-50')).toBe('backdrop-brightness-50')
    expect(twMerge('backdrop-filter-none backdrop-contrast-125')).toBe('backdrop-contrast-125')
    expect(twMerge('backdrop-filter-none backdrop-grayscale')).toBe('backdrop-grayscale')
    expect(twMerge('backdrop-filter-none backdrop-hue-rotate-90')).toBe('backdrop-hue-rotate-90')
    expect(twMerge('backdrop-filter-none backdrop-invert')).toBe('backdrop-invert')
    expect(twMerge('backdrop-filter-none backdrop-opacity-50')).toBe('backdrop-opacity-50')
    expect(twMerge('backdrop-filter-none backdrop-saturate-150')).toBe('backdrop-saturate-150')
    expect(twMerge('backdrop-filter-none backdrop-sepia')).toBe('backdrop-sepia')
    expect(twMerge('backdrop-filter-none backdrop-blur-[2px]')).toBe('backdrop-blur-[2px]')
    expect(twMerge('hover:backdrop-filter-none hover:backdrop-blur-sm')).toBe(
        'hover:backdrop-blur-sm',
    )

    // An arbitrary `backdrop-filter` value also comes after the other backdrop filter classes in Tailwind's stylesheet, so a later backdrop filter class removes it, even with `backdrop-filter-none` in between.
    expect(twMerge('backdrop-filter-[blur(7px)] backdrop-brightness-150')).toBe(
        'backdrop-brightness-150',
    )
    expect(
        twMerge('backdrop-filter-[blur(7px)] backdrop-filter-none backdrop-brightness-150'),
    ).toBe('backdrop-brightness-150')
    expect(twMerge('backdrop-filter backdrop-blur-sm')).toBe('backdrop-blur-sm')

    // `backdrop-filter-none` still merges with the other `backdrop-filter` classes.
    expect(twMerge('backdrop-filter-none backdrop-filter')).toBe('backdrop-filter')
    expect(twMerge('backdrop-filter backdrop-filter-none')).toBe('backdrop-filter-none')
    expect(twMerge('backdrop-filter-none backdrop-filter-[url(#a)]')).toBe(
        'backdrop-filter-[url(#a)]',
    )

    // The other backdrop filter classes still combine with each other, and other variants are left alone.
    expect(twMerge('backdrop-blur-sm backdrop-brightness-50 backdrop-opacity-50')).toBe(
        'backdrop-blur-sm backdrop-brightness-50 backdrop-opacity-50',
    )
    expect(twMerge('backdrop-blur-sm backdrop-filter')).toBe('backdrop-blur-sm backdrop-filter')
    expect(twMerge('backdrop-filter-none hover:backdrop-blur-sm')).toBe(
        'backdrop-filter-none hover:backdrop-blur-sm',
    )
    expect(twMerge('backdrop-filter-none blur-sm')).toBe('backdrop-filter-none blur-sm')
})
