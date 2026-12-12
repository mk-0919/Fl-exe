import type { Edge, Node } from '@xyflow/react';
import type { FlowNodeType } from '../../engine';

/** エディタ上のノードパレット定義（JIS標準6種＋メモ1種） */
export interface PaletteItem {
  type: FlowNodeType;
  label: string;
  shapeHint: string;
  description: string;
  badgeClass: string;
}

export const PALETTE_ITEMS: PaletteItem[] = [
  {
    type: 'start',
    label: '開始',
    shapeHint: '角丸長方形（JIS）',
    description: 'フローの開始地点（1つのみ配置）',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  {
    type: 'end',
    label: '終了',
    shapeHint: '角丸長方形（JIS）',
    description: 'フローの終了地点',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  {
    type: 'process',
    label: '処理',
    shapeHint: '長方形（JIS）',
    description: '変数への代入や四則・剰余計算',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  {
    type: 'decision',
    label: '条件分岐',
    shapeHint: 'ひし形（JIS）',
    description: '条件に応じた Yes / No の分岐',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  {
    type: 'input',
    label: '入力',
    shapeHint: '平行四辺形（JIS）',
    description: 'ユーザーからの値入力',
    badgeClass: 'bg-violet-50 text-violet-700 border-violet-200',
  },
  {
    type: 'output',
    label: '出力',
    shapeHint: '平行四辺形（JIS）',
    description: 'コンソールへの結果表示',
    badgeClass: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  },
  {
    type: 'memo',
    label: 'メモ（非実行）',
    shapeHint: '付箋カード',
    description: '実行に影響しない注釈・学習メモ',
    badgeClass: 'bg-yellow-50 text-yellow-800 border-yellow-300',
  },
];

/** フェーズ1の最小キャンバスに表示するサンプルノード（開始 -> 処理 -> 終了 ＋ メモ） */
export const INITIAL_SAMPLE_NODES: Node[] = [
  {
    id: 'sample-start',
    position: { x: 180, y: 40 },
    data: {
      label: '開始',
      flowType: 'start',
      summary: '実行の開始地点',
    },
    style: {
      borderRadius: 9999,
      border: '2px solid #059669',
      background: '#ecfdf5',
      color: '#065f46',
      fontWeight: 600,
      width: 160,
      textAlign: 'center',
    },
  },
  {
    id: 'sample-process',
    position: { x: 160, y: 150 },
    data: {
      label: '処理: x = x + 1',
      flowType: 'process',
      summary: '代入・計算（フォーム / 式切替予定）',
    },
    style: {
      borderRadius: 6,
      border: '2px solid #2563eb',
      background: '#eff6ff',
      color: '#1e3a8a',
      fontWeight: 600,
      width: 200,
      textAlign: 'center',
    },
  },
  {
    id: 'sample-end',
    position: { x: 180, y: 260 },
    data: {
      label: '終了',
      flowType: 'end',
      summary: '実行の終了地点',
    },
    style: {
      borderRadius: 9999,
      border: '2px solid #e11d48',
      background: '#fff1f2',
      color: '#9f1239',
      fontWeight: 600,
      width: 160,
      textAlign: 'center',
    },
  },
  {
    id: 'sample-memo',
    position: { x: 430, y: 125 },
    data: {
      label: 'メモ: x に 1 を足す例\n（実行には影響しません）',
      flowType: 'memo',
      summary: '学習用の注釈・解説カード',
    },
    style: {
      borderRadius: 8,
      border: '1px dashed #eab308',
      background: '#fefce8',
      color: '#854d0e',
      width: 220,
      whiteSpace: 'pre-line',
      fontSize: 13,
    },
  },
];

/** サンプルエッジ */
export const INITIAL_SAMPLE_EDGES: Edge[] = [
  {
    id: 'e-start-process',
    source: 'sample-start',
    target: 'sample-process',
    animated: false,
  },
  {
    id: 'e-process-end',
    source: 'sample-process',
    target: 'sample-end',
    animated: false,
  },
];
