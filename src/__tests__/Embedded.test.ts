import { afterEach, describe, expect, it, vi } from 'vitest'

afterEach(() => { window.history.replaceState({}, '', '/'); vi.unstubAllGlobals(); vi.restoreAllMocks(); vi.resetModules() })

describe('embedded registry context', () => {
  it('retains the initial iframe mode after internal navigation removes its query flag', async () => {
    window.history.replaceState({}, '', '/?embedded=1')
    vi.resetModules()
    const { isEmbedded } = await import('@/lib/api')
    expect(isEmbedded()).toBe(true)
    window.history.replaceState({}, '', '/protocols?sort=popular')
    expect(isEmbedded()).toBe(true)
  })

  it('hands a protocol to the parent app with the existing install payload', async () => {
    window.history.replaceState({}, '', '/?embedded=1')
    vi.resetModules()
    const { installProtocol } = await import('@/lib/api')
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    const post = vi.spyOn(window.parent, 'postMessage').mockImplementation(() => {})
    const protocol = JSON.stringify({ format: 'uac-modpack', game: { title: 'Test protocol' } })
    await installProtocol(protocol, 'test-protocol')
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('/api/protocols/test-protocol/download'), { method: 'POST' })
    expect(post).toHaveBeenCalledWith({ type: 'uac-install', protocolUrl: protocol }, '*')
  })
})
