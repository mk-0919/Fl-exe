/**
 * フローチャートデータおよび実行エンジンの共通型定義
 * 注意: 本ファイルを含む src/engine 配下は React / DOM / ブラウザ API に一切依存しない純粋な TypeScript とする。
 */

/** フローチャートJSONスキーマの現行バージョン */
export const FLOWCHART_SCHEMA_VERSION = 1;

/**
 * 実行時に変数や式が取りうる値の型（判別共用体）
 * 将来 array 型や object 型を追加する場合はこのユニオンを拡張し、
 * 対応する演算・型変換ユニットを追加する。
 */
export type RuntimeValue =
  | { type: 'number'; value: number }
  | { type: 'string'; value: string }
  | { type: 'boolean'; value: boolean };

/** 実行対象のJIS標準ノード種別（6種） */
export type ExecutableNodeType =
  | 'start'
  | 'end'
  | 'process'
  | 'decision'
  | 'input'
  | 'output';

/** 非実行ノード種別（フロー実行には影響しない注釈用） */
export type AnnotationNodeType = 'memo';

/** 全ノード種別（初期7種） */
export type FlowNodeType = ExecutableNodeType | AnnotationNodeType;

/**
 * ノード内容の編集モード
 * - 'form': 初学者向けの選択肢＋値入力フォーム形式
 * - 'expression': プログラミング標準記法のテキスト式入力形式
 */
export type InputMode = 'form' | 'expression';

/** 全ノードに共通する基本フィールド */
export interface BaseFlowNode {
  id: string;
  type: FlowNodeType;
  position: { x: number; y: number };
  label: string;
}

/** 開始ノード */
export interface StartNodeData {
  kind: 'start';
}

export interface StartFlowNode extends BaseFlowNode {
  type: 'start';
  data: StartNodeData;
}

/** 終了ノード */
export interface EndNodeData {
  kind: 'end';
}

export interface EndFlowNode extends BaseFlowNode {
  type: 'end';
  data: EndNodeData;
}

/**
 * 処理（代入・計算）ノード
 * form モードでは「変数名 = 演算子/値」等の構造化情報、
 * expression モードでは `x = x + 1` のような式文字列を保持する。
 */
export interface ProcessNodeData {
  kind: 'process';
  inputMode: InputMode;
  targetVar: string;
  expression: string;
  /** フォーム入力モード時の補助パラメータ（フェーズ2で拡充） */
  formSpec?: {
    operator: 'assign' | 'add' | 'sub' | 'mul' | 'div' | 'mod';
    operand: string;
  };
}

export interface ProcessFlowNode extends BaseFlowNode {
  type: 'process';
  data: ProcessNodeData;
}

/**
 * 条件分岐（Yes / No）ノード
 */
export interface DecisionNodeData {
  kind: 'decision';
  inputMode: InputMode;
  condition: string;
  /** フォーム入力モード時の補助パラメータ（フェーズ2で拡充） */
  formSpec?: {
    left: string;
    comparator: '==' | '!=' | '<' | '<=' | '>' | '>=';
    right: string;
  };
}

export interface DecisionFlowNode extends BaseFlowNode {
  type: 'decision';
  data: DecisionNodeData;
}

/**
 * 入力ノード
 */
export interface InputNodeData {
  kind: 'input';
  inputMode: InputMode;
  targetVar: string;
  prompt?: string;
}

export interface InputFlowNode extends BaseFlowNode {
  type: 'input';
  data: InputNodeData;
}

/**
 * 出力ノード
 */
export interface OutputNodeData {
  kind: 'output';
  inputMode: InputMode;
  expression: string;
}

export interface OutputFlowNode extends BaseFlowNode {
  type: 'output';
  data: OutputNodeData;
}

/**
 * メモ（付箋）ノード
 * キャンバス上に配置する学習・解説用メモ。実行エンジンからは完全に無視される。
 */
export interface MemoNodeData {
  kind: 'memo';
  text: string;
  color?: 'yellow' | 'blue' | 'green' | 'pink';
}

export interface MemoFlowNode extends BaseFlowNode {
  type: 'memo';
  data: MemoNodeData;
}

/** フローチャートノードの判別共用体 */
export type FlowNode =
  | StartFlowNode
  | EndFlowNode
  | ProcessFlowNode
  | DecisionFlowNode
  | InputFlowNode
  | OutputFlowNode
  | MemoFlowNode;

/** エッジ（ノード間の接続線） */
export interface FlowEdge {
  id: string;
  source: string;
  target: string;
  /** 条件分岐ノードから出るエッジの場合に 'yes' または 'no' を指定 */
  branch?: 'yes' | 'no';
  label?: string;
}

/** 保存・読み込み可能なフローチャートドキュメント全体 */
export interface FlowchartDocument {
  schemaVersion: number;
  id: string;
  title: string;
  nodes: FlowNode[];
  edges: FlowEdge[];
  updatedAt: string;
}

/** 実行エンジンの状態 */
export type ExecutionStatus =
  | 'idle'
  | 'running'
  | 'paused'
  | 'waiting_input'
  | 'completed'
  | 'error'
  | 'stopped';

/** 実行時エラーコード */
export type ExecutionErrorCode =
  | 'NO_START_NODE'
  | 'MULTIPLE_START_NODES'
  | 'MAX_STEPS_EXCEEDED'
  | 'UNREGISTERED_NODE_TYPE'
  | 'NODE_NOT_FOUND'
  | 'INVALID_EXPRESSION'
  | 'RUNTIME_ERROR';

/** 実行時エラー情報 */
export interface ExecutionError {
  code: ExecutionErrorCode;
  message: string;
  nodeId?: string;
}

/** 入出力コンソールの1行ログ */
export interface ConsoleEntry {
  id: string;
  kind: 'output' | 'input' | 'system' | 'error';
  text: string;
  nodeId?: string;
}

/** 対話入力待ちリクエスト */
export interface PendingInputRequest {
  nodeId: string;
  targetVar: string;
  prompt: string;
}

/** 実行エンジン初期化・実行オプション */
export interface ExecutionOptions {
  /** 無限ループ安全停止までの最大ステップ数（デフォルト: 10000） */
  maxSteps?: number;
  /** 事前テスト入力値キュー（対話入力の代わりに順次消費可能） */
  presetInputs?: string[];
}

/** UI側が購読・描画するためのイミュータブルな実行スナップショット */
export interface ExecutionSnapshot {
  status: ExecutionStatus;
  currentNodeId: string | null;
  lastEdgeId: string | null;
  stepCount: number;
  maxSteps: number;
  variables: Record<string, RuntimeValue>;
  consoleLogs: ConsoleEntry[];
  pendingInput: PendingInputRequest | null;
  error: ExecutionError | null;
}
