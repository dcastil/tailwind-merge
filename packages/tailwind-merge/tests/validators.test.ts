import { expect, test } from 'vitest'

import { validators } from '../src'

const {
    isAny,
    isAnyNonArbitrary,
    isArbitraryFamilyName,
    isArbitraryFontSize,
    isArbitraryImage,
    isArbitraryLength,
    isArbitraryMaskPosition,
    isArbitraryNumber,
    isArbitraryPosition,
    isArbitraryShadow,
    isArbitrarySize,
    isArbitraryValue,
    isArbitraryVariable,
    isArbitraryVariableFamilyName,
    isArbitraryVariableFontSize,
    isArbitraryVariableImage,
    isArbitraryVariableLength,
    isArbitraryVariableMaskPosition,
    isArbitraryVariablePosition,
    isArbitraryVariableShadow,
    isArbitraryVariableSize,
    isArbitraryVariableWeight,
    isArbitraryWeight,
    isFraction,
    isInteger,
    isNamedContainerQuery,
    isNumber,
    isPercent,
    isTshirtSize,
} = validators

test('isAny', () => {
    expect(isAny()).toBe(true)
    // @ts-expect-error
    expect(isAny('')).toBe(true)
    // @ts-expect-error
    expect(isAny('something')).toBe(true)
})

test('isAnyNonArbitrary', () => {
    expect(isAnyNonArbitrary('test')).toBe(true)
    expect(isAnyNonArbitrary('1234-hello-world')).toBe(true)
    expect(isAnyNonArbitrary('[hello')).toBe(true)
    expect(isAnyNonArbitrary('hello]')).toBe(true)
    expect(isAnyNonArbitrary('[)')).toBe(true)
    expect(isAnyNonArbitrary('(hello]')).toBe(true)

    expect(isAnyNonArbitrary('[test]')).toBe(false)
    expect(isAnyNonArbitrary('[label:test]')).toBe(false)
    expect(isAnyNonArbitrary('(test)')).toBe(false)
    expect(isAnyNonArbitrary('(label:test)')).toBe(false)
})

test('isNamedContainerQuery', () => {
    expect(isNamedContainerQuery('@container/sidebar')).toBe(true)
    expect(isNamedContainerQuery('@container-normal/sidebar')).toBe(true)
    expect(isNamedContainerQuery('@container-size/sidebar')).toBe(true)
    expect(isNamedContainerQuery('@container/[sidebar]')).toBe(true)
    expect(isNamedContainerQuery('@container-size/(--sidebar)')).toBe(true)

    expect(isNamedContainerQuery('@container')).toBe(false)
    expect(isNamedContainerQuery('@container-normal')).toBe(false)
    expect(isNamedContainerQuery('@container-size')).toBe(false)
    expect(isNamedContainerQuery('@container/')).toBe(false)
    expect(isNamedContainerQuery('@container-normal/')).toBe(false)
    expect(isNamedContainerQuery('@container-size/')).toBe(false)
    expect(isNamedContainerQuery('@container-[size]/sidebar')).toBe(false)
    expect(isNamedContainerQuery('@container-foo/sidebar')).toBe(false)
    expect(isNamedContainerQuery('container/sidebar')).toBe(false)
    expect(isNamedContainerQuery('hover:@container/sidebar')).toBe(false)
})

test('isArbitraryFamilyName', () => {
    expect(isArbitraryFamilyName('[family-name:Open_Sans]')).toBe(true)
    expect(isArbitraryFamilyName('[family-name:var(--my-font)]')).toBe(true)

    expect(isArbitraryFamilyName('[Open_Sans]')).toBe(false)
    expect(isArbitraryFamilyName('[number:400]')).toBe(false)
    expect(isArbitraryFamilyName('[weight:400]')).toBe(false)
    expect(isArbitraryFamilyName('family-name:test')).toBe(false)
    expect(isArbitraryFamilyName('(family-name:test)')).toBe(false)
})

test('isArbitraryFontSize', () => {
    expect(isArbitraryFontSize('[12px]')).toBe(true)
    expect(isArbitraryFontSize('[3.7%]')).toBe(true)
    expect(isArbitraryFontSize('[length:var(--arbitrary)]')).toBe(true)
    expect(isArbitraryFontSize('[size:var(--arbitrary)]')).toBe(true)
    expect(isArbitraryFontSize('[percentage:var(--arbitrary)]')).toBe(true)
    expect(isArbitraryFontSize('[absolute-size:large]')).toBe(true)
    expect(isArbitraryFontSize('[relative-size:larger]')).toBe(true)

    expect(isArbitraryFontSize('[color:var(--arbitrary)]')).toBe(false)
    expect(isArbitraryFontSize('[#f00]')).toBe(false)
    expect(isArbitraryFontSize('[var(--arbitrary)]')).toBe(false)
    expect(isArbitraryFontSize('12px')).toBe(false)
})

test('isArbitraryImage', () => {
    expect(isArbitraryImage('[url:var(--my-url)]')).toBe(true)
    expect(isArbitraryImage('[url(something)]')).toBe(true)
    expect(isArbitraryImage('[url:bla]')).toBe(true)
    expect(isArbitraryImage('[image:bla]')).toBe(true)
    expect(isArbitraryImage('[linear-gradient(something)]')).toBe(true)
    expect(isArbitraryImage('[repeating-conic-gradient(something)]')).toBe(true)

    expect(isArbitraryImage('[var(--my-url)]')).toBe(false)
    expect(isArbitraryImage('[bla]')).toBe(false)
    expect(isArbitraryImage('url:2px')).toBe(false)
    expect(isArbitraryImage('url(2px)')).toBe(false)
})

test('isArbitraryLength', () => {
    expect(isArbitraryLength('[3.7%]')).toBe(true)
    expect(isArbitraryLength('[481px]')).toBe(true)
    expect(isArbitraryLength('[1Q]')).toBe(true)
    expect(isArbitraryLength('[1ic]')).toBe(true)
    expect(isArbitraryLength('[.5rex]')).toBe(true)
    expect(isArbitraryLength('[+1.25rch]')).toBe(true)
    expect(isArbitraryLength('[1e2rcap]')).toBe(true)
    expect(isArbitraryLength('[1ric]')).toBe(true)
    expect(isArbitraryLength('[--spacing(4)]')).toBe(true)
    expect(isArbitraryLength('[--spacing(0.5)_--spacing(2)]')).toBe(true)
    expect(isArbitraryLength('[19.1rem]')).toBe(true)
    expect(isArbitraryLength('[50vw]')).toBe(true)
    expect(isArbitraryLength('[56vh]')).toBe(true)
    expect(isArbitraryLength('[length:var(--arbitrary)]')).toBe(true)

    expect(isArbitraryLength('1')).toBe(false)
    expect(isArbitraryLength('3px')).toBe(false)
    expect(isArbitraryLength('1d5')).toBe(false)
    expect(isArbitraryLength('[1]')).toBe(false)
    expect(isArbitraryLength('[12px')).toBe(false)
    expect(isArbitraryLength('12px]')).toBe(false)
    expect(isArbitraryLength('one')).toBe(false)
    expect(isArbitraryLength('[-1*--spacing(4)]')).toBe(false)
    expect(isArbitraryLength('[var(--1ic)]')).toBe(false)
    expect(isArbitraryLength('[var(--1icon)]')).toBe(false)
    expect(isArbitraryLength('[color(display-p3_1_0_0/50%)]')).toBe(false)
    expect(isArbitraryLength('[light-dark(white,rgb(0_0_0/50%))]')).toBe(false)
    expect(isArbitraryLength('[contrast-color(hsl(0_0%_0%))]')).toBe(false)
    expect(isArbitraryLength('[device-cmyk(0%_0%_0%_100%)]')).toBe(false)
})

test('isArbitraryNumber', () => {
    expect(isArbitraryNumber('[number:black]')).toBe(true)
    expect(isArbitraryNumber('[number:bla]')).toBe(true)
    expect(isArbitraryNumber('[number:230]')).toBe(true)
    expect(isArbitraryNumber('[450]')).toBe(true)

    expect(isArbitraryNumber('[2px]')).toBe(false)
    expect(isArbitraryNumber('[bla]')).toBe(false)
    expect(isArbitraryNumber('[black]')).toBe(false)
    expect(isArbitraryNumber('black')).toBe(false)
    expect(isArbitraryNumber('450')).toBe(false)
})

test('isArbitraryMaskPosition', () => {
    expect(isArbitraryMaskPosition('[20px]')).toBe(true)
    expect(isArbitraryMaskPosition('[_20px]')).toBe(true)
    expect(isArbitraryMaskPosition('[20%]')).toBe(true)
    expect(isArbitraryMaskPosition('[0]')).toBe(true)
    expect(isArbitraryMaskPosition('[-.25turn]')).toBe(true)
    expect(isArbitraryMaskPosition('[length:var(--position)]')).toBe(true)
    expect(isArbitraryMaskPosition('[number:var(--position)]')).toBe(true)
    expect(isArbitraryMaskPosition('[angle:var(--position)]')).toBe(true)
    expect(isArbitraryMaskPosition('[position:var(--position)]')).toBe(true)
    expect(isArbitraryMaskPosition('[percentage:20%]')).toBe(true)
    expect(isArbitraryMaskPosition('[var(--position)]')).toBe(true)
    expect(isArbitraryMaskPosition('[env(safe-area-inset-top)]')).toBe(true)
    expect(isArbitraryMaskPosition('[round(nearest,1rem,1px)]')).toBe(true)
    expect(isArbitraryMaskPosition('[inherit]')).toBe(true)
    expect(isArbitraryMaskPosition('[___initial]')).toBe(true)
    expect(isArbitraryMaskPosition('[revert-layer]')).toBe(true)

    expect(isArbitraryMaskPosition('[color:var(--color)]')).toBe(false)
    expect(isArbitraryMaskPosition('[#ff0000]')).toBe(false)
    expect(isArbitraryMaskPosition('[red]')).toBe(false)
    expect(isArbitraryMaskPosition('[transparent]')).toBe(false)
    expect(isArbitraryMaskPosition('[currentColor]')).toBe(false)
    expect(isArbitraryMaskPosition('[hsl(0_0%_0%)]')).toBe(false)
    expect(isArbitraryMaskPosition('[RGB(100%_0%_0%)]')).toBe(false)
    expect(isArbitraryMaskPosition('[color(srgb_100%_0%_0%)]')).toBe(false)
    expect(isArbitraryMaskPosition('[light-dark(white,rgb(0_0_0/50%))]')).toBe(false)
    expect(isArbitraryMaskPosition('[--alpha(red/50%)]')).toBe(false)
    expect(isArbitraryMaskPosition('20%')).toBe(false)
    expect(isArbitraryMaskPosition('(length:--position)')).toBe(false)
})

test('isArbitraryPosition', () => {
    expect(isArbitraryPosition('[position:2px]')).toBe(true)
    expect(isArbitraryPosition('[position:bla]')).toBe(true)
    expect(isArbitraryPosition('[percentage:bla]')).toBe(true)

    expect(isArbitraryPosition('[2px]')).toBe(false)
    expect(isArbitraryPosition('[bla]')).toBe(false)
    expect(isArbitraryPosition('position:2px')).toBe(false)
})

test('isArbitraryShadow', () => {
    expect(isArbitraryShadow('[0_35px_60px_-15px_rgba(0,0,0,0.3)]')).toBe(true)
    expect(isArbitraryShadow('[inset_0_1px_0,inset_0_-1px_0]')).toBe(true)
    expect(isArbitraryShadow('[0_0_#00f]')).toBe(true)
    expect(isArbitraryShadow('[.5rem_0_rgba(5,5,5,5)]')).toBe(true)
    expect(isArbitraryShadow('[-.5rem_0_#123456]')).toBe(true)
    expect(isArbitraryShadow('[0.5rem_-0_#123456]')).toBe(true)
    expect(isArbitraryShadow('[0.5rem_-0.005vh_#123456]')).toBe(true)
    expect(isArbitraryShadow('[0.5rem_-0.005vh]')).toBe(true)

    expect(isArbitraryShadow('[rgba(5,5,5,5)]')).toBe(false)
    expect(isArbitraryShadow('[#00f]')).toBe(false)
    expect(isArbitraryShadow('[something-else]')).toBe(false)
})

test('isArbitraryWeight', () => {
    expect(isArbitraryWeight('[weight:400]')).toBe(true)
    expect(isArbitraryWeight('[weight:bold]')).toBe(true)
    expect(isArbitraryWeight('[number:400]')).toBe(true)
    expect(isArbitraryWeight('[number:var(--my-weight)]')).toBe(true)
    expect(isArbitraryWeight('[400]')).toBe(true)
    expect(isArbitraryWeight('[bold]')).toBe(true)

    expect(isArbitraryWeight('[family-name:test]')).toBe(false)
    expect(isArbitraryWeight('weight:400')).toBe(false)
    expect(isArbitraryWeight('(weight:400)')).toBe(false)
})

test('isArbitrarySize', () => {
    expect(isArbitrarySize('[size:2px]')).toBe(true)
    expect(isArbitrarySize('[size:bla]')).toBe(true)
    expect(isArbitrarySize('[length:bla]')).toBe(true)

    expect(isArbitrarySize('[2px]')).toBe(false)
    expect(isArbitrarySize('[bla]')).toBe(false)
    expect(isArbitrarySize('size:2px')).toBe(false)
    expect(isArbitrarySize('[percentage:bla]')).toBe(false)
})

test('isArbitraryValue', () => {
    expect(isArbitraryValue('[1]')).toBe(true)
    expect(isArbitraryValue('[bla]')).toBe(true)
    expect(isArbitraryValue('[not-an-arbitrary-value?]')).toBe(true)
    expect(isArbitraryValue('[auto,auto,minmax(0,1fr),calc(100vw-50%)]')).toBe(true)

    expect(isArbitraryValue('[]')).toBe(false)
    expect(isArbitraryValue('[1')).toBe(false)
    expect(isArbitraryValue('1]')).toBe(false)
    expect(isArbitraryValue('1')).toBe(false)
    expect(isArbitraryValue('one')).toBe(false)
    expect(isArbitraryValue('o[n]e')).toBe(false)
})

test('isArbitraryVariable', () => {
    expect(isArbitraryVariable('(1)')).toBe(true)
    expect(isArbitraryVariable('(bla)')).toBe(true)
    expect(isArbitraryVariable('(not-an-arbitrary-value?)')).toBe(true)
    expect(isArbitraryVariable('(--my-arbitrary-variable)')).toBe(true)
    expect(isArbitraryVariable('(label:--my-arbitrary-variable)')).toBe(true)

    expect(isArbitraryVariable('()')).toBe(false)
    expect(isArbitraryVariable('(1')).toBe(false)
    expect(isArbitraryVariable('1)')).toBe(false)
    expect(isArbitraryVariable('1')).toBe(false)
    expect(isArbitraryVariable('one')).toBe(false)
    expect(isArbitraryVariable('o(n)e')).toBe(false)
})

test('isArbitraryVariableFamilyName', () => {
    expect(isArbitraryVariableFamilyName('(family-name:test)')).toBe(true)

    expect(isArbitraryVariableFamilyName('(other:test)')).toBe(false)
    expect(isArbitraryVariableFamilyName('(test)')).toBe(false)
    expect(isArbitraryVariableFamilyName('family-name:test')).toBe(false)
})

test('isArbitraryVariableImage', () => {
    expect(isArbitraryVariableImage('(image:test)')).toBe(true)
    expect(isArbitraryVariableImage('(url:test)')).toBe(true)

    expect(isArbitraryVariableImage('(other:test)')).toBe(false)
    expect(isArbitraryVariableImage('(test)')).toBe(false)
    expect(isArbitraryVariableImage('image:test')).toBe(false)
})

test('isArbitraryVariableLength', () => {
    expect(isArbitraryVariableLength('(length:test)')).toBe(true)

    expect(isArbitraryVariableLength('(other:test)')).toBe(false)
    expect(isArbitraryVariableLength('(test)')).toBe(false)
    expect(isArbitraryVariableLength('length:test')).toBe(false)
})

test('isArbitraryVariableFontSize', () => {
    expect(isArbitraryVariableFontSize('(length:test)')).toBe(true)
    expect(isArbitraryVariableFontSize('(size:test)')).toBe(true)
    expect(isArbitraryVariableFontSize('(percentage:test)')).toBe(true)
    expect(isArbitraryVariableFontSize('(absolute-size:test)')).toBe(true)
    expect(isArbitraryVariableFontSize('(relative-size:test)')).toBe(true)

    expect(isArbitraryVariableFontSize('(color:test)')).toBe(false)
    expect(isArbitraryVariableFontSize('(test)')).toBe(false)
    expect(isArbitraryVariableFontSize('length:test')).toBe(false)
})

test('isArbitraryVariablePosition', () => {
    expect(isArbitraryVariablePosition('(position:test)')).toBe(true)

    expect(isArbitraryVariablePosition('(other:test)')).toBe(false)
    expect(isArbitraryVariablePosition('(test)')).toBe(false)
    expect(isArbitraryVariablePosition('position:test')).toBe(false)
    expect(isArbitraryVariablePosition('percentage:test')).toBe(false)
})

test('isArbitraryVariableMaskPosition', () => {
    expect(isArbitraryVariableMaskPosition('(--position)')).toBe(true)
    expect(isArbitraryVariableMaskPosition('(length:--position)')).toBe(true)
    expect(isArbitraryVariableMaskPosition('(number:--position)')).toBe(true)
    expect(isArbitraryVariableMaskPosition('(angle:--position)')).toBe(true)
    expect(isArbitraryVariableMaskPosition('(position:--position)')).toBe(true)
    expect(isArbitraryVariableMaskPosition('(color:--color)')).toBe(false)
    expect(isArbitraryVariableMaskPosition('[var(--position)]')).toBe(false)
    expect(isArbitraryVariableMaskPosition('--position')).toBe(false)
})

test('isArbitraryVariableShadow', () => {
    expect(isArbitraryVariableShadow('(shadow:test)')).toBe(true)
    expect(isArbitraryVariableShadow('(test)')).toBe(true)

    expect(isArbitraryVariableShadow('(other:test)')).toBe(false)
    expect(isArbitraryVariableShadow('shadow:test')).toBe(false)
})

test('isArbitraryVariableSize', () => {
    expect(isArbitraryVariableSize('(size:test)')).toBe(true)
    expect(isArbitraryVariableSize('(length:test)')).toBe(true)

    expect(isArbitraryVariableSize('(other:test)')).toBe(false)
    expect(isArbitraryVariableSize('(test)')).toBe(false)
    expect(isArbitraryVariableSize('size:test')).toBe(false)
    expect(isArbitraryVariableSize('(percentage:test)')).toBe(false)
})

test('isArbitraryVariableWeight', () => {
    expect(isArbitraryVariableWeight('(weight:test)')).toBe(true)
    expect(isArbitraryVariableWeight('(number:test)')).toBe(true)
    expect(isArbitraryVariableWeight('(--my-weight)')).toBe(true)

    expect(isArbitraryVariableWeight('(other:test)')).toBe(false)
    expect(isArbitraryVariableWeight('weight:test')).toBe(false)
    expect(isArbitraryVariableWeight('[weight:test]')).toBe(false)
})

test('isFraction', () => {
    expect(isFraction('1/2')).toBe(true)
    expect(isFraction('123/209')).toBe(true)
    expect(isFraction('1')).toBe(false)
    expect(isFraction('1/2/3')).toBe(false)
    expect(isFraction('[1/2]')).toBe(false)
})

test('isInteger', () => {
    expect(isInteger('1')).toBe(true)
    expect(isInteger('123')).toBe(true)
    expect(isInteger('8312')).toBe(true)

    expect(isInteger('[8312]')).toBe(false)
    expect(isInteger('[2]')).toBe(false)
    expect(isInteger('[8312px]')).toBe(false)
    expect(isInteger('[8312%]')).toBe(false)
    expect(isInteger('[8312rem]')).toBe(false)
    expect(isInteger('8312.2')).toBe(false)
    expect(isInteger('1.2')).toBe(false)
    expect(isInteger('one')).toBe(false)
    expect(isInteger('1/2')).toBe(false)
    expect(isInteger('1%')).toBe(false)
    expect(isInteger('1px')).toBe(false)
})

test('isNumber', () => {
    expect(isNumber('1')).toBe(true)
    expect(isNumber('123')).toBe(true)
    expect(isNumber('8312')).toBe(true)
    expect(isNumber('8312.2')).toBe(true)
    expect(isNumber('1.2')).toBe(true)

    expect(isNumber('[8312]')).toBe(false)
    expect(isNumber('[2]')).toBe(false)
    expect(isNumber('[8312px]')).toBe(false)
    expect(isNumber('[8312%]')).toBe(false)
    expect(isNumber('[8312rem]')).toBe(false)
    expect(isNumber('one')).toBe(false)
    expect(isNumber('1/2')).toBe(false)
    expect(isNumber('1%')).toBe(false)
    expect(isNumber('1px')).toBe(false)
})

test('isPercent', () => {
    expect(isPercent('1%')).toBe(true)
    expect(isPercent('100.001%')).toBe(true)
    expect(isPercent('.01%')).toBe(true)
    expect(isPercent('0%')).toBe(true)

    expect(isPercent('0')).toBe(false)
    expect(isPercent('one%')).toBe(false)
})

test('isTshirtSize', () => {
    expect(isTshirtSize('xs')).toBe(true)
    expect(isTshirtSize('sm')).toBe(true)
    expect(isTshirtSize('md')).toBe(true)
    expect(isTshirtSize('lg')).toBe(true)
    expect(isTshirtSize('xl')).toBe(true)
    expect(isTshirtSize('2xl')).toBe(true)
    expect(isTshirtSize('2.5xl')).toBe(true)
    expect(isTshirtSize('10xl')).toBe(true)
    expect(isTshirtSize('2xs')).toBe(true)
    expect(isTshirtSize('2lg')).toBe(true)

    expect(isTshirtSize('')).toBe(false)
    expect(isTshirtSize('hello')).toBe(false)
    expect(isTshirtSize('1')).toBe(false)
    expect(isTshirtSize('xl3')).toBe(false)
    expect(isTshirtSize('2xl3')).toBe(false)
    expect(isTshirtSize('-xl')).toBe(false)
    expect(isTshirtSize('[sm]')).toBe(false)
})
