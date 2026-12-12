import { useCallback, useMemo, useState } from 'react';
import {
  addEdge,
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  useEdgesState,
  useNodesState,
  type Connection,
  type Node,
} from '@xyflow/react';
import {
  INITIAL_SAMPLE_EDGES,
  INITIAL_SAMPLE_NODES,
  PALETTE_ITEMS,
} from './sampleFlow';

/**
 * 4ペイン学習IDE型エディタ画面（フェーズ1最小骨格）
 * - 左: ノードパレット（JIS標準6種＋メモ）
 * - 中央: React Flow キャンバス（ドラッグ・接続・ズーム・選択が可能）
 * - 右: ノード編集（フォーム⇔式切替予定枠）＆変数ウォッチ予定枠
 * - 下: 実行制御バー＆入出力コンソール予定枠
 */
export function EditorPage() {
  const [nodes, , onNodesChange] = useNodesState(INITIAL_SAMPLE_NODES);
  const [edges, setEdges, onEdgesChange] = useEdgesState(INITIAL_SAMPLE_EDGES);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(
    'sample-process',
  );

  const onConnect = useCallback(
    (connection: Connection) => {
      setEdges((eds) => addEdge(connection, eds));
    },
    [setEdges],
  );

  const onNodeClick = useCallback((_event: unknown, node: Node) => {
    setSelectedNodeId(node.id);
  }, []);

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) ?? null,
    [nodes, selectedNodeId],
  );

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-[var(--color-surface)] text-[var(--color-text)]">
      {/* 上部ヘッダー */}
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-panel)] px-4">
        <div className="flex items-center gap-3">
          <a
            href="/"
            className="flex items-center gap-2 font-bold text-[var(--color-text)] hover:opacity-80"
          >
            <span className="inline-flex h-6 w-6 items-center justify-center rounded bg-[var(--color-accent)] text-xs font-bold text-white">
              Fl
            </span>
            <span>Fl-exe</span>
          </a>
          <span className="text-xs text-[var(--color-muted)]">
            サンプル: 最小フローチャート（Phase 1 骨格）
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled
            title="フェーズ2で実行エンジンと接続予定"
            className="cursor-not-allowed rounded-md bg-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-500"
          >
            ▶ 実行（Phase 2）
          </button>
          <button
            type="button"
            disabled
            title="フェーズ2で実行エンジンと接続予定"
            className="cursor-not-allowed rounded-md border border-[var(--color-border)] bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-400"
          >
            ⏭ 1ステップ
          </button>
        </div>
      </header>

      {/* メイン領域（左・中央・右ペイン） */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* 左ペイン: ノードパレット */}
        <aside className="w-60 shrink-0 overflow-y-auto border-r border-[var(--color-border)] bg-[var(--color-panel)] p-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--color-muted)]">
            ノードパレット（7種）
          </h2>
          <p className="mt-1 text-[11px] text-[var(--color-muted)]">
            フェーズ2でドラッグ＆ドロップ配置を実装予定
          </p>
          <ul className="mt-3 space-y-2">
            {PALETTE_ITEMS.map((item) => (
              <li
                key={item.type}
                className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold">{item.label}</span>
                  <span
                    className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${item.badgeClass}`}
                  >
                    {item.shapeHint}
                  </span>
                </div>
                <p className="mt-1 text-[11px] leading-snug text-[var(--color-muted)]">
                  {item.description}
                </p>
              </li>
            ))}
          </ul>
        </aside>

        {/* 中央ペイン: React Flow キャンバス */}
        <main className="relative flex-1 min-h-0 min-w-0">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={onNodeClick}
            fitView
          >
            <Background gap={16} size={1} color="#cbd5e1" />
            <Controls />
            <MiniMap zoomable pannable />
          </ReactFlow>
        </main>

        {/* 右ペイン: ノードプロパティ & 変数ウォッチ */}
        <aside className="w-72 shrink-0 flex flex-col overflow-y-auto border-l border-[var(--color-border)] bg-[var(--color-panel)] p-3">
          <section>
            <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--color-muted)]">
              選択ノード編集
            </h2>
            {selectedNode ? (
              <div className="mt-2 space-y-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-3 text-xs">
                <div>
                  <span className="text-[11px] text-[var(--color-muted)]">
                    ノードID:
                  </span>{' '}
                  <code className="font-mono">{selectedNode.id}</code>
                </div>
                <div>
                  <span className="text-[11px] text-[var(--color-muted)]">
                    種別:
                  </span>{' '}
                  <span className="font-semibold">
                    {String(selectedNode.data.flowType ?? 'unknown')}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-[var(--color-muted)]">
                    表示ラベル:
                  </span>
                  <div className="mt-1 rounded border border-[var(--color-border)] bg-white p-2 font-medium whitespace-pre-line">
                    {String(selectedNode.data.label ?? '')}
                  </div>
                </div>
                <p className="text-[11px] leading-relaxed text-[var(--color-muted)]">
                  {String(selectedNode.data.summary ?? '')}
                </p>
              </div>
            ) : (
              <p className="mt-2 text-xs text-[var(--color-muted)]">
                キャンバス上のノードをクリックすると詳細が表示されます。
              </p>
            )}
          </section>

          <section className="mt-6 border-t border-[var(--color-border)] pt-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--color-muted)]">
              変数ウォッチ（Phase 2）
            </h2>
            <p className="mt-2 rounded-lg border border-dashed border-[var(--color-border)] p-3 text-[11px] text-[var(--color-muted)]">
              ステップ実行中の変数と値がここにリアルタイム表示されます。
            </p>
          </section>
        </aside>
      </div>

      {/* 下ペイン: 入出力コンソール */}
      <footer className="h-32 shrink-0 flex flex-col border-t border-[var(--color-border)] bg-[var(--color-panel)] px-4 py-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--color-muted)]">
            入出力コンソール
          </h2>
          <span className="text-[11px] text-[var(--color-muted)]">
            状態: 待機中（Phase 1 最小キャンバス）
          </span>
        </div>
        <div className="mt-1.5 flex-1 overflow-y-auto rounded border border-[var(--color-border)] bg-slate-900 p-2 font-mono text-xs text-slate-200">
          <p className="text-slate-400">
            [system] Fl-exe Phase 1 骨格を起動しました。ノードのドラッグや接続を試せます。
          </p>
        </div>
      </footer>
    </div>
  );
}
