# Changelog for v3 releases

## Unreleased

### Bug Fixes

- Fix `size-*` and `sr-only` not overriding preceding `inline-*` and `block-*` classes by [@JohanesPeterV](https://github.com/JohanesPeterV) in [#785](https://github.com/dcastil/tailwind-merge/pull/785)
- Fix `line-clamp-*` not removing preceding `overflow-x-*` and `overflow-y-*` classes by [@Shahryartariq](https://github.com/Shahryartariq) in [#784](https://github.com/dcastil/tailwind-merge/pull/784)
- Fix `scale-none` not merging with `scale-x-*`, `scale-y-*`, `scale-z-*` and `scale-3d` by [@Shahryartariq](https://github.com/Shahryartariq) in [#783](https://github.com/dcastil/tailwind-merge/pull/783)
    - `scale-none` moved from the `scale` class group into its own `scale-none` class group. Custom configs that referenced the `scale` group to reach `scale-none` need to reference the `scale-none` group as well.

## v3.7.3

### Bug Fixes

- Fix numeric `auto-cols-*` and `auto-rows-*` classes not merging with other values by [@asssslay](https://github.com/asssslay) in [#779](https://github.com/dcastil/tailwind-merge/pull/779)
- Fix arbitrary values and CSS variables in `mask-linear-*` and `mask-conic-*` not merging with numeric angles by [@asssslay](https://github.com/asssslay) in [#775](https://github.com/dcastil/tailwind-merge/pull/775)
- Fix arbitrary values and CSS variables in `mask-radial-at-*` not merging with named positions by [@asssslay](https://github.com/asssslay) in [#774](https://github.com/dcastil/tailwind-merge/pull/774)
- Fix arbitrary values with the `ic`, `ric`, `rex`, `rch` and `rcap` units not being recognized as lengths by [@asssslay](https://github.com/asssslay) in [#776](https://github.com/dcastil/tailwind-merge/pull/776)
- Fix `translate-x-*`, `translate-y-*` and `translate-z-*` not removing a preceding `translate-none` by [@Shahryartariq](https://github.com/Shahryartariq) in [#777](https://github.com/dcastil/tailwind-merge/pull/777)
- Fix `translate-3d` not merging with `translate-none` by [@dcastil](https://github.com/dcastil) in [#778](https://github.com/dcastil/tailwind-merge/pull/778)
- Fix `contain-*` classes not merging by [@ErickGCA](https://github.com/ErickGCA) in [#773](https://github.com/dcastil/tailwind-merge/pull/773)
    - `contain-size`, `contain-inline-size`, `contain-layout`, `contain-paint` and `contain-style` combine with each other, so `twMerge('contain-size contain-layout')` keeps both, while `contain-none`, `contain-content`, `contain-strict` and arbitrary values replace them.
- Fix `transform-content`, `transform-border`, `transform-fill`, `transform-stroke` and `transform-view` not merging by [@ErickGCA](https://github.com/ErickGCA) in [#772](https://github.com/dcastil/tailwind-merge/pull/772)
- Fix `font-stretch-(--var)` and `font-features-(--var)` being treated as font family classes by [@sagarrsharmaa](https://github.com/sagarrsharmaa) in [#766](https://github.com/dcastil/tailwind-merge/pull/766)
- Fix `truncate` not overriding preceding `overflow-*`, `text-ellipsis`, `text-clip` and `whitespace-*` classes by [@dibas-np](https://github.com/dibas-np) in [#765](https://github.com/dcastil/tailwind-merge/pull/765)
    - `truncate` sets `overflow`, `text-overflow` and `white-space` at once, so a later `truncate` now removes earlier classes for those properties: `twMerge('overflow-visible truncate')` returns `'truncate'`.
    - `twMerge('truncate text-clip')` now keeps both classes instead of returning `'text-clip'`, because `text-clip` only replaces the ellipsis and the text still gets truncated.
    - `truncate` moved from the `text-overflow` class group into its own `truncate` class group. Custom configs that referenced the `text-overflow` group to reach `truncate` need to reference the `truncate` group as well.

**Full Changelog**: [`tailwind-merge@3.7.2...tailwind-merge@3.7.3`](https://github.com/dcastil/tailwind-merge/compare/tailwind-merge@3.7.2...tailwind-merge@3.7.3)

Thanks to [@manavm1990](https://github.com/manavm1990), [@roboflow](https://github.com/roboflow), [@syntaxfm](https://github.com/syntaxfm), [@getsentry](https://github.com/getsentry), [@codecov](https://github.com/codecov), [@block](https://github.com/block), [@openclaw](https://github.com/openclaw), [@sourcegraph](https://github.com/sourcegraph), [@jbisasky](https://github.com/jbisasky), [@frontendmasters](https://github.com/frontendmasters) and more via [@thnxdev](https://github.com/thnxdev) for sponsoring tailwind-merge! ❤️

## v3.7.2

### Bug Fixes

- Restore font sizes overriding preceding `leading-*` classes until the next major version by [@dcastil](https://github.com/dcastil) in [#769](https://github.com/dcastil/tailwind-merge/pull/769)
    - v3.7.1 stopped font sizes without a line-height modifier like `text-lg` from removing preceding `leading-*` classes, which matches Tailwind CSS v4 but changed merge results that projects relied on in a patch release. `twMerge('text-xs leading-none text-sm')` returns `'text-sm'` again, like in v3.7.0.
    - You can opt into the Tailwind CSS v4 behavior from v3.7.1 with a config override, see [Font sizes and `leading-*` classes](https://github.com/dcastil/tailwind-merge/blob/tailwind-merge@3.7.2/packages/tailwind-merge/docs/configuration.md#font-sizes-and-leading--classes). The next major version will make it the default.

**Full Changelog**: [`tailwind-merge@3.7.1...tailwind-merge@3.7.2`](https://github.com/dcastil/tailwind-merge/compare/tailwind-merge@3.7.1...tailwind-merge@3.7.2)

Thanks to [@manavm1990](https://github.com/manavm1990), [@roboflow](https://github.com/roboflow), [@syntaxfm](https://github.com/syntaxfm), [@getsentry](https://github.com/getsentry), [@codecov](https://github.com/codecov), [@block](https://github.com/block), [@openclaw](https://github.com/openclaw), [@sourcegraph](https://github.com/sourcegraph), [@jbisasky](https://github.com/jbisasky), [@frontendmasters](https://github.com/frontendmasters) and more via [@thnxdev](https://github.com/thnxdev) for sponsoring tailwind-merge! ❤️

## v3.7.1

### Bug Fixes

- Fix font sizes without a line-height modifier removing earlier `leading-*` classes by [@dcastil](https://github.com/dcastil) in [#761](https://github.com/dcastil/tailwind-merge/pull/761)
    - In Tailwind CSS v4, an earlier `leading-*` class still applies after a font size like `text-lg` or `text-[1.5rem]`, so `twMerge('leading-6 text-lg')` now keeps both classes. Font sizes with a line-height modifier like `text-lg/7` still override `leading-*`.
    - Thanks to [@chatman-media](https://github.com/chatman-media) for finding this for arbitrary font sizes in [#681](https://github.com/dcastil/tailwind-merge/pull/681).
- Fix arbitrary values using `--spacing()` being classified as colors instead of lengths by [@dcastil](https://github.com/dcastil) in [#758](https://github.com/dcastil/tailwind-merge/pull/758)
- Fix `mask-circle` and `mask-ellipse` not merging by [@0z5a](https://github.com/0z5a) in [#756](https://github.com/dcastil/tailwind-merge/pull/756)
- Fix `flex-(--var)` not merging with other flex classes by [@asssslay](https://github.com/asssslay) in [#751](https://github.com/dcastil/tailwind-merge/pull/751)
- Fix `decoration-(--var)` being classified as thickness instead of color by [@asssslay](https://github.com/asssslay) in [#753](https://github.com/dcastil/tailwind-merge/pull/753)
- Fix arbitrary `line-clamp` values like `line-clamp-[calc(var(--characters)/100)]` not merging by [@asssslay](https://github.com/asssslay) in [#752](https://github.com/dcastil/tailwind-merge/pull/752)
- Fix `place-*` classes not overriding `content-*`, `items-*`, `self-*` and `justify-*` classes by [@mkantautas](https://github.com/mkantautas) in [#731](https://github.com/dcastil/tailwind-merge/pull/731)
- Fix lengths using the `Q` unit not being recognized by [@Marve10s](https://github.com/Marve10s) in [#727](https://github.com/dcastil/tailwind-merge/pull/727)
- Fix brackets and other delimiters inside quoted arbitrary values like `data-[label='[']` breaking class parsing by [@Don-Yin](https://github.com/Don-Yin) in [#730](https://github.com/dcastil/tailwind-merge/pull/730)
- Fix arbitrary values using `contrast-color()` or `device-cmyk()` being classified as lengths instead of colors by [@Don-Yin](https://github.com/Don-Yin) in [#729](https://github.com/dcastil/tailwind-merge/pull/729)
- Fix `sr-only` not overriding the position, size, spacing, overflow and white-space classes it resets by [@kory-kaai](https://github.com/kory-kaai) in [#726](https://github.com/dcastil/tailwind-merge/pull/726)
- Fix `mask-x-*` and `mask-y-*` not overriding the matching edge classes and arbitrary mask stop positions being classified as colors by [@Nelmad](https://github.com/Nelmad) in [#748](https://github.com/dcastil/tailwind-merge/pull/748)
    - This also fixes arbitrary values using `--alpha()` or uppercase color functions like `RGB()` being classified as lengths instead of colors.
- Fix postfix modifiers not being recognized on classes with a leading important modifier like `!text-lg/7` by [@beduldul](https://github.com/beduldul) in [#721](https://github.com/dcastil/tailwind-merge/pull/721)

### Documentation

- Explain how classes are matched to class groups and how to use validators by [@itsthilinar](https://github.com/itsthilinar) in [#750](https://github.com/dcastil/tailwind-merge/pull/750)
- Show how to enforce importing `twMerge` from one place with ESLint by [@oyobbeb](https://github.com/oyobbeb) in [#738](https://github.com/dcastil/tailwind-merge/pull/738)
- Recommend importing `twMerge` from one project-owned file by [@dcastil](https://github.com/dcastil) in [`b53ceaf`](https://github.com/dcastil/tailwind-merge/commit/b53ceaf6e9900edf8edb03f65d0e2fbf5104adfa) and [`7fcb814`](https://github.com/dcastil/tailwind-merge/commit/7fcb814ea439b749aa18b72415b0e21837811853)

**Full Changelog**: [`tailwind-merge@3.7.0...tailwind-merge@3.7.1`](https://github.com/dcastil/tailwind-merge/compare/tailwind-merge@3.7.0...tailwind-merge@3.7.1)

Thanks to [@manavm1990](https://github.com/manavm1990), [@langy](https://github.com/langy), [@roboflow](https://github.com/roboflow), [@syntaxfm](https://github.com/syntaxfm), [@getsentry](https://github.com/getsentry), [@codecov](https://github.com/codecov), a private sponsor, [@block](https://github.com/block), [@openclaw](https://github.com/openclaw), [@sourcegraph](https://github.com/sourcegraph), [@jbisasky](https://github.com/jbisasky), [@frontendmasters](https://github.com/frontendmasters) and more via [@thnxdev](https://github.com/thnxdev) for sponsoring tailwind-merge! ❤️

## v3.7.0

### New Features

- Prepare some upcoming changes by [@dcastil](https://github.com/dcastil) in [#713](https://github.com/dcastil/tailwind-merge/pull/713)
    - Theme getters returned by `fromTheme` now expose the theme key they read as a `themeKey` property, so tooling can identify the referenced theme scale without calling the getter.
    - Release tags now include the package name, starting with `tailwind-merge@3.7.0`.

### Bug Fixes

- Fix arbitrary values using `color()` or `light-dark()` being classified as lengths instead of colors by [@ddussi](https://github.com/ddussi) in [#712](https://github.com/dcastil/tailwind-merge/pull/712)
- Fix bare `bg-conic` not merging with other background image classes by [@dcastil](https://github.com/dcastil) in [#708](https://github.com/dcastil/tailwind-merge/pull/708)
- Fix `columns-auto` not conflicting with other `columns` classes by [@dcastil](https://github.com/dcastil) in [#707](https://github.com/dcastil/tailwind-merge/pull/707)
- Fix container sizes like `inline-2xl` not merging by [@dcastil](https://github.com/dcastil) in [#706](https://github.com/dcastil/tailwind-merge/pull/706)
- Fix `max-h-none` missing in max-h class group by [@mutewinter](https://github.com/mutewinter) in [#704](https://github.com/dcastil/tailwind-merge/pull/704)
- Fix axis shorthands like `px` not overriding logical sides like `ps` by [@dcastil](https://github.com/dcastil) in [#705](https://github.com/dcastil/tailwind-merge/pull/705)
- Fix `leading-none` being removed when the leading theme scale is overridden by [@chatman-media](https://github.com/chatman-media) in [#689](https://github.com/dcastil/tailwind-merge/pull/689)
- Fix deprecated `shadow-inner` being classified as shadow color instead of shadow by [@dcastil](https://github.com/dcastil) in [#703](https://github.com/dcastil/tailwind-merge/pull/703)

### Documentation

- Add Deno to install instructions by [@bartlomieju](https://github.com/bartlomieju) in [#687](https://github.com/dcastil/tailwind-merge/pull/687)
- Add missing `text-shadow` theme key to configuration docs by [@dcastil](https://github.com/dcastil) in [`3e6d208`](https://github.com/dcastil/tailwind-merge/commit/3e6d2080a9905b5cc55f4b1515450544e761ded7)

### Other

- Switch package manager from yarn to pnpm by [@dcastil](https://github.com/dcastil) in [#680](https://github.com/dcastil/tailwind-merge/pull/680)
- Harden CI security by [@dcastil](https://github.com/dcastil) in [#679](https://github.com/dcastil/tailwind-merge/pull/679)

**Full Changelog**: [`v3.6.0...tailwind-merge@3.7.0`](https://github.com/dcastil/tailwind-merge/compare/v3.6.0...tailwind-merge@3.7.0)

Thanks to [@brandonmcconnell](https://github.com/brandonmcconnell), [@manavm1990](https://github.com/manavm1990), [@langy](https://github.com/langy), [@roboflow](https://github.com/roboflow), [@syntaxfm](https://github.com/syntaxfm), [@getsentry](https://github.com/getsentry), [@codecov](https://github.com/codecov), a private sponsor, [@openclaw](https://github.com/openclaw), [@sourcegraph](https://github.com/sourcegraph), [@cesarvcanal](https://github.com/cesarvcanal), [@CasperKristiansson](https://github.com/CasperKristiansson), [@jbisasky](https://github.com/jbisasky), [@frontendmasters](https://github.com/frontendmasters) and more via [@thnxdev](https://github.com/thnxdev) for sponsoring tailwind-merge! ❤️

## v3.6.0

### New Features

- Add support for Tailwind CSS v4.3 by [@dcastil](https://github.com/dcastil) in [#677](https://github.com/dcastil/tailwind-merge/pull/677)
    - Add `postfixLookupClassGroups` option to config to support Tailwind utilities where a slash is part of the full class name, like named container queries
- Add support for readonly array values by [@unional](https://github.com/unional) in [#652](https://github.com/dcastil/tailwind-merge/pull/652)

### Documentation

- Fix broken links in README by [@maurer2](https://github.com/maurer2) in [#662](https://github.com/dcastil/tailwind-merge/pull/662)

### Other

- Harden internal CI pipeline security by omitting git checkout by [@dcastil](https://github.com/dcastil), suggested by [@kyletaylored](https://github.com/kyletaylored) in [`6b2499c`](https://github.com/dcastil/tailwind-merge/commit/6b2499c10cf52bed42426d30b4219e90374b30d6)

**Full Changelog**: [`v3.5.0...v3.6.0`](https://github.com/dcastil/tailwind-merge/compare/v3.5.0...v3.6.0)

Thanks to [@brandonmcconnell](https://github.com/brandonmcconnell), [@manavm1990](https://github.com/manavm1990), [@langy](https://github.com/langy), [@roboflow](https://github.com/roboflow), [@syntaxfm](https://github.com/syntaxfm), [@getsentry](https://github.com/getsentry), [@codecov](https://github.com/codecov), a private sponsor, [@block](https://github.com/block), [@openclaw](https://github.com/openclaw), [@sourcegraph](https://github.com/sourcegraph), [@mike-healy](https://github.com/mike-healy) and more via [@thnxdev](https://github.com/thnxdev) for sponsoring tailwind-merge! ❤️

## v3.5.0

### New Features

- Add support for Tailwind CSS v4.2 by [@dcastil](https://github.com/dcastil) in [#651](https://github.com/dcastil/tailwind-merge/pull/651)

**Full Changelog**: [`v3.4.1...v3.5.0`](https://github.com/dcastil/tailwind-merge/compare/v3.4.1...v3.5.0)

Thanks to [@brandonmcconnell](https://github.com/brandonmcconnell), [@manavm1990](https://github.com/manavm1990), [@langy](https://github.com/langy), [@roboflow](https://github.com/roboflow), [@syntaxfm](https://github.com/syntaxfm), [@getsentry](https://github.com/getsentry), [@codecov](https://github.com/codecov), a private sponsor, [@block](https://github.com/block), [@openclaw](https://github.com/openclaw), [@sourcegraph](https://github.com/sourcegraph) and more via [@thnxdev](https://github.com/thnxdev) for sponsoring tailwind-merge! ❤️

## v3.4.1

### Bug Fixes

- Prevent arbitrary font-family and font-weight from merging by [@roneymoon](https://github.com/roneymoon) in [#635](https://github.com/dcastil/tailwind-merge/pull/635)

**Full Changelog**: [`v3.4.0...v3.4.1`](https://github.com/dcastil/tailwind-merge/compare/v3.4.0...v3.4.1)

Thanks to [@brandonmcconnell](https://github.com/brandonmcconnell), [@manavm1990](https://github.com/manavm1990), [@langy](https://github.com/langy), [@roboflow](https://github.com/roboflow), [@syntaxfm](https://github.com/syntaxfm), [@getsentry](https://github.com/getsentry), [@codecov](https://github.com/codecov), a private sponsor, [@block](https://github.com/block), [@openclaw](https://github.com/openclaw), [@sourcegraph](https://github.com/sourcegraph) and more via [@thnxdev](https://github.com/thnxdev) for sponsoring tailwind-merge! ❤️

## v3.4.0

### New Features

- Performance optimizations which make tailwind-merge >10% faster
    - Vibe optimization by [@quantizor](https://github.com/quantizor) in [#547](https://github.com/dcastil/tailwind-merge/pull/547)
    - Additional optimizations by [@quantizor](https://github.com/quantizor) in [#619](https://github.com/dcastil/tailwind-merge/pull/619)

### Documentation

- Improve docs by clarifying things, adding more examples by [@dcastil](https://github.com/dcastil) in [#618](https://github.com/dcastil/tailwind-merge/pull/618)
- Make examples more realistic by [@dcastil](https://github.com/dcastil) in [#617](https://github.com/dcastil/tailwind-merge/pull/617)
- Add custom variant as an alternative to docs by [@kidonng](https://github.com/kidonng) in [#592](https://github.com/dcastil/tailwind-merge/pull/592)

### Other

- Improve benchmarking suite by [@quantizor](https://github.com/quantizor) in [#620](https://github.com/dcastil/tailwind-merge/pull/620)

**Full Changelog**: [`v3.3.1...v3.4.0`](https://github.com/dcastil/tailwind-merge/compare/v3.3.1...v3.4.0)

Thanks to [@brandonmcconnell](https://github.com/brandonmcconnell), [@manavm1990](https://github.com/manavm1990), [@langy](https://github.com/langy), [@roboflow](https://github.com/roboflow), [@syntaxfm](https://github.com/syntaxfm), [@getsentry](https://github.com/getsentry), [@codecov](https://github.com/codecov) and a private sponsor for sponsoring tailwind-merge! ❤️

## v3.3.1

### Bug Fixes

- Fix arbitrary value using `color-mix()` not being detected as color by [@dcastil](https://github.com/dcastil) in [#591](https://github.com/dcastil/tailwind-merge/pull/591)

**Full Changelog**: [`v3.3.0...v3.3.1`](https://github.com/dcastil/tailwind-merge/compare/v3.3.0...v3.3.1)

Thanks to [@brandonmcconnell](https://github.com/brandonmcconnell), [@manavm1990](https://github.com/manavm1990), [@langy](https://github.com/langy), [@roboflow](https://github.com/roboflow), [@syntaxfm](https://github.com/syntaxfm), [@getsentry](https://github.com/getsentry), [@codecov](https://github.com/codecov), [@sourcegraph](https://github.com/sourcegraph), a private sponsor, [@block](https://github.com/block) and [shawt3000](https://github.com/shawt3000) for sponsoring tailwind-merge! ❤️

## v3.3.0

### New Features

- Add support for tailwind CSS v4.1.5 by [@dcastil](https://github.com/dcastil) in [#575](https://github.com/dcastil/tailwind-merge/pull/575)

**Full Changelog**: [`v3.2.0...v3.3.0`](https://github.com/dcastil/tailwind-merge/compare/v3.2.0...v3.3.0)

Thanks to [@brandonmcconnell](https://github.com/brandonmcconnell), [@manavm1990](https://github.com/manavm1990), [@langy](https://github.com/langy), [@roboflow](https://github.com/roboflow), [@syntaxfm](https://github.com/syntaxfm), [@getsentry](https://github.com/getsentry), [@codecov](https://github.com/codecov), [@sourcegraph](https://github.com/sourcegraph), a private sponsor and [@block](https://github.com/block) for sponsoring tailwind-merge! ❤️

## v3.2.0

### New Features

- Add support for Tailwind CSS v4.1 by [@dcastil](https://github.com/dcastil) in [#565](https://github.com/dcastil/tailwind-merge/pull/565)

**Full Changelog**: [`v3.1.0...v3.2.0`](https://github.com/dcastil/tailwind-merge/compare/v3.1.0...v3.2.0)

Thanks to [@brandonmcconnell](https://github.com/brandonmcconnell), [@manavm1990](https://github.com/manavm1990), [@langy](https://github.com/langy), [@jamesreaco](https://github.com/jamesreaco), [@roboflow](https://github.com/roboflow), [@syntaxfm](https://github.com/syntaxfm), [@getsentry](https://github.com/getsentry), [@codecov](https://github.com/codecov), [@sourcegraph](https://github.com/sourcegraph) and a private sponsor for sponsoring tailwind-merge! ❤️

## v3.1.0

### New Features

- Add support for Tailwind CSS v4.0.10 by [@dcastil](https://github.com/dcastil) in [#546](https://github.com/dcastil/tailwind-merge/pull/546)

### Bug Fixes

- Fix length variable in `via-(length:*)` class being merged with `via-<color>` classes accidentally by [@dcastil](https://github.com/dcastil) in [#559](https://github.com/dcastil/tailwind-merge/pull/559)

### Documentation

- Fix typo in comment in types.ts by [@roottool](https://github.com/roottool) in [#549](https://github.com/dcastil/tailwind-merge/pull/549)
- Update shadow scale recipe to tailwind merge v3 API by [@dcastil](https://github.com/dcastil) in [#545](https://github.com/dcastil/tailwind-merge/pull/545)

### Other

- Fix metrics report action erroring on PRs from forks by [@dcastil](https://github.com/dcastil) in [#551](https://github.com/dcastil/tailwind-merge/pull/551)

**Full Changelog**: [`v3.0.2...v3.1.0`](https://github.com/dcastil/tailwind-merge/compare/v3.0.2...v3.1.0)

Thanks to [@brandonmcconnell](https://github.com/brandonmcconnell), [@manavm1990](https://github.com/manavm1990), [@langy](https://github.com/langy), [@jamesreaco](https://github.com/jamesreaco), [@roboflow](https://github.com/roboflow), [@syntaxfm](https://github.com/syntaxfm), [@getsentry](https://github.com/getsentry), [@codecov](https://github.com/codecov), [@sourcegraph](https://github.com/sourcegraph) and a private sponsor for sponsoring tailwind-merge! ❤️

## v3.0.2

### Bug Fixes

- Fix `px` value not being recognized for some class groups by [@dcastil](https://github.com/dcastil) in [#538](https://github.com/dcastil/tailwind-merge/pull/538)
- Fix doc comment being in incorrect place in default config by [@gjtorikian](https://github.com/gjtorikian) in [#526](https://github.com/dcastil/tailwind-merge/pull/526)

**Full Changelog**: [`v3.0.1...v3.0.2](https://github.com/dcastil/tailwind-merge/compare/v3.0.1...v3.0.2)

Thanks to [@brandonmcconnell](https://github.com/brandonmcconnell), [@manavm1990](https://github.com/manavm1990), [@langy](https://github.com/langy), [@jamesreaco](https://github.com/jamesreaco), [@roboflow](https://github.com/roboflow), [@syntaxfm](https://github.com/syntaxfm), [@getsentry](https://github.com/getsentry), [@codecov](https://github.com/codecov), [@sourcegraph](https://github.com/sourcegraph) and a private sponsor for sponsoring tailwind-merge! ❤️

## v3.0.1

### Bug Fixes

- Update info about supported Tailwind CSS version in README by [@dcastil](https://github.com/dcastil) in [`b9c136d`](https://github.com/dcastil/tailwind-merge/commit/b9c136df358ef6012f23bf08258dbf970c0aec43)
- Update incorrect link in v3 changelog by [@dcastil](https://github.com/dcastil) in [`e22885e`](https://github.com/dcastil/tailwind-merge/commit/e22885e41e1661f1493f9bf6fb829cfbe1b50281)

**Full Changelog**: [`v3.0.0...v3.0.1`](https://github.com/dcastil/tailwind-merge/compare/v3.0.0...v3.0.1)

Thanks to [@brandonmcconnell](https://github.com/brandonmcconnell), [@manavm1990](https://github.com/manavm1990), [@langy](https://github.com/langy), [@jamesreaco](https://github.com/jamesreaco), [@roboflow](https://github.com/roboflow), [@syntaxfm](https://github.com/syntaxfm), [@getsentry](https://github.com/getsentry), [@codecov](https://github.com/codecov), [@sourcegraph](https://github.com/sourcegraph) and a private sponsor for sponsoring tailwind-merge! ❤️

## v3.0.0

[Tailwind CSS v4 is here](https://tailwindcss.com/blog/tailwindcss-v4) and it's time to upgrade tailwind-merge to support it. tailwind-merge v3.0.0 is more accurate than ever and follows the Tailwind CSS spec more closely than in v2. That is thanks to Tailwind CSS v4 being more consistent than ever.

This release drops support for Tailwind CSS v3 and in turn adds support for Tailwind CSS v4. That means you should upgrade to Tailwind CSS v4 and tailwind-merge v3 together. All breaking changes are related to the Tailwind CSS v4 support.

Check out the [migration guide](./v2-to-v3-migration.md) and if you have any questions, feel free to [create an issue](https://github.com/dcastil/tailwind-merge/issues/new/choose).

### Breaking Changes

- Dropping support for Tailwind CSS v3 in favor of support for Tailwind CSS v4 by [@dcastil](https://github.com/dcastil) in [#518](https://github.com/dcastil/tailwind-merge/pull/518)
- Theme scales keys changed and now match Tailwind CSS v4 theme variable namespace exactly by [@dcastil](https://github.com/dcastil) in [#518](https://github.com/dcastil/tailwind-merge/pull/518)
- `isLength` validator was removed and split into separate validators `isNumber` and `isFraction` by [@dcastil](https://github.com/dcastil) in [#518](https://github.com/dcastil/tailwind-merge/pull/518)
- Prefix defined in config shouldn't include combining `-` character anymore by [@dcastil](https://github.com/dcastil) in [#518](https://github.com/dcastil/tailwind-merge/pull/518)
- Tailwind CSS v3 prefix position in class not supported anymore in favor of Tailwind CSS v4 position by [@dcastil](https://github.com/dcastil) in [#518](https://github.com/dcastil/tailwind-merge/pull/518)
- Custom separators are no longer supported by [@dcastil](https://github.com/dcastil) in [#518](https://github.com/dcastil/tailwind-merge/pull/518)
- New mandatory `orderSensitiveModifiers` property in config when using `createTailwindMerge` by [@dcastil](https://github.com/dcastil) in [#518](https://github.com/dcastil/tailwind-merge/pull/518)
- `DefaultThemeGroupIds` type union consists of different string literals than before by [@dcastil](https://github.com/dcastil) in [#518](https://github.com/dcastil/tailwind-merge/pull/518)
- Classes removed in Tailwind CSS v4 are not supported by tailwind-merge anymore by [@dcastil](https://github.com/dcastil) in [#518](https://github.com/dcastil/tailwind-merge/pull/518)

### New Features

- Support for new important modifier position at the end of class by [@dcastil](https://github.com/dcastil) in [#518](https://github.com/dcastil/tailwind-merge/pull/518)
- Support for arbitrary CSS variable syntax by [@dcastil](https://github.com/dcastil) in [#518](https://github.com/dcastil/tailwind-merge/pull/518)
- There are a bunch of new validators used by tailwind-merge, primarily for new Tailwind CSS v4 features like arbitrary CSS variables by [@dcastil](https://github.com/dcastil) in [#518](https://github.com/dcastil/tailwind-merge/pull/518)

### Bug Fixes

- Previously some order-sensitive modifiers like `before:` were treated as not order-sensitive. This is now fixed by [@dcastil](https://github.com/dcastil) in [#518](https://github.com/dcastil/tailwind-merge/pull/518)

### Documentation

- Added section explaining order-sensitive modifiers to [configuration docs](../configuration.md#order-sensitive-modifiers) by [@dcastil](https://github.com/dcastil) in [#518](https://github.com/dcastil/tailwind-merge/pull/518)

**Full Changelog**: [`v2.6.0...v3.0.0`](https://github.com/dcastil/tailwind-merge/compare/v2.6.0...v3.0.0)

Thanks to [@brandonmcconnell](https://github.com/brandonmcconnell), [@manavm1990](https://github.com/manavm1990), [@langy](https://github.com/langy), [@jamesreaco](https://github.com/jamesreaco), [@roboflow](https://github.com/roboflow), [@syntaxfm](https://github.com/syntaxfm), [@getsentry](https://github.com/getsentry), [@codecov](https://github.com/codecov), [@sourcegraph](https://github.com/sourcegraph) and a private sponsor for sponsoring tailwind-merge! ❤️
