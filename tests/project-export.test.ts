import JSZip from 'jszip'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ApiConversationWithId } from '../src/api'

const downloadFile = vi.hoisted(() => vi.fn())
const storageMap = vi.hoisted(() => new Map<string, unknown>())
const singleMocks = vi.hoisted(() => ({
    fetchConversation: vi.fn(),
    getCurrentChatId: vi.fn(async () => 'chat-id'),
    getCurrentProjectContext: vi.fn(async (): Promise<{ projectId: string, projectName: string } | null> => null),
}))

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

vi.mock('../src/i18n', () => ({ default: { t: (key: string) => key } }))
vi.mock('../src/page', () => ({ getUserAvatar: async () => '', checkIfConversationStarted: () => true }))
vi.mock('../src/temporaryChat', () => ({ checkIfTemporaryChatIsExportable: () => true }))
vi.mock('../src/utils/storage', () => ({
    ScriptStorage: {
        get: (key: string) => storageMap.get(key) ?? null,
        set: (key: string, val: unknown) => storageMap.set(key, val),
    },
}))
vi.mock('../src/utils/utils', async importOriginal => ({
    ...await importOriginal<typeof import('../src/utils/utils')>(),
    getColorScheme: () => 'light',
}))
vi.mock('../src/utils/download', async importOriginal => ({
    ...await importOriginal<typeof import('../src/utils/download')>(),
    downloadFile,
}))
vi.mock('../src/api', async importOriginal => ({
    ...await importOriginal<typeof import('../src/api')>(),
    fetchConversation: singleMocks.fetchConversation,
    getCurrentChatId: singleMocks.getCurrentChatId,
    getCurrentProjectContext: singleMocks.getCurrentProjectContext,
    withImageAssets: async (conversation: unknown) => conversation,
}))

const { buildJsonBatchFileName, buildZipFileName, getFileNameWithFormat, normalizeProjectName } = await import('../src/utils/download')
const { exportAllToMarkdown, exportToMarkdown } = await import('../src/exporter/markdown')
const { exportAllToHtml } = await import('../src/exporter/html')

afterEach(() => {
    downloadFile.mockClear()
    storageMap.clear()
})

function conversation(messages: Array<{ role: string, content: unknown, metadata?: unknown, create_time?: number }>): ApiConversationWithId {
    const ids = messages.map((_, i) => `m${i}`)
    const mapping = Object.fromEntries(messages.map((message, i) => [ids[i], {
        id: ids[i],
        parent: ids[i - 1] ?? null,
        children: ids[i + 1] ? [ids[i + 1]] : [],
        message: { id: ids[i], author: { role: message.role }, recipient: 'all', content: message.content, metadata: message.metadata ?? {}, create_time: message.create_time },
    }]))
    return {
        id: 'chat-id',
        title: 'Chat',
        create_time: 1,
        update_time: 2,
        current_node: ids[ids.length - 1],
        mapping,
    } as unknown as ApiConversationWithId
}

async function exportMarkdownFile(
    format: string,
    conv: ApiConversationWithId,
    metaList?: Array<{ name: string, value: string }>,
    projectName?: string,
    projectId?: string,
): Promise<{ name: string, content: string }> {
    downloadFile.mockClear()
    await exportAllToMarkdown(format, [conv], metaList, projectName, undefined, undefined, undefined, projectId)
    const [, , blob] = downloadFile.mock.calls[0]
    const zip = await JSZip.loadAsync(await blob.arrayBuffer())
    const file = Object.values(zip.files)[0]
    return { name: file.name, content: await file.async('string') }
}

async function exportHtmlContent(conv: ApiConversationWithId): Promise<string> {
    downloadFile.mockClear()
    await exportAllToHtml('{title}', [conv])
    const [, , blob] = downloadFile.mock.calls[0]
    const zip = await JSZip.loadAsync(await blob.arrayBuffer())
    return Object.values(zip.files)[0].async('string')
}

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

describe('getFileNameWithFormat project variables', () => {
    it('expands project id and name', () => {
        expect(getFileNameWithFormat('{project_id}-{project_name}', 'md', {
            title: 'Title',
            projectId: 'g-p-1',
            projectName: 'My Project',
        })).toBe('g-p-1-My Project.md')
    })

    it('defaults to no-project', () => {
        expect(getFileNameWithFormat('{project_name}', 'md', { title: 'Title' })).toBe('no-project.md')
    })

    it('inserts project values verbatim', () => {
        expect(getFileNameWithFormat('P-{project_name}-{title}', 'md', {
            title: 'Title',
            projectName: 'Cost $&',
        })).toBe('P-Cost $&-Title.md')
    })
})

describe('exportAllToMarkdown project context', () => {
    it('uses the project in the file name and metadata variables', async () => {
        const { name, content } = await exportMarkdownFile(
            '{project_name}-{title}',
            conversation([
                { role: 'user', content: { content_type: 'text', parts: ['Hello'] } },
                { role: 'assistant', content: { content_type: 'text', parts: ['Hi'] } },
            ]),
            [{ name: 'project', value: '{project_name} ({project_id})' }],
            'My Project',
            'g-p-123',
        )

        expect(name).toBe('My Project-Chat.md')
        expect(content).toContain('project: My Project (g-p-123)')
    })

    it('labels conversations exported without a project as no-project', async () => {
        const { name, content } = await exportMarkdownFile(
            '{project_name}-{title}',
            conversation([
                { role: 'user', content: { content_type: 'text', parts: ['Hello'] } },
            ]),
            [{ name: 'project', value: '{project_name}' }],
        )

        expect(name).toBe('no-project-Chat.md')
        expect(content).toContain('project: no-project')
    })
})

describe('exportToMarkdown project context', () => {
    function setupSingleExport(context: { projectId: string, projectName: string } | null) {
        singleMocks.fetchConversation.mockResolvedValue(conversation([
            { role: 'user', content: { content_type: 'text', parts: ['Hello'] } },
            { role: 'assistant', content: { content_type: 'text', parts: ['Hi'] } },
        ]))
        singleMocks.getCurrentProjectContext.mockResolvedValue(context)
    }

    it('uses the current project in the file name and metadata variables', async () => {
        setupSingleExport({ projectId: 'g-p-9', projectName: 'Research' })

        await exportToMarkdown('{project_name}-{title}', [{ name: 'project', value: '{project_name}' }])

        const [fileName, , content] = downloadFile.mock.calls[0]
        expect(fileName).toBe('Research-Chat.md')
        expect(content).toContain('project: Research')
    })

    it('falls back to no-project outside a project conversation', async () => {
        setupSingleExport(null)

        await exportToMarkdown('{project_name}-{title}', [{ name: 'project', value: '{project_name}' }])

        const [fileName, , content] = downloadFile.mock.calls[0]
        expect(fileName).toBe('no-project-Chat.md')
        expect(content).toContain('project: no-project')
    })
})

describe('per-message model slug in HTML exports', () => {
    it('exposes the message id and model slug and renders a visible label', async () => {
        const content = await exportHtmlContent(conversation([
            { role: 'user', content: { content_type: 'text', parts: ['Hello'] } },
            { role: 'assistant', content: { content_type: 'text', parts: ['Hi'] }, metadata: { model_slug: 'gpt-5-2' } },
        ]))

        expect(content).toContain('data-message-id="m1"')
        expect(content).toContain('data-model-slug="gpt-5-2"')
        expect(content).toContain('<div class="message-model-slug" title="model_slug">gpt-5-2</div>')
        expect(content.match(/class="message-model-slug"/g)).toHaveLength(1)
        expect(content).toContain('data-message-id="m0" data-model-slug=""')
    })

    it('escapes the model slug', async () => {
        const content = await exportHtmlContent(conversation([
            { role: 'assistant', content: { content_type: 'text', parts: ['Hi'] }, metadata: { model_slug: 'x"><script>alert(1)</script>' } },
        ]))

        expect(content).toContain('data-model-slug="x&quot;&gt;')
        expect(content).toContain('x&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;')
        expect(content).not.toContain('<script>alert(1)')
    })
})
