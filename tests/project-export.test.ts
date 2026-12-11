import { describe, expect, it, vi } from 'vitest'

// The userscript client touches `document` and constants read `location` at import time.
vi.mock('vite-plugin-monkey/dist/client', () => ({ unsafeWindow: globalThis }))
vi.stubGlobal('location', { href: 'https://chatgpt.com/' })
vi.stubGlobal('document', {
    documentElement: {
        lang: 'en',
        getAttribute: () => 'light',
    },
    title: 'ChatGPT',
})

const { buildJsonBatchFileName, buildZipFileName, normalizeProjectName } = await import('../src/utils/download')

describe('normalizeProjectName', () => {
    it('keeps the project name readable, including non-ASCII names', () => {
        expect(normalizeProjectName('My Project')).toBe('My-Project')
        expect(normalizeProjectName('普通 项目')).toBe('普通-项目')
        expect(normalizeProjectName('  spaced  name  ')).toBe('spaced-name')
    })

    it('sanitizes characters that cannot be in a file name', () => {
        expect(normalizeProjectName('a/b:c*?')).toBe('abc')
        expect(normalizeProjectName('a~b')).toBe('a-b')
    })

    it('falls back when nothing usable remains', () => {
        expect(normalizeProjectName('   ')).toBe('project')
        expect(normalizeProjectName('---')).toBe('project')
    })
})

describe('batch file names', () => {
    it('labels batches exported without a project', () => {
        expect(buildZipFileName('markdown')).toBe('chatgpt-export-markdown-no-project.zip')
        expect(buildJsonBatchFileName()).toBe('chatgpt-export-no-project.json')
    })

    it('includes the project name in batch file names', () => {
        expect(buildZipFileName('markdown', 'My Project', { part: 2, total: 3 }))
            .toBe('chatgpt-export-markdown-project-My-Project-part-02-of-03.zip')
        expect(buildZipFileName('markdown', '普通 项目'))
            .toBe('chatgpt-export-markdown-project-普通-项目.zip')
        expect(buildJsonBatchFileName('My Project', { part: 1, total: 1 }))
            .toBe('chatgpt-export-project-My-Project.json')
    })
})
