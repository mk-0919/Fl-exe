import { describe, expect, it } from 'vitest';
import {
  createDefaultNodeRegistry,
  createDefaultValidationRegistry,
  FLOWCHART_SCHEMA_VERSION,
  FlowchartEngine,
  type FlowchartDocument,
} from '../index';

function createLinearSampleDoc(): FlowchartDocument {
  return {
    schemaVersion: FLOWCHART_SCHEMA_VERSION,
    id: 'sample-linear',
    title: 'サンプル線形フロー',
    updatedAt: '2026-12-13T00:00:00.000Z',
    nodes: [
      {
        id: 'n-start',
        type: 'start',
        position: { x: 0, y: 0 },
        label: '開始',
        data: { kind: 'start' },
      },
      {
        id: 'n-proc',
        type: 'process',
        position: { x: 0, y: 120 },
        label: 'x = 1',
        data: {
          kind: 'process',
          inputMode: 'expression',
          targetVar: 'x',
          expression: 'x = 1',
        },
      },
      {
        id: 'n-end',
        type: 'end',
        position: { x: 0, y: 240 },
        label: '終了',
        data: { kind: 'end' },
      },
      {
        id: 'n-memo',
        type: 'memo',
        position: { x: 240, y: 80 },
        label: 'メモ',
        data: {
          kind: 'memo',
          text: 'このメモは実行に影響しません',
          color: 'yellow',
        },
      },
    ],
    edges: [
      { id: 'e-1', source: 'n-start', target: 'n-proc' },
      { id: 'e-2', source: 'n-proc', target: 'n-end' },
    ],
  };
}

describe('FlowchartEngine', () => {
  it('開始 -> 処理 -> 終了 を1ステップずつ実行し、メモノードを無視して完了する', () => {
    const engine = new FlowchartEngine();
    const initial = engine.load(createLinearSampleDoc());

    expect(initial.status).toBe('idle');
    expect(initial.currentNodeId).toBe('n-start');

    const step1 = engine.step();
    expect(step1.status).toBe('running');
    expect(step1.stepCount).toBe(1);
    expect(step1.currentNodeId).toBe('n-proc');
    expect(step1.lastEdgeId).toBe('e-1');

    const step2 = engine.step();
    expect(step2.status).toBe('running');
    expect(step2.stepCount).toBe(2);
    expect(step2.currentNodeId).toBe('n-end');
    expect(step2.lastEdgeId).toBe('e-2');

    const step3 = engine.step();
    expect(step3.status).toBe('completed');
    expect(step3.stepCount).toBe(3);
    expect(step3.currentNodeId).toBeNull();
  });

  it('無限ループ時に最大ステップ数上限で安全停止する', () => {
    const loopDoc: FlowchartDocument = {
      schemaVersion: FLOWCHART_SCHEMA_VERSION,
      id: 'sample-loop',
      title: '無限ループテスト',
      updatedAt: '2026-12-13T00:00:00.000Z',
      nodes: [
        {
          id: 'n-start',
          type: 'start',
          position: { x: 0, y: 0 },
          label: '開始',
          data: { kind: 'start' },
        },
        {
          id: 'n-proc',
          type: 'process',
          position: { x: 0, y: 120 },
          label: 'ループ処理',
          data: {
            kind: 'process',
            inputMode: 'expression',
            targetVar: 'x',
            expression: 'x = x + 1',
          },
        },
      ],
      edges: [
        { id: 'e-1', source: 'n-start', target: 'n-proc' },
        { id: 'e-loop', source: 'n-proc', target: 'n-proc' },
      ],
    };

    const engine = new FlowchartEngine(createDefaultNodeRegistry(), { maxSteps: 5 });
    engine.load(loopDoc);

    for (let i = 0; i < 5; i++) {
      const snap = engine.step();
      expect(snap.status).toBe('running');
    }

    const stopped = engine.step();
    expect(stopped.status).toBe('error');
    expect(stopped.error?.code).toBe('MAX_STEPS_EXCEEDED');
  });

  it('NodeExecutorRegistry のユニット差し替えで実行エンジン本体を変更せず挙動を拡張できる', () => {
    const registry = createDefaultNodeRegistry();
    registry.register({
      type: 'process',
      execute: (node, ctx) => {
        if (node.type === 'process') {
          ctx.setVariable(node.data.targetVar, { type: 'number', value: 42 });
        }
        return { kind: 'next', edge: ctx.outgoingEdges[0] ?? null };
      },
    });

    const engine = new FlowchartEngine(registry);
    engine.load(createLinearSampleDoc());

    engine.step(); // start
    const afterProc = engine.step(); // custom process
    expect(afterProc.variables.x).toEqual({ type: 'number', value: 42 });

    const finalSnap = engine.step(); // end
    expect(finalSnap.status).toBe('completed');
    expect(finalSnap.variables.x).toEqual({ type: 'number', value: 42 });
  });
});

describe('ValidationRuleRegistry', () => {
  it('開始ノードが欠落している場合にエラーを検出する', () => {
    const registry = createDefaultValidationRegistry();
    const docWithoutStart: FlowchartDocument = {
      schemaVersion: FLOWCHART_SCHEMA_VERSION,
      id: 'no-start',
      title: '開始なし',
      updatedAt: '2026-12-13T00:00:00.000Z',
      nodes: [
        {
          id: 'n-end',
          type: 'end',
          position: { x: 0, y: 0 },
          label: '終了',
          data: { kind: 'end' },
        },
      ],
      edges: [],
    };

    const issues = registry.validateAll(docWithoutStart);
    expect(issues).toHaveLength(1);
    expect(issues[0].ruleId).toBe('single-start-node');
    expect(issues[0].severity).toBe('error');
  });
});
