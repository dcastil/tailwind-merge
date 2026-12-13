const assert = require('assert')

const { getDefaultConfig, twMerge } = require('tailwind-merge')
const { twMerge: twMergeEs5 } = require('tailwind-merge/es5')
const {
    createClassGroupUtils,
    createClassGroupLookup,
    createParseClassName,
} = require('tailwind-merge/unstable-do-not-import')

assertBuiltTwMerge(twMerge)
assertBuiltTwMerge(twMergeEs5)
// Check the legacy main field separately from the named exports.
assertBuiltTwMerge(require('..').twMerge)
assert(createClassGroupUtils(getDefaultConfig()).getClassGroupId('bg-red-500') === 'bg-color')
assert(createParseClassName(getDefaultConfig())('hover:p-4').baseClassName === 'p-4')
assert.deepStrictEqual(createClassGroupLookup(getDefaultConfig())('hover:p-4!'), [
    { className: 'p-4', classGroupId: 'p' },
])

console.log('[tailwind-merge] Tests for built CJS package exports and ES5 bundle passed.')

/**
 * Applies the same smoke tests to each generated CJS bundle so build-tool changes cannot leave the ES5 entry point broken while the default entry point still works.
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
