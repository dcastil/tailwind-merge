import assert from 'assert'

import { getDefaultConfig, twMerge } from 'tailwind-merge'
import { twMerge as twMergeEs5 } from 'tailwind-merge/es5'
import {
    createClassGroupUtils,
    createClassGroupLookup,
    createParseClassName,
} from 'tailwind-merge/unstable-do-not-import'

assertBuiltTwMerge(twMerge)
assertBuiltTwMerge(twMergeEs5)
assert(createClassGroupUtils(getDefaultConfig()).getClassGroupId('bg-red-500') === 'bg-color')
assert(createParseClassName(getDefaultConfig())('hover:p-4').baseClassName === 'p-4')
assert.deepStrictEqual(createClassGroupLookup(getDefaultConfig())('hover:p-4!'), [
    { className: 'p-4', classGroupId: 'p' },
])

console.log('[tailwind-merge] Tests for built ESM package exports and ES5 bundle passed.')

/**
 * Applies the same smoke tests to each generated ESM bundle so build-tool changes cannot leave the ES5 entry point broken while the default entry point still works.
 *
 * @param {typeof twMerge} builtTwMerge
 */
function assertBuiltTwMerge(builtTwMerge) {
    assert(builtTwMerge() === '')
    assert(
        builtTwMerge('px-2 py-1 bg-red hover:bg-dark-red', 'p-3 bg-[#B91C1C]') ===
            'hover:bg-dark-red p-3 bg-[#B91C1C]',
    )
}
