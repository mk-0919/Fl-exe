import type {
  ConsoleEntry,
  ExecutableNodeType,
  FlowEdge,
  FlowNode,
  PendingInputRequest,
  RuntimeValue,
} from '../types';

/**
 * 各ノード実行ユニットへ渡される読み取り専用コンテキスト
 */
export interface NodeExecutionContext {
  /** 現在の変数テーブル */
  readonly variables: Readonly<Record<string, RuntimeValue>>;
  /** 現在ノードから出ているエッジ一覧 */
  readonly outgoingEdges: readonly FlowEdge[];
  /** 事前入力キューに残っている値を1つ取り出す（無ければ undefined） */
  consumePresetInput: () => string | undefined;
  /** 変数を更新するヘルパー */
  setVariable: (name: string, value: RuntimeValue) => void;
  /** コンソール出力を追加するヘルパー */
  appendConsole: (entry: Omit<ConsoleEntry, 'id'>) => void;
}

/**
 * ノード実行ユニットがエンジンへ返す遷移結果
 */
export type NodeExecutionResult =
  | {
      kind: 'next';
      /** 次に遷移するエッジ（終了ノードなど次が無い場合は null） */
      edge: FlowEdge | null;
      /** 終了ノードに到達した場合は true */
      completed?: boolean;
    }
  | {
      kind: 'wait_input';
      /** 入力確定後に遷移するエッジ */
      nextEdge: FlowEdge | null;
      request: PendingInputRequest;
    };

/**
 * ノード種別ごとの実行ユニットインターフェース
 * 新規ノード種別を追加する際は、このインターフェースを実装したユニットを登録する。
 */
export interface NodeExecutor<T extends FlowNode = FlowNode> {
  readonly type: ExecutableNodeType;
  execute: (node: T, ctx: NodeExecutionContext) => NodeExecutionResult;
}

/**
 * ノード実行ユニットのレジストリ
 * エンジン本体のコードを変更せず、ノード単位で実装の差し替えや追加を行える。
 */
export class NodeExecutorRegistry {
  private readonly executors = new Map<ExecutableNodeType, NodeExecutor>();

  /** ノード実行ユニットを登録する */
  register<T extends FlowNode>(executor: NodeExecutor<T>): this {
    this.executors.set(executor.type, executor as unknown as NodeExecutor);
    return this;
  }

  /** 指定されたノード種別の実行ユニットを取得する */
  get(type: ExecutableNodeType): NodeExecutor | undefined {
    return this.executors.get(type);
  }

  /** 指定されたノード種別が登録済みか判定する */
  has(type: ExecutableNodeType): boolean {
    return this.executors.has(type);
  }

  /** 登録済みノード種別の一覧を返す */
  listTypes(): ExecutableNodeType[] {
    return Array.from(this.executors.keys());
  }
}

/**
 * フェーズ1用の標準ノード実行ユニットレジストリを生成する。
 * 注意:
 * - フェーズ1では最小骨格として start / end / process の基本遷移を登録している。
 * - フェーズ2では安全な式パーサ（eval不使用）を実装したうえで、
 *   process の式評価、decision（Yes/No分岐）、input、output ユニットを完成させる。
 */
export function createDefaultNodeRegistry(): NodeExecutorRegistry {
  const registry = new NodeExecutorRegistry();

  registry.register({
    type: 'start',
    execute: (_node, ctx) => ({
      kind: 'next',
      edge: ctx.outgoingEdges[0] ?? null,
    }),
  });

  registry.register({
    type: 'end',
    execute: () => ({
      kind: 'next',
      edge: null,
      completed: true,
    }),
  });

  registry.register({
    type: 'process',
    execute: (_node, ctx) => ({
      // フェーズ2で式パーサによる代入・計算評価を接続する
      kind: 'next',
      edge: ctx.outgoingEdges[0] ?? null,
    }),
  });

  registry.register({
    type: 'decision',
    execute: (_node, ctx) => {
      // フェーズ2で条件式評価に応じて 'yes' / 'no' エッジを選択する
      const yesEdge = ctx.outgoingEdges.find((e) => e.branch === 'yes');
      return {
        kind: 'next',
        edge: yesEdge ?? ctx.outgoingEdges[0] ?? null,
      };
    },
  });

  registry.register({
    type: 'input',
    execute: (node, ctx) => {
      const targetVar = node.type === 'input' ? node.data.targetVar : 'input';
      const prompt =
        node.type === 'input'
          ? (node.data.prompt ?? `${targetVar} の値を入力してください`)
          : '値を入力してください';
      const nextEdge = ctx.outgoingEdges[0] ?? null;
      const preset = ctx.consumePresetInput();

      if (preset !== undefined) {
        const numeric = Number(preset);
        const value: RuntimeValue =
          preset.trim() !== '' && !Number.isNaN(numeric)
            ? { type: 'number', value: numeric }
            : { type: 'string', value: preset };
        ctx.setVariable(targetVar, value);
        ctx.appendConsole({
          kind: 'input',
          text: `${targetVar} <- ${preset}`,
          nodeId: node.id,
        });
        return { kind: 'next', edge: nextEdge };
      }

      return {
        kind: 'wait_input',
        nextEdge,
        request: {
          nodeId: node.id,
          targetVar,
          prompt,
        },
      };
    },
  });

  registry.register({
    type: 'output',
    execute: (node, ctx) => {
      const text = node.type === 'output' ? node.data.expression : '';
      ctx.appendConsole({
        kind: 'output',
        text,
        nodeId: node.id,
      });
      return {
        kind: 'next',
        edge: ctx.outgoingEdges[0] ?? null,
      };
    },
  });

  return registry;
}
