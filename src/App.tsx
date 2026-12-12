import { useRef, useState } from 'react'
import { SiteHeader } from './components'
import type { SchematicEditorHandle } from './editor'
import type { CompetitionWorkbenchHandle } from './competition-ui/CompetitionWorkbench'
import type { ToolTransfer } from './competition'
import type { SignalWorkbenchHandle } from './signal-ui/SignalWorkbench'
import { DEFAULT_GENERATOR } from './signal/numerics'
import type { CapstoneWorkbenchHandle } from './capstone-ui/CapstoneWorkbench'
import { tabs, useWorkspace } from './useWorkspace'
import { version as appVersion } from '../package.json'
import { LessonWorkspace } from './LessonWorkspace'

export default function App() {
  const competitionRef = useRef<CompetitionWorkbenchHandle>(null), signalRef = useRef<SignalWorkbenchHandle>(null)
  const [competitionContext, setCompetitionContext] = useState<{ projectId: string; experimentId: string; title: string } | null>(null)
  async function transferToCompetition(transfer: ToolTransfer): Promise<boolean> { const accepted = await competitionRef.current?.receive(transfer) ?? false; void setWorkspace('competition'); return accepted }
  const { workspace, setWorkspace, tools, pending, error } = useWorkspace()
  const { editor: SchematicEditor, signal: SignalWorkbench, atlas: CircuitAtlas,
    competition: CompetitionWorkbench, capstone: CapstoneWorkbench } = tools
  const editorRef = useRef<SchematicEditorHandle>(null)
  const capstoneRef = useRef<CapstoneWorkbenchHandle>(null)
  const [capstoneEditing, setCapstoneEditing] = useState(false)
  return <div className="app-shell">
    <a className="skip-link" href="#main-content">跳转到主要内容</a>
    <SiteHeader />
    <main id="main-content" className="shell">
      <nav className="workspace-tabs" aria-label="实验工作区">
        {(Object.keys(tabs) as (keyof typeof tabs)[]).map(key =>
          <button key={key} aria-pressed={workspace === key} onClick={() => void setWorkspace(key)}>{tabs[key]}</button>
        )}
      </nav>
      {pending && <p role="status">正在加载{tabs[pending]}…</p>}
      {error && <p role="alert">{error}</p>}
      {CapstoneWorkbench && <div className="workspace-panel" hidden={workspace !== 'capstone'}><CapstoneWorkbench onOpenSignal={async document => { const ok = await signalRef.current!.openDocument(document, undefined, 'inspect'); if (ok) void setWorkspace('signal'); return ok }} onReturnCompetition={competitionContext ? document => transferToCompetition({ kind: 'snapshot', document }) : undefined} ref={capstoneRef} onOpen={(document, mode) => { const ok = editorRef.current?.openDocument(document, mode) ?? false; if (ok) { setCapstoneEditing(mode === undefined); setCompetitionContext(null); void setWorkspace('editor') } return ok }} onNavigate={next => { setCapstoneEditing(false); void setWorkspace(next) }} /></div>}
      {competitionContext && ['editor', 'signal'].includes(workspace) && <p className="muted">当前关联目标：{competitionContext.title}。结果需在工具中显式关联后保存到电赛工程。</p>}
      {CompetitionWorkbench && <div className="workspace-panel" hidden={workspace !== 'competition'}><CompetitionWorkbench ref={competitionRef} onContext={setCompetitionContext} onOpenTool={async (document, kind) => { if (kind === 'capstone') { const ok = await capstoneRef.current!.receive(document); if (ok) void setWorkspace('capstone'); return ok } if (kind === 'atlas') { void setWorkspace('atlas'); return true } const opened = kind === 'signal' ? await signalRef.current!.openDocument(document, { ...DEFAULT_GENERATOR, frequencyHz: 20000, amplitude: .1, sampleRateHz: 256000, count: 4096 }) : editorRef.current!.openDocument(document, kind); if (opened) void setWorkspace(kind === 'signal' ? 'signal' : 'editor'); return opened }} /></div>}
      {SchematicEditor && <div className="workspace-panel" hidden={workspace !== 'editor'}><SchematicEditor ref={editorRef} onOpenSignal={async document => { const opened = await signalRef.current!.openDocument(document, undefined, 'inspect'); if (opened) { void setWorkspace('signal') } return opened }} onWaveformCapture={competitionContext ? (document, datasetId, channelId) => transferToCompetition({ kind: 'signal', document, datasetId, channelId }) : undefined} onSourceRevision={(id, revision) => competitionRef.current?.sourceChanged(id, revision)} onCapture={competitionContext ? (document, analysis) => transferToCompetition({ kind: 'analysis', document, analysis }) : undefined} syncLabel={capstoneEditing ? '回传当前工程到综合实验' : '回传当前工程到电赛'} onSync={capstoneEditing ? async document => { const ok = await capstoneRef.current!.receive(document); if (ok) void setWorkspace('capstone'); return ok } : competitionContext ? document => transferToCompetition({ kind: 'snapshot', document }) : undefined} /></div>}
      {CircuitAtlas && <div className="workspace-panel" hidden={workspace !== 'atlas'}><CircuitAtlas onOpen={(project, mode) => { const opened = editorRef.current?.openTemplate(project, mode) ?? false; if (opened) { void setWorkspace('editor'); if (project.id !== competitionContext?.projectId) setCompetitionContext(null) } return opened }} /></div>}
      {SignalWorkbench && <div className="workspace-panel" hidden={workspace !== 'signal'}><SignalWorkbench ref={signalRef} onCapture={competitionContext ? (document, datasetId, channelId) => transferToCompetition({ kind: 'signal', document, datasetId, channelId }) : undefined} /></div>}
      <div className="workspace-panel" hidden={workspace !== 'v1'}>
        <LessonWorkspace />
      </div>
    </main><footer className="site-footer"><div className="shell footer-inner"><p>位置不决定电气连接 · 工程计算与呈现分离</p><span aria-label="应用版本">STRAY Electronics Lab · v{appVersion}</span></div></footer>
  </div>
}
