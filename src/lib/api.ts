import type { InstallMessage } from '@/lib/types'

export const API_BASE = import.meta.env.DEV ? 'http://localhost:8787' : import.meta.env.VITE_API_BASE ?? 'https://db.uac-soft.online'

export async function apiGet<T>(path: string, params?: Record<string, string>): Promise<T> {
  const url = new URL(path, API_BASE)
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (v) url.searchParams.set(k, v)
    }
  }
  const res = await fetch(url.toString())
  if (!res.ok) {
    throw new Error(`API ${res.status}: ${res.statusText}`)
  }
  return res.json()
}

// ---- Embedded detection ----

// React Router can remove the initial query flag; the frame remains embedded
// for the lifetime of this document, including outside Electron.
const initiallyEmbedded = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('embedded')

export function isEmbedded(): boolean {
  if (typeof window === 'undefined') return false
  if (initiallyEmbedded || new URLSearchParams(window.location.search).has('embedded')) return true
  if (typeof navigator !== 'undefined' && /\bElectron\b/.test(navigator.userAgent)) return true
  return false
}

// ---- Install handoff ----

export async function installProtocol(protocolJson: string, slug: string): Promise<void> {
  // Count the registry export before handing the protocol to the host app.
  await fetch(`${API_BASE}/api/protocols/${encodeURIComponent(slug)}/download`, { method: 'POST' })
  if (isEmbedded()) {
    const msg: InstallMessage = { type: 'uac-install', protocolUrl: protocolJson }
    window.parent.postMessage(msg, '*')
  } else {
    const blob = new Blob([protocolJson], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'protocol.json'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }
}
