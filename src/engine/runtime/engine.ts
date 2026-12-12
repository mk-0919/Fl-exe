import {
  createDefaultNodeRegistry,
  type NodeExecutionContext,
  type NodeExecutorRegistry,
} from '../registries/nodeRegistry';
import type {
  ConsoleEntry,
  ExecutionError,
  ExecutionOptions,
  ExecutionSnapshot,
  ExecutionStatus,
  FlowchartDocument,
  FlowEdge,
  FlowNode,
  PendingInputRequest,
  RuntimeValue,
} from '../types';

const DEFAULT_MAX_STEPS = 10000;

/**
 * 純粋 TypeScript 製のフローチャート実行ステートマシン
 * - UI（React / React Flow）やブラウザAPIに一切依存しない。
 * - 1ステップずつ実行を進める設計により、ステップ実行・一時停止・速度調整・無限ループ安全停止を実現する。
 * - メモノード（type === 'memo'）は実行対象マップから除外し、実行に影響させない。
 */
export class FlowchartEngine {
  private readonly registry: NodeExecutorRegistry;
  private maxSteps: number;
  private initialPresetInputs: string[];

  private nodeMap = new Map<string, FlowNode>();
  private outgoingMap = new Map<string, FlowEdge[]>();
  private startNodeId: string | null = null;

  private status: ExecutionStatus = 'idle';
  private currentNodeId: string | null = null;
  private lastEdgeId: string | null = null;
  private stepCount = 0;
  private variables: Record<string, RuntimeValue> = {};
  private consoleLogs: ConsoleEntry[] = [];
  private consoleSeq = 0;
  private pendingInput: PendingInputRequest | null = null;
  private pendingNextEdge: FlowEdge | null = null;
  private presetInputQueue: string[] = [];
  private error: ExecutionError | null = null;

  constructor(
    registry: NodeExecutorRegistry = createDefaultNodeRegistry(),
    options: ExecutionOptions = {},
  ) {
    this.registry = registry;
    this.maxSteps = options.maxSteps ?? DEFAULT_MAX_STEPS;
    this.initialPresetInputs = [...(options.presetInputs ?? [])];
  }

  /**
   * フローチャートドキュメントを読み込み、実行状態を初期化する
   */
  load(doc: FlowchartDocument, options?: ExecutionOptions): ExecutionSnapshot {
    if (options?.maxSteps !== undefined) {
      this.maxSteps = options.maxSteps;
    }
    if (options?.presetInputs !== undefined) {
      this.initialPresetInputs = [...options.presetInputs];
    }

    this.nodeMap.clear();
    this.outgoingMap.clear();

    const executableStartNodes: FlowNode[] = [];
    for (const node of doc.nodes) {
      // 非実行ノード（メモ）は実行対象外とする
      if (node.type === 'memo') {
        continue;
      }
      this.nodeMap.set(node.id, node);
      if (node.type === 'start') {
        executableStartNodes.push(node);
      }
    }

    for (const edge of doc.edges) {
      // メモノードに繋がるエッジがあっても実行グラフには含めない
      if (!this.nodeMap.has(edge.source) || !this.nodeMap.has(edge.target)) {
        continue;
      }
      const list = this.outgoingMap.get(edge.source) ?? [];
      list.push(edge);
      this.outgoingMap.set(edge.source, list);
    }

    this.reset();

    if (executableStartNodes.length === 0) {
      this.startNodeId = null;
      this.fail({
        code: 'NO_START_NODE',
        message: '開始ノードが見つかりません。',
      });
    } else if (executableStartNodes.length > 1) {
      this.startNodeId = executableStartNodes[0].id;
      this.fail({
        code: 'MULTIPLE_START_NODES',
        message: '開始ノードが複数存在します。1つだけ配置してください。',
        nodeId: executableStartNodes[1].id,
      });
    } else {
      this.startNodeId = executableStartNodes[0].id;
      this.currentNodeId = this.startNodeId;
    }

    return this.getSnapshot();
  }

  /**
   * 実行状態を初期状態にリセットする（読み込み済みドキュメントは保持）
   */
  reset(): ExecutionSnapshot {
    this.status = 'idle';
    this.currentNodeId = this.startNodeId;
    this.lastEdgeId = null;
    this.stepCount = 0;
    this.variables = {};
    this.consoleLogs = [];
    this.consoleSeq = 0;
    this.pendingInput = null;
    this.pendingNextEdge = null;
    this.presetInputQueue = [...this.initialPresetInputs];
    this.error = null;
    return this.getSnapshot();
  }

  /**
   * 1ステップだけ実行を進める
   */
  step(): ExecutionSnapshot {
    if (
      this.status === 'completed' ||
      this.status === 'error' ||
      this.status === 'stopped' ||
      this.status === 'waiting_input'
    ) {
      return this.getSnapshot();
    }

    if (this.currentNodeId === null) {
      this.fail({
        code: 'NO_START_NODE',
        message: '実行対象の開始ノードが設定されていません。',
      });
      return this.getSnapshot();
    }

    if (this.stepCount >= this.maxSteps) {
      this.fail({
        code: 'MAX_STEPS_EXCEEDED',
        message: `最大ステップ数（${this.maxSteps}）を超えたため安全停止しました。無限ループの可能性があります。`,
        nodeId: this.currentNodeId,
      });
      return this.getSnapshot();
    }

    const node = this.nodeMap.get(this.currentNodeId);
    if (!node) {
      this.fail({
        code: 'NODE_NOT_FOUND',
        message: `ノード（${this.currentNodeId}）が見つかりません。`,
        nodeId: this.currentNodeId,
      });
      return this.getSnapshot();
    }

    if (node.type === 'memo') {
      // 防御的ガード: 通常は load 時に除外される
      this.status = 'completed';
      this.currentNodeId = null;
      return this.getSnapshot();
    }

    const executor = this.registry.get(node.type);
    if (!executor) {
      this.fail({
        code: 'UNREGISTERED_NODE_TYPE',
        message: `ノード種別「${node.type}」の実行ユニットが登録されていません。`,
        nodeId: node.id,
      });
      return this.getSnapshot();
    }

    this.status = 'running';
    this.stepCount += 1;

    const ctx: NodeExecutionContext = {
      variables: this.variables,
      outgoingEdges: this.outgoingMap.get(node.id) ?? [],
      consumePresetInput: () => this.presetInputQueue.shift(),
      setVariable: (name, value) => {
        this.variables = {
          ...this.variables,
          [name]: value,
        };
      },
      appendConsole: (entry) => {
        this.consoleSeq += 1;
        this.consoleLogs = [
          ...this.consoleLogs,
          {
            ...entry,
            id: `log-${this.consoleSeq}`,
          },
        ];
      },
    };

    try {
      const result = executor.execute(node, ctx);

      if (result.kind === 'wait_input') {
        this.status = 'waiting_input';
        this.pendingInput = result.request;
        this.pendingNextEdge = result.nextEdge;
        return this.getSnapshot();
      }

      if (result.completed || result.edge === null) {
        this.lastEdgeId = null;
        this.currentNodeId = null;
        this.status = 'completed';
        return this.getSnapshot();
      }

      this.lastEdgeId = result.edge.id;
      this.currentNodeId = result.edge.target;
      return this.getSnapshot();
    } catch (err) {
      this.fail({
        code: 'RUNTIME_ERROR',
        message: err instanceof Error ? err.message : '不明な実行エラーが発生しました。',
        nodeId: node.id,
      });
      return this.getSnapshot();
    }
  }

  /**
   * 対話入力待ち（waiting_input）に対してユーザー入力を供給し、次のノードへ遷移する
   */
  provideInput(rawValue: string): ExecutionSnapshot {
    if (this.status !== 'waiting_input' || !this.pendingInput) {
      return this.getSnapshot();
    }

    const { targetVar, nodeId } = this.pendingInput;
    const numeric = Number(rawValue);
    const parsedValue: RuntimeValue =
      rawValue.trim() !== '' && !Number.isNaN(numeric)
        ? { type: 'number', value: numeric }
        : { type: 'string', value: rawValue };

    this.variables = {
      ...this.variables,
      [targetVar]: parsedValue,
    };

    this.consoleSeq += 1;
    this.consoleLogs = [
      ...this.consoleLogs,
      {
        id: `log-${this.consoleSeq}`,
        kind: 'input',
        text: `${targetVar} <- ${rawValue}`,
        nodeId,
      },
    ];

    const nextEdge = this.pendingNextEdge;
    this.pendingInput = null;
    this.pendingNextEdge = null;

    if (nextEdge === null) {
      this.lastEdgeId = null;
      this.currentNodeId = null;
      this.status = 'completed';
    } else {
      this.lastEdgeId = nextEdge.id;
      this.currentNodeId = nextEdge.target;
      this.status = 'running';
    }

    return this.getSnapshot();
  }

  /**
   * 実行を強制停止する
   */
  stop(): ExecutionSnapshot {
    if (this.status !== 'completed' && this.status !== 'error') {
      this.status = 'stopped';
      this.pendingInput = null;
      this.pendingNextEdge = null;
    }
    return this.getSnapshot();
  }

  /**
   * 現在のイミュータブルな実行スナップショットを取得する
   */
  getSnapshot(): ExecutionSnapshot {
    return {
      status: this.status,
      currentNodeId: this.currentNodeId,
      lastEdgeId: this.lastEdgeId,
      stepCount: this.stepCount,
      maxSteps: this.maxSteps,
      variables: { ...this.variables },
      consoleLogs: [...this.consoleLogs],
      pendingInput: this.pendingInput ? { ...this.pendingInput } : null,
      error: this.error ? { ...this.error } : null,
    };
  }

  private fail(error: ExecutionError): void {
    this.status = 'error';
    this.error = error;
    this.consoleSeq += 1;
    this.consoleLogs = [
      ...this.consoleLogs,
      {
        id: `log-${this.consoleSeq}`,
        kind: 'error',
        text: error.message,
        nodeId: error.nodeId,
      },
    ];
  }
}
