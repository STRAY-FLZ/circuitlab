import { useRef, useState } from 'react'

export const tabs = {
  v1: '等效变换与课程',
  editor: '原理图编辑器',
  signal: '信号实验室',
  atlas: '典型电路图谱',
  competition: '电子设计竞赛',
  capstone: 'V3综合实验',
} as const

type Workspace = keyof typeof tabs

// Mount the receiving tools before enabling a workspace's cross-tool actions.
async function loadTools(next: Workspace) {
  const [signal, editor, atlas, competition, capstone] = await Promise.all([
    import('./signal-ui'),
    next !== 'signal' && import('./editor'),
    next === 'atlas' && import('./atlas-ui'),
    next === 'competition' && import('./competition-ui/CompetitionWorkbench'),
    (next === 'capstone' || next === 'competition') && import('./capstone-ui/CapstoneWorkbench'),
  ])
  return {
    signal: signal.SignalWorkbench,
    ...(editor && { editor: editor.SchematicEditor }),
    ...(atlas && { atlas: atlas.CircuitAtlas }),
    ...(competition && { competition: competition.CompetitionWorkbench }),
    ...(capstone && { capstone: capstone.CapstoneWorkbench }),
  }
}

type Tools = Partial<Awaited<ReturnType<typeof loadTools>>>

export function useWorkspace() {
  const [workspace, select] = useState<Workspace>('v1')
  const [tools, setTools] = useState<Tools>({})
  const [pending, setPending] = useState<Workspace | null>(null)
  const [error, setError] = useState('')
  const request = useRef(0)

  async function setWorkspace(next: Workspace) {
    const id = ++request.current
    setError('')
    if (next !== 'v1' && !tools[next]) {
      setPending(next)
      try {
        const loaded = await loadTools(next)
        if (id !== request.current) return
        setTools(current => ({ ...current, ...loaded }))
      } catch {
        if (id !== request.current) return
        setPending(null)
        setError(tabs[next] + '加载失败，请检查网络后重新选择。')
        return
      }
    }
    setPending(null)
    select(next)
  }

  return { workspace, setWorkspace, tools, pending, error }
}
