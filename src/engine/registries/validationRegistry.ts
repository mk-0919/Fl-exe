import type { FlowchartDocument } from '../types';

/** バリデーション結果の重要度 */
export type ValidationSeverity = 'error' | 'warning';

/** バリデーションで検出された問題1件 */
export interface ValidationIssue {
  ruleId: string;
  severity: ValidationSeverity;
  message: string;
  nodeId?: string;
  edgeId?: string;
}

/**
 * 静的検証ルールユニットのインターフェース
 * ルール単位で独立して追加・テスト可能とする。
 */
export interface ValidationRule {
  readonly id: string;
  readonly description: string;
  validate: (doc: FlowchartDocument) => ValidationIssue[];
}

/**
 * バリデーションルールレジストリ
 */
export class ValidationRuleRegistry {
  private readonly rules = new Map<string, ValidationRule>();

  /** 検証ルールを登録する */
  register(rule: ValidationRule): this {
    this.rules.set(rule.id, rule);
    return this;
  }

  /** 登録済みルールをすべて実行して問題一覧を返す */
  validateAll(doc: FlowchartDocument): ValidationIssue[] {
    const issues: ValidationIssue[] = [];
    for (const rule of this.rules.values()) {
      issues.push(...rule.validate(doc));
    }
    return issues;
  }

  /** 登録済みルールID一覧を返す */
  listRuleIds(): string[] {
    return Array.from(this.rules.keys());
  }
}

/**
 * 基本的な静的検証ルール（開始ノードの存在と一意性）を登録したレジストリを生成する。
 * フェーズ2で分岐先未接続チェックや構文チェックルールを追加する。
 */
export function createDefaultValidationRegistry(): ValidationRuleRegistry {
  const registry = new ValidationRuleRegistry();

  registry.register({
    id: 'single-start-node',
    description: '開始ノードが1つだけ存在することを検証する',
    validate: (doc) => {
      const starts = doc.nodes.filter((n) => n.type === 'start');
      if (starts.length === 0) {
        return [
          {
            ruleId: 'single-start-node',
            severity: 'error',
            message: '開始ノードが見つかりません。',
          },
        ];
      }
      if (starts.length > 1) {
        return starts.slice(1).map((node) => ({
          ruleId: 'single-start-node',
          severity: 'error',
          message: '開始ノードは1つだけ配置してください。',
          nodeId: node.id,
        }));
      }
      return [];
    },
  });

  return registry;
}
