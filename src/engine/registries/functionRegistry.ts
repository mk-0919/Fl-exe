import type { RuntimeValue } from '../types';

/**
 * 式パーサから呼び出し可能な組み込み関数ユニットの定義
 * 例: floor(x), round(x), random(), length(s) 等を後からユニット追加できる。
 */
export interface BuiltinFunction {
  readonly name: string;
  readonly description: string;
  readonly minArgs: number;
  readonly maxArgs: number;
  invoke: (args: readonly RuntimeValue[]) => RuntimeValue;
}

/**
 * 組み込み関数レジストリ
 */
export class FunctionRegistry {
  private readonly functions = new Map<string, BuiltinFunction>();

  /** 組み込み関数を登録する（大文字小文字を区別しない場合は呼び出し側で正規化する） */
  register(fn: BuiltinFunction): this {
    this.functions.set(fn.name, fn);
    return this;
  }

  /** 関数名から組み込み関数を取得する */
  get(name: string): BuiltinFunction | undefined {
    return this.functions.get(name);
  }

  /** 登録済み関数名の一覧を返す */
  listNames(): string[] {
    return Array.from(this.functions.keys());
  }
}

/**
 * 標準組み込み関数レジストリを生成する（フェーズ2で数学・文字列関数を追加予定）
 */
export function createDefaultFunctionRegistry(): FunctionRegistry {
  return new FunctionRegistry();
}
