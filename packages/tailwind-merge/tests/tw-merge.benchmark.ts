import { afterAll, type Bench, test } from 'vitest'

import { extendTailwindMerge } from '../src'

import testDataCollection from './tw-merge-benchmark-data.json'

// Create a long class list with many conflicts (padding, margin, width, height, etc.)
const ultraLongClassList: string[] = []
for (let i = 0; i < 200; i++) {
    // Add padding classes that conflict
    ultraLongClassList.push(`p-${i % 20}`, `px-${i % 20}`, `py-${i % 20}`)
    // Add margin classes that conflict
    ultraLongClassList.push(`m-${i % 20}`, `mx-${i % 20}`, `my-${i % 20}`)
    // Add width/height classes that conflict
    ultraLongClassList.push(`w-${i % 20}`, `h-${i % 20}`)
    // Add some non-conflicting classes
    ultraLongClassList.push(`text-${i % 10}`, `bg-${i % 10}`)
    // Add some with modifiers
    if (i % 10 === 0) {
        ultraLongClassList.push(`hover:p-${i % 20}`, `focus:m-${i % 20}`)
    }
}

// All benchmarks run in one test named `twMerge` without a surrounding `describe`. CodSpeed identifies a benchmark by its file, test names and benchmark name, so this keeps the IDs the benchmarks had before Vitest 5 (`tw-merge.benchmark.ts::twMerge::init`), and with them their performance history.
// eslint-disable-next-line vitest/expect-expect -- A benchmark has nothing to assert.
test('twMerge', async ({ bench }) => {
    await benchWithMemory(bench, 'init', () => {
        const twMerge = extendTailwindMerge({})

        twMerge()
    })

    await benchWithMemory(bench, 'simple', () => {
        const twMerge = extendTailwindMerge({})

        twMerge('flex mx-10 px-10', 'mr-5 pr-5')
    })

    await benchWithMemory(bench, 'heavy', () => {
        const twMerge = extendTailwindMerge({})

        twMerge(
            'font-medium text-sm leading-16',
            'group/button relative isolate items-center justify-center overflow-hidden rounded-md outline-none transition [-webkit-app-region:no-drag] focus-visible:ring focus-visible:ring-primary',
            'inline-flex',
            'bg-primary-50 ring ring-primary-200',
            'text-primary dark:text-primary-900 hover:bg-primary-100',
            false,
            'font-medium text-sm leading-16 gap-4 px-6 py-4',
            null,
            'p-0 size-24',
            null,
        )
    })

    await benchWithMemory(bench, 'collection with cache', () => {
        const twMerge = extendTailwindMerge({})

        for (let index = 0; index < testDataCollection.length; ++index) {
            twMerge(...(testDataCollection[index] as TestDataItem))
        }
    })

    await benchWithMemory(bench, 'collection without cache', () => {
        const twMerge = extendTailwindMerge({ cacheSize: 0 })

        for (let index = 0; index < testDataCollection.length; ++index) {
            twMerge(...(testDataCollection[index] as TestDataItem))
        }
    })

    await benchWithMemory(bench, 'ultra long class list with many conflicts without cache', () => {
        const twMerge = extendTailwindMerge({ cacheSize: 0 })

        twMerge(...ultraLongClassList)
    })

    await benchWithMemory(bench, 'ultra long class list with many conflicts with cache', () => {
        const twMerge = extendTailwindMerge({})

        twMerge(...ultraLongClassList)
    })
})

afterAll(() => {
    const lines: string[] = ['\nMemory Usage Summary:']
    for (const [benchName, benchData] of memoryData.entries()) {
        const memoryDelta = benchData.after.heapUsed - benchData.before.heapUsed
        lines.push(`  ${benchName}: ${formatBytes(memoryDelta)} heap`)
        if (benchName.includes('collection')) {
            lines.push(`    Total footprint: ${formatBytes(benchData.after.rss)}`)
            lines.push(`    Operations: ${testDataCollection.length}`)
        }
    }
    // eslint-disable-next-line no-console -- This is a summary that will be printed to the console.
    console.log(lines.join('\n'))
})

/**
 * Benchmarks `fn` with Vitest's `bench` fixture and records its memory usage for the summary printed after all benchmarks.
 */
function benchWithMemory(bench: Bench, name: string, fn: () => void) {
    let iterationBefore: MemoryStats | null = null
    let peakMemoryDelta = 0

    return bench(
        name,
        {
            // Runs once before the warmup and once before the measured iterations, like the `setup` hook of earlier Vitest versions. It has to be synchronous: for synchronous benchmarks the CodSpeed plugin calls it without awaiting it, so an async hook would record the baseline only after the measured runs.
            beforeAll: () => {
                // Memory measurement strategy: Force GC twice to establish a clean baseline. The first GC collects garbage from previous benchmark runs, and the second ensures we're at a stable, minimal memory state before taking the baseline measurement. This prevents interference from lingering allocations between benchmarks.
                forceGarbageCollection()
                forceGarbageCollection()

                const currentMemory = getMemoryUsage()

                if (!memoryData.has(name)) {
                    iterationBefore = currentMemory
                    memoryData.set(name, {
                        before: iterationBefore,
                        after: iterationBefore,
                    })
                }
            },
            afterAll: forceGarbageCollection,
        },
        () => {
            const beforeExecution = getMemoryUsage()
            fn()
            const afterExecution = getMemoryUsage()

            const data = memoryData.get(name)
            if (data && iterationBefore) {
                const executionDelta = afterExecution.heapUsed - beforeExecution.heapUsed
                if (executionDelta > peakMemoryDelta) {
                    peakMemoryDelta = executionDelta
                    data.after = {
                        ...afterExecution,
                        heapUsed: iterationBefore.heapUsed + peakMemoryDelta,
                    }
                }
            }
        },
    ).run()
}

type TestDataItem = Exclude<(typeof testDataCollection)[number][number], true>[]

interface MemoryStats {
    heapUsed: number
    heapTotal: number
    external: number
    rss: number
}

function getMemoryUsage(): MemoryStats {
    const usage = process.memoryUsage()
    return {
        heapUsed: usage.heapUsed,
        heapTotal: usage.heapTotal,
        external: usage.external,
        rss: usage.rss,
    }
}

function formatBytes(bytes: number): string {
    if (bytes === 0 || !Number.isFinite(bytes)) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(Math.abs(bytes)) / Math.log(k))
    return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`
}

/**
 * Forces garbage collection if available (requires Node.js --expose-gc flag).
 * Used to establish clean memory baselines for accurate memory measurements.
 */
function forceGarbageCollection(): void {
    if (typeof globalThis.gc === 'function') {
        globalThis.gc()
    } else {
        // eslint-disable-next-line no-console -- This is a warning that will be printed to the console if garbage collection is not exposed.
        console.warn(
            'Garbage collection not exposed. Run with --expose-gc for accurate memory measurements.',
        )
    }
}

const memoryData = new Map<string, { before: MemoryStats; after: MemoryStats }>()
