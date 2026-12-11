import { afterEach, describe, expect, it, vi } from 'vitest'

const chatId = '00000000-0000-0000-0000-000000000001'
let gizmoFails = false

function reply(body: unknown, ok = true, statusText = 'OK'): Response {
    return {
        ok,
        statusText,
        headers: { get: () => null },
        json: async () => body,
    } as unknown as Response
}

const fetchMock = vi.fn(async (url: string) => {
    const target = String(url)
    if (target.includes('/api/auth/session')) return reply({ accessToken: 'token' })
    if (target.includes('/accounts/check/')) return reply({ accounts: {} })
    if (target.includes('/gizmos/g-p-9')) {
        return gizmoFails
            ? reply({}, false, 'Not Found')
            : reply({ gizmo: { id: 'g-p-9', display: { name: 'Research', description: '' } } })
    }
    throw new Error(`unexpected fetch: ${target}`)
})

// The userscript client touches `document` and constants read `location` at import time.
vi.mock('vite-plugin-monkey/dist/client', () => ({ unsafeWindow: {} }))
vi.stubGlobal('location', new URL(`/g/g-p-9/c/${chatId}`, 'https://chatgpt.com'))
vi.stubGlobal('document', { cookie: '', documentElement: { lang: 'en' }, title: 'ChatGPT' })
vi.stubGlobal('fetch', fetchMock)

const { getCurrentProjectContext } = await import('../src/api')

function setPath(path: string) {
    vi.stubGlobal('location', new URL(path, 'https://chatgpt.com'))
}

afterEach(() => {
    gizmoFails = false
    fetchMock.mockClear()
    vi.restoreAllMocks()
})

describe('getCurrentProjectContext', () => {
    it('resolves the project of the currently open conversation from its URL', async () => {
        setPath(`/g/g-p-9/c/${chatId}`)

        await expect(getCurrentProjectContext()).resolves.toEqual({
            projectId: 'g-p-9',
            projectName: 'Research',
        })
    })

    it('returns null outside a project conversation without fetching the project', async () => {
        setPath(`/c/${chatId}`)

        await expect(getCurrentProjectContext()).resolves.toBeNull()
        expect(fetchMock.mock.calls.some(([url]) => String(url).includes('/gizmos/g-p-9'))).toBe(false)
    })

    it('falls back to the project id as the name when the detail request fails', async () => {
        const error = vi.spyOn(console, 'error').mockImplementation(() => {})
        setPath(`/g/g-p-9/c/${chatId}`)
        gizmoFails = true

        await expect(getCurrentProjectContext()).resolves.toEqual({
            projectId: 'g-p-9',
            projectName: 'g-p-9',
        })
        expect(error).toHaveBeenCalledWith('Failed to fetch project context:', expect.any(Error))
    })
})
