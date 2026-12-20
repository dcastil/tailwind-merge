# Configuration

## Installation

The tailwind-merge package is hosted on npm under the name [`tailwind-merge`](https://www.npmjs.com/package/tailwind-merge). There are lots of package managers for installing packages hosted on npm. Here are installation instructions for the most popular ones: [npm](https://npmjs.com), [yarn](https://yarnpkg.com), [pnpm](https://pnpm.io), [bun](https://bun.sh) and [Deno](https://deno.com).

```sh
npm add tailwind-merge
yarn add tailwind-merge
pnpm add tailwind-merge
bun add tailwind-merge
deno add tailwind-merge
```

## Basic usage

If you're using Tailwind CSS without any extra config, you can use [`twMerge`](./api-reference.md#twmerge) right away.

### Import `twMerge` from one place

Even if you don't need to configure anything, I recommend setting `twMerge` up in a file you control and importing it from that file everywhere in your project instead of importing it from the package directly.

```ts
// tw-merge.ts
export { twMerge } from 'tailwind-merge'
```

```ts
// Everywhere else in your project
import { twMerge } from './tw-merge'
```

Re-export whatever else you use from the package the same way, such as `twJoin`.

The reason is that the default `twMerge` only knows the default Tailwind theme. Once you customize your theme, you'll likely need to [configure tailwind-merge](#usage-with-custom-tailwind-config) as well, which means replacing `twMerge` with a configured function. If every component imports `twMerge` from `tailwind-merge` directly, that is a change in every one of those files. With your own file in between, it's a change in one place:

```ts
// tw-merge.ts
import { extendTailwindMerge } from 'tailwind-merge'

export const twMerge = extendTailwindMerge({
    // Your configuration
})
```

The same file is the natural place for anything else you might want to do with `twMerge` later, like [wrapping it in another function](./recipes.md#modifying-inputs-and-output-of-twmerge), adding a [plugin](#using-tailwind-merge-plugins), or swapping in a merge function generated from your CSS. If you already have a `cn` helper (as in every shadcn/ui project), that file serves the same purpose.

To make sure nobody imports `twMerge` from the package directly by accident, you can use ESLint's [`no-restricted-imports`](https://eslint.org/docs/latest/rules/no-restricted-imports) rule. Leave out your own file, since it re-exports `twMerge` from the package:

```js
// eslint.config.js
export default [
    {
        ignores: ['**/tw-merge.ts'],
        rules: {
            'no-restricted-imports': [
                'error',
                {
                    paths: [
                        {
                            name: 'tailwind-merge',
                            importNames: ['twMerge'],
                            message: 'Please import twMerge from your tw-merge file instead.',
                        },
                    ],
                },
            ],
        },
    },
]
```

You can safely stop reading the documentation here.

## Usage with custom Tailwind config

If you're using a custom Tailwind config, you may need to configure tailwind-merge as well to merge classes properly.

The default [`twMerge`](./api-reference.md#twmerge) function is configured in a way that you can still use it if all the following points apply to your Tailwind config:

- Only using color names which don't clash with other Tailwind class names
- Only deviating by number values from number-based Tailwind classes
- Only using font-family classes which don't clash with default font-weight classes
- Sticking to default Tailwind config for everything else

If some of these points don't apply to you, you can test whether `twMerge` still works as intended with your custom classes. Otherwise, you need create your own custom merge function by either extending the default tailwind-merge config or using a completely custom one.

The tailwind-merge config is different from the Tailwind config because it's expected to be shipped and run in the browser as opposed to the Tailwind config which is meant to run at build-time. Be careful in case you're using your Tailwind config directly to configure tailwind-merge in your client-side code because that could result in an unnecessarily large bundle size.

### Shape of tailwind-merge config

The tailwind-merge config is an object with a few keys.

```ts
const tailwindMergeConfig = {
    // ↓ Set how many values should be stored in cache.
    cacheSize: 500,
    // ↓ Optional prefix from Tailwind config
    prefix: 'tw',
    theme: {
        // Theme scales are defined here
    },
    classGroups: {
        // Class groups are defined here
    },
    conflictingClassGroups: {
        // Conflicts between class groups are defined here
    },
    conflictingClassGroupModifiers: {
        // Conflicts between postfix modifier of a class group and another class group are defined here
    },
    postfixLookupClassGroups: [
        // Class group IDs which should be resolved again with their postfix modifier attached
    ],
    orderSensitiveModifiers: [
        // Modifiers whose order among multiple modifiers should be preserved because their order
        // changes which element gets targeted.
    ],
}
```

### Class groups

The library uses a concept of _class groups_ which is an array of Tailwind classes which all modify the same CSS property. E.g. here is the position class group.

```ts
const positionClassGroup = ['static', 'fixed', 'absolute', 'relative', 'sticky']
```

tailwind-merge resolves conflicts between classes in a class group and only keeps the last one passed to the merge function call.

```ts
twMerge('static sticky relative') // → 'relative'
```

Tailwind classes often share the beginning of the class name, so elements in a class group can also be an object with values of the same shape as a class group (yes, the shape is recursive). In the object each key is joined with all the elements in the corresponding array with a dash (`-`) in between.

E.g. here is the overflow class group which results in the classes `overflow-auto`, `overflow-hidden`, `overflow-visible` and `overflow-scroll`.

```ts
const overflowClassGroup = [{ overflow: ['auto', 'hidden', 'visible', 'scroll'] }]
```

Sometimes it isn't possible to enumerate all elements in a class group. Think of a Tailwind class which allows arbitrary values. In this scenario you can use a validator function which takes a _class part_ and returns a boolean indicating whether a class is part of a class group.

E.g. here is the fill class group.

```ts
const isArbitraryValue = (classPart: string) => /^\[.+\]$/.test(classPart)
const fillClassGroup = [{ fill: ['current', isArbitraryValue] }]
```

Because the function is under the `fill` key, it will only get called for classes which start with `fill-`. Also, the function only gets passed the part of the class name which comes after `fill-`, this way you can use the same function in multiple class groups. tailwind-merge exports its own [validators](./api-reference.md#validators), so you don't need to recreate them. Read more about when and with what validators get called in [how classes are matched to class groups](#how-classes-are-matched-to-class-groups).

You can use an empty string (`''`) as a class part if you want to indicate that the preceding part was the end. This is useful for defining elements which are marked as `DEFAULT` in the Tailwind config.

```ts
// ↓ Resolves to filter and filter-none
const filterClassGroup = [{ filter: ['', 'none'] }]
```

Each class group is defined under its ID in the `classGroups` object in the config. This ID is only used internally, and the only thing that matters is that it is unique among all class groups.

### How classes are matched to class groups

To get the most out of validators, it helps to know how tailwind-merge finds the class group of a class.

tailwind-merge first strips everything from the class that isn't part of its base: modifiers like `hover:`, the important modifier `!`, a postfix modifier like `/50` and the minus sign of negative values. The rest is split at every dash (`-`) into class parts which are matched against the class groups from left to right:

1. tailwind-merge follows the strings and object keys of the class groups for as long as they match the class parts. Strings and keys with dashes in them count as multiple class parts, so `{ 'text-label': ['sm'] }` is the same as `{ text: [{ label: ['sm'] }] }`.
2. If the class ends exactly where a string or an empty string (`''`) is defined, the class belongs to that class group.
3. If there are class parts left over, the validators defined at the reached position are called with the rest of the class, which is all remaining class parts joined with dashes. The class belongs to the class group of the first validator which returns `true`.
4. If none of them match, tailwind-merge goes back one class part at a time and calls the validators defined there, again with the rest of the class from that position on.

Let's say there is a class group with a validator under the `shiny` key.

```ts
const shinyClassGroup = [{ shiny: [isShinyValue] }]
```

This is what `isShinyValue` gets called with for different classes:

| Class                    | Value passed to `isShinyValue`             |
| ------------------------ | ------------------------------------------ |
| `shiny-foo-bar`          | `foo-bar`                                  |
| `hover:shiny-baz!`       | `baz`                                      |
| `-shiny-2`               | `2`                                        |
| `md:shiny-big/50`        | `big`, then `big/50` if that doesn't match |
| `shiny-[calc(100%-2px)]` | `[calc(100%-2px)]`                         |
| `shiny`                  | not called                                 |

A few things follow from this:

- **Strings and keys always win over validators.** The validator for text colors accepts any value after `text-`, but `text-center` still ends up in the text alignment class group because `center` is defined there as a string.

    ```ts
    twMerge('text-red-500 text-center') // → 'text-red-500 text-center'
    ```

- **Validators further into the class win over validators closer to its start.** A validator defined at the top level of a class group gets passed the entire class, but only after everything else failed to match.
- **Among validators at the same position, the first one defined wins.** Class groups are processed in the order in which they are defined in the config and validators within a class group in the order of its array. Class groups you add with `extend` come after all class groups of the default config. Validators you add to an existing class group with `extend` are appended to that class group, which keeps its place in the order.

#### Using validators correctly

Let's say you have the custom font size classes `text-label-sm`, `text-label-md` and `text-label-lg`. It is tempting to write a validator which checks the entire class.

```ts
import { extendTailwindMerge } from 'tailwind-merge'

const customTwMerge = extendTailwindMerge({
    extend: {
        classGroups: {
            // ↓ Don't do this
            'font-size': [(className: string) => /^text-label-/.test(className)],
        },
    },
})

// The text color gets removed although the classes don't conflict
customTwMerge('text-red-500 text-label-sm') // → 'text-label-sm'
```

The validator sits at the top level of the class group, so it is only called if nothing further into the class matches. But `text-label-sm` starts with `text`, and under that key the default config has the validator for text colors which accepts any value. The custom validator is never called and tailwind-merge treats `text-label-sm` as a text color.

Instead, keep as much of the class static as you can and only validate what comes after it.

```ts
import { extendTailwindMerge, validators } from 'tailwind-merge'

const customTwMerge = extendTailwindMerge({
    extend: {
        classGroups: {
            // ↓ `text-label` is static, the validator only gets passed the part after `text-label-`
            'font-size': [{ 'text-label': [validators.isAny] }],
        },
    },
})

customTwMerge('text-red-500 text-label-sm') // → 'text-red-500 text-label-sm'
customTwMerge('text-lg text-label-sm') // → 'text-label-sm'
```

Some rules of thumb:

- If you can enumerate the values, use strings instead of a validator, e.g. `{ 'text-label': ['sm', 'md', 'lg'] }`. Strings can't be shadowed by a validator from another class group.
- Put the beginning of the class into object keys and let the validator check only the part that varies. A validator never sees the keys it is defined under, so don't test for them in it.
- If several class groups have validators under the same key, define the stricter ones first. A validator which accepts everything like `validators.isAny` needs to come last because no validator after it is ever called.

    ```ts
    const customTwMerge = extendTailwindMerge<'btn-size' | 'btn-color'>({
        extend: {
            classGroups: {
                'btn-size': [{ btn: ['sm', 'lg', validators.isNumber] }],
                // ↓ Needs to be defined after `btn-size`, otherwise `btn-4` would be a button color
                'btn-color': [{ btn: [validators.isAny] }],
            },
        },
    })

    customTwMerge('btn-primary btn-4') // → 'btn-primary btn-4'
    ```

- A new class group can't claim classes under a key where the default config already accepts any value, which is the case for all color classes like `text-*`, `bg-*` and `border-*`. Use a more specific key like in the example above, or add your definitions to the existing class group they belong to. `font-size` is defined before `text-color` in the default config, so a validator added to it gets called before the one for text colors.

### Conflicting class groups

Sometimes there are conflicts across Tailwind classes which are more complex than "remove all those other classes when a class from this group is present in the class list string".

One example is the combination of the classes `px-3` (setting `padding-left` and `padding-right`) and `pr-4` (setting `padding-right`).

**Scenario 1**: When classes are ordered as `pr-4 px-3`:

- You want `px-3` to apply both `padding-left` and `padding-right`
- The earlier `pr-4` should be removed since `px-3` also sets `padding-right`
- Result: `twMerge('pr-4 px-3') // → 'px-3'`

**Scenario 2**: When classes are ordered as `px-3 pr-4`:

- You want `px-3` to set `padding-left`
- You want `pr-4` to override just the `padding-right` from `px-3`
- The `px-3` class should NOT be removed
- Result: `twMerge('px-3 pr-4') // → 'px-3 pr-4'`

To summarize, `px-3` should stand in conflict with `pr-4`, but `pr-4` should not stand in conflict with `px-3`. To achieve this, we need to define **asymmetric conflicts** across class groups.

#### Defining asymmetric conflicts

This is what the `conflictingClassGroups` object in the tailwind-merge config is for. You define a key in it which is the ID of a class group which _creates_ a conflict and the value is an array of IDs of class groups which _receive_ a conflict.

```ts
const conflictingClassGroups = {
    // ↓ px creates a conflict with pr and pl
    px: ['pr', 'pl'],
}
```

If a class group _creates_ a conflict, it means that if it appears in a class list string passed to `twMerge`, all preceding class groups in the string which _receive_ the conflict will be removed.

When we think of our example, the `px` class group creates a conflict which is received by the class groups `pr` and `pl`. This way `px-3` removes a preceding `pr-4`, but not the other way around.

**Common conflict patterns**:

| Creates Conflict → | Receives Conflict ←                                    | Example                                         |
| ------------------ | ------------------------------------------------------ | ----------------------------------------------- |
| `px`               | `pl`, `pr`                                             | `twMerge('pr-2 px-4') // → 'px-4'`              |
| `py`               | `pt`, `pb`                                             | `twMerge('pt-2 py-4') // → 'py-4'`              |
| `p`                | `px`, `py`, `pt`, `pr`, `pb`, `pl`                     | `twMerge('px-2 py-2 p-4') // → 'p-4'`           |
| `inset`            | `top`, `right`, `bottom`, `left`, `inset-x`, `inset-y` | `twMerge('top-0 inset-0') // → 'inset-0'`       |
| `inset-x`          | `left`, `right`                                        | `twMerge('right-0 inset-x-0') // → 'inset-x-0'` |
| `inset-y`          | `top`, `bottom`                                        | `twMerge('top-0 inset-y-0') // → 'inset-y-0'`   |

### Postfix modifiers conflicting with class groups

Tailwind CSS allows postfix modifiers for some classes. E.g. you can set font-size and line-height together with `text-lg/7` with `/7` being the postfix modifier. This means that any line-height classes preceding a font-size class with a modifier should be removed.

For this tailwind-merge has the `conflictingClassGroupModifiers` object in its config with the same shape as `conflictingClassGroups` explained in the [section above](#conflicting-class-groups). This time the key is the ID of a class group whose modifier _creates_ a conflict and the value is an array of IDs of class groups which _receive_ the conflict.

```ts
const conflictingClassGroupModifiers = {
    'font-size': ['leading'],
}
```

#### Font sizes and `leading-*` classes

In the default config, font-size classes like `text-lg` also remove preceding `leading-*` classes, with or without a modifier. That's how it worked in Tailwind CSS v3, where every font size set a line-height. In Tailwind CSS v4, an earlier `leading-*` class still applies after a font size without a modifier, because theme font sizes only use their default line-height when no `leading-*` class is set, and arbitrary font sizes like `text-[1.5rem]` set no line-height at all.

The default config keeps the Tailwind CSS v3 behavior until the next major version so that existing merge results don't change. You can opt into the Tailwind CSS v4 behavior by removing the `font-size` conflict from `conflictingClassGroups`. The `conflictingClassGroupModifiers` conflict stays, so font sizes with a modifier still override `leading-*` classes.

```ts
// tw-merge.ts
import { extendTailwindMerge } from 'tailwind-merge'

export const twMerge = extendTailwindMerge({
    override: {
        conflictingClassGroups: {
            'font-size': [],
        },
    },
})
```

With this config, `twMerge('leading-6 text-lg')` and `twMerge('leading-6 text-[1.5rem]')` keep both classes, while `twMerge('leading-6 text-lg/7')` still returns `'text-lg/7'`.

### Postfix lookup class groups

When a class contains a slash (`/`), tailwind-merge first treats the part after the slash as a possible postfix modifier. For example, `text-lg/7` is resolved as the `text-lg` class with `/7` as its postfix modifier.

In rare cases, the slash belongs to the full class name instead. The `postfixLookupClassGroups` config property lets you opt in class groups where tailwind-merge should also try resolving the full class name after resolving the part before the slash.

```ts
const postfixLookupClassGroups = ['container-type']
```

This is needed for classes like `@container-size/sidebar`, where `@container-size` is a container type class, but `@container-size/sidebar` is a named container query class which should be resolved as a different class group.

### Order-sensitive modifiers

In Tailwind CSS, not all modifiers behave the same when you stack them.

In most cases the order of modifiers doesn't matter. E.g. `hover:focus:bg-red-500` and `focus:hover:bg-red-500` behave the same and in the context of tailwind-merge, you'd want them both to override each other. tailwind-merge sorts the modifiers internally to be able to override classes with the same modifiers, even if they are in a different order.

However, there are some modifiers where the order matters, e.g. the direct children modifier `*`. The class `*:hover:text-red-500` modifies the text color of a child if that particular child is hovered, but the class `hover:*:text-red-500` modifies the text color of all direct children if the parent is hovered. In this case, you would want tailwind-merge to preserve both classes although they have the same modifiers, just in a different order.

To know which modifiers are order-sensitive, tailwind-merge has the `orderSensitiveModifiers` property in its config. `twMerge` is pre-configured with all the order-sensitive modifiers that Tailwind CSS has by default. You'll only need to configure this property if you add your own order-sensitive modifiers or change the meaning of the default order-sensitive modifiers.

### Theme

In the Tailwind config you can modify your theme variable namespace to add classes with custom values. tailwind-merge follows the same naming scheme as Tailwind CSS for its theme scales:

| Tailwind CSS namespace | tailwind-merge theme key |
| ---------------------- | ------------------------ |
| `--color-*`            | `color`                  |
| `--font-*`             | `font`                   |
| `--text-*`             | `text`                   |
| `--font-weight-*`      | `font-weight`            |
| `--tracking-*`         | `tracking`               |
| `--leading-*`          | `leading`                |
| `--breakpoint-*`       | `breakpoint`             |
| `--container-*`        | `container`              |
| `--spacing-*`          | `spacing`                |
| `--radius-*`           | `radius`                 |
| `--shadow-*`           | `shadow`                 |
| `--inset-shadow-*`     | `inset-shadow`           |
| `--text-shadow-*`      | `text-shadow`            |
| `--drop-shadow-*`      | `drop-shadow`            |
| `--blur-*`             | `blur`                   |
| `--perspective-*`      | `perspective`            |
| `--aspect-*`           | `aspect`                 |
| `--ease-*`             | `ease`                   |
| `--animate-*`          | `animate`                |

If you modified one of the theme namespaces in your Tailwind config, you need to add the variable names to the `theme` object in tailwind-merge as well so that tailwind-merge knows about them.

#### Example: Adding custom font sizes

Let's say you added a custom font size variable `--text-huge: 100px` to your Tailwind config:

```css
/* In your CSS or Tailwind config */
@theme {
    --text-huge: 100px;
}
```

This enables the class `text-huge` in your HTML. To make sure tailwind-merge merges these classes correctly, you need to configure tailwind-merge like this:

```ts
import { extendTailwindMerge } from 'tailwind-merge'

const customTwMerge = extendTailwindMerge({
    extend: {
        theme: {
            // ↓ `text` is the key of the namespace `--text-*`
            //      ↓ `huge` is the variable name without the namespace prefix
            text: ['huge'],
        },
    },
})

// Now tailwind-merge correctly handles your custom font size
customTwMerge('text-lg text-huge') // → 'text-huge'
customTwMerge('text-huge text-sm') // → 'text-sm'
```

#### Example: Adding custom spacing values

For custom spacing in the `--spacing-*` namespace:

```css
/* In your CSS or Tailwind config */
@theme {
    --spacing-gutter: 1.5rem;
    --spacing-section: 5rem;
}
```

Configure tailwind-merge:

```ts
const customTwMerge = extendTailwindMerge({
    extend: {
        theme: {
            spacing: ['gutter', 'section'],
        },
    },
})

// Now works with custom spacing values across all spacing utilities
customTwMerge('p-4 p-gutter') // → 'p-gutter'
customTwMerge('mt-section mt-4') // → 'mt-4'
customTwMerge('gap-2 gap-gutter') // → 'gap-gutter'
```

**Note**: The `spacing` theme scale is used by many utilities including padding (`p-*`), margin (`m-*`), gap (`gap-*`), top/right/bottom/left positioning, and more. Adding a value to the `spacing` theme makes it available across all these utilities.

#### Note about custom colors

Custom colors in the `--color-*` namespace **do not need to be configured** in tailwind-merge. The library uses a permissive validator that accepts any color name, so custom colors work out of the box:

```css
/* In your CSS or Tailwind config */
@theme {
    --color-brand-primary: #3b82f6;
    --color-brand-secondary: #8b5cf6;
}
```

```ts
import { twMerge } from 'tailwind-merge'

// Works without any configuration
twMerge('bg-blue-500 bg-brand-primary') // → 'bg-brand-primary'
twMerge('text-brand-primary text-brand-secondary') // → 'text-brand-secondary'
twMerge('border-custom-color border-brand-primary') // → 'border-brand-primary'
```

This applies to all color utilities: `bg-*`, `text-*`, `border-*`, `ring-*`, etc.

#### Example: Adding a named z-index utility

Tailwind CSS can generate `z-modal` from a custom `--z-index-modal` theme variable:

```css
@theme {
    --z-index-modal: 100;
}
```

The default tailwind-merge config has no `zIndex` theme key. Extend the existing `z` class group with the suffix `modal` so the named utility conflicts with built-in z-index utilities:

```ts
import { extendTailwindMerge } from 'tailwind-merge'

const customTwMerge = extendTailwindMerge({
    extend: {
        classGroups: {
            z: [{ z: ['modal'] }],
        },
    },
})

customTwMerge('z-modal z-0') // → 'z-0'
customTwMerge('z-0 z-modal') // → 'z-modal'
```

### Extending the tailwind-merge config

If you only need to slightly modify the default tailwind-merge config, [`extendTailwindMerge`](./api-reference.md#extendtailwindmerge) is the easiest way to extend the config. You provide it a `configExtension` object which gets [merged](./api-reference.md#mergeconfigs) with the default config. Therefore, all keys here are optional.

```ts
import { extendTailwindMerge } from 'tailwind-merge'

const twMerge = extendTailwindMerge<'badge' | 'icon-size' | 'card'>({
    // ↓ Override elements from the default config
    //   It has the same shape as the `extend` object, so we're going to skip it here.
    override: {},
    // ↓ Extend values from the default config
    extend: {
        // ↓ Add values to existing theme scale or create a new one
        theme: {
            spacing: ['sm', 'md', 'lg'],
        },
        // ↓ Add values to existing class groups or define new ones
        classGroups: {
            badge: ['badge', 'badge-pill', { 'badge-dot': ['', 'sm', 'lg'] }],
            'icon-size': [{ icon: ['auto', (value) => Number(value) >= 16] }],
            card: ['card-sm', 'card-md', 'card-lg'],
        },
        // ↓ Here you can define additional conflicts across class groups
        conflictingClassGroups: {
            badge: ['icon-size'],
        },
        // ↓ Define conflicts between postfix modifiers and class groups
        conflictingClassGroupModifiers: {
            card: ['icon-size'],
        },
        // ↓ Define order-sensitive modifiers
        orderSensitiveModifiers: ['custom-variant'],
    },
})
```

> [!Note]
> The function `extendTailwindMerge` computes a large data structure based on the config passed to it. I recommend to call it only once and store the result in a top-level variable instead of calling it inline within another repeatedly called function.

### TypeScript types for `extendTailwindMerge`

If you're using TypeScript, you'll notice that all the places in the `configExtension` object where class group IDs and theme group IDs are used are typed strictly so that you're only allowed to use IDs which are defined in the default config of tailwind-merge. The strict TypeScript types are meant as a safety net to prevent you from making typos in your config and to give you auto-completion for IDs.

In case you want to define new class groups or theme objects, you need to add the IDs as a generic argument to `extendTailwindMerge`:

```ts
import { extendTailwindMerge } from 'tailwind-merge'

type AdditionalClassGroupIDs = 'class-a' | 'class-b'
type AdditionalThemeGroupIDs = 'theme-c' | 'theme-d'

const twMerge = extendTailwindMerge<
    // ↓ Add additional class group IDs as the first generic argument
    AdditionalClassGroupIDs,
    // ↓ Optionally, you can add additional theme group IDs as the second generic argument
    AdditionalThemeGroupIDs
>({
    extend: {
        theme: {
          // ↓ Works because we defined 'theme-c' as additional theme group ID
          'theme-c': […],
          // ↓ Works because we defined 'theme-d' as additional theme group ID
          'theme-d': […],
        },
        classGroups: {
            // ↓ Works because it's part of the default additional class group IDs
            shadow: […],
            // ↓ Works because we defined 'class-a' as additional class group ID
            'class-a': […],
            // ↓ Works because we defined 'class-b' as additional class group ID
            'class-b': […],
            // ↓ Type […] is not assignable to type […].
            //   Object literal may only specify known properties, and ''not-defined'' does not exist in type […]. ts(2322)
            'not-defined': [],
        },
    },
})
```

If those strict TypeScript types for IDs are too restrictive for you, you can also allow any strings as IDs by using the `string` type as generic argument.

```ts
import { extendTailwindMerge } from 'tailwind-merge'

const twMerge = extendTailwindMerge<string, string>(/* anything goes here */)
```

### Using completely custom tailwind-merge config

If you need to modify the tailwind-merge config and need more control than [`extendTailwindMerge`](./api-reference.md#extendtailwindmerge) gives you or don't want to use the default config (and tree-shake it out of your bundle), you can use [`createTailwindMerge`](./api-reference.md#createtailwindmerge).

The function takes a callback which returns the config you want to use and returns a custom `twMerge` function.

```ts
import { createTailwindMerge } from 'tailwind-merge'

const twMerge = createTailwindMerge(() => ({
    cacheSize: 500,
    theme: {},
    classGroups: {
        badge: ['badge', 'badge-pill', { 'badge-dot': ['', 'sm', 'lg'] }],
        'icon-size': [{ icon: ['auto', (value) => Number(value) >= 16] }],
        card: ['card-sm', 'card-md', 'card-lg'],
    },
    conflictingClassGroups: {
        badge: ['icon-size'],
    },
    conflictingClassGroupModifiers: {
        card: ['icon-size'],
    },
    orderSensitiveModifiers: [],
}))
```

> [!Note]
> The function `createTailwindMerge` computes a large data structure based on the config passed to it. I recommend to call it only once and store the result in a top-level variable instead of calling it inline within another repeatedly called function.

The callback passed to `createTailwindMerge` will be called when `twMerge` is called the first time, so you don't need to worry about the computations in it affecting app startup performance in case you aren't using tailwind-merge at app startup.

### Using tailwind-merge plugins

You can use both [`extendTailwindMerge`](./api-reference.md#extendtailwindmerge) and [`createTailwindMerge`](./api-reference.md#createtailwindmerge) with third-party plugins. Just add them as arguments after your config.

```ts
import { extendTailwindMerge, createTailwindMerge } from 'tailwind-merge'
import { withMagic } from 'tailwind-merge-magic-plugin'
import { withMoreMagic } from 'tailwind-merge-more-magic-plugin'

// With your own config
const twMerge1 = extendTailwindMerge({ … }, withMagic, withMoreMagic)

// Only using plugin with default config
const twMerge2 = extendTailwindMerge(withMagic, withMoreMagic)

// Using `createTailwindMerge`
const twMerge3 = createTailwindMerge(() => ({  … }), withMagic, withMoreMagic)
```

---

Next: [Recipes](./recipes.md)

Previous: [Limitations](./limitations.md)

[Back to overview](./README.md)
