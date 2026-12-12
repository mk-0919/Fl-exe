# AGENTS.md — Fl-exe 開発エージェント向けガイドライン

このリポジトリで作業するすべてのAIエージェント（Jules / Antigravity 等）および開発者は、以下のルールと規約を厳守すること。

## 1. プロジェクト概要と正本ドキュメント

- 本プロジェクトは、ブラウザ内完結型のフローチャート作成＆実行 Web アプリ「Fl-exe（仮称）」です。
- 仕様の詳細は [docs/spec.md](./docs/spec.md) を参照してください。

## 2. 技術スタックとディレクトリ構成

- **ランタイム / パッケージ管理**: Node.js 22 LTS / npm
- **フロントエンド**: Vite (MPA構成) + React 19 + TypeScript (strict) + Tailwind CSS v4
- **フローチャートUI**: `@xyflow/react`
- **テスト / Lint**: Vitest + ESLint (Flat Config)
- **ホスティング**: Cloudflare Workers（Static Assets / `wrangler.jsonc`、出力先 `dist`）

```text
├── index.html                  # LP（トップページ）エントリ
├── app/index.html              # エディタ本体（/app/）エントリ
├── wrangler.jsonc              # Cloudflare Workers (Static Assets) 設定
├── docs/spec.md                # プロダクト要件・設計仕様書
├── src/
│   ├── engine/                 # 【UI非依存】純粋TypeScript実行エンジン
│   │   ├── types.ts            # ドキュメント・値・状態型定義
│   │   ├── registries/         # ユニット単位の拡張レジストリ（ノード/関数/検証）
│   │   ├── runtime/            # FlowchartEngine ステートマシン
│   │   └── __tests__/          # Vitest ユニットテスト
│   ├── pages/
│   │   ├── landing/            # `/` ランディングページUI
│   │   └── editor/             # `/app/` 4ペインエディタUI
│   └── styles/                 # 共通CSS・テーマ変数
└── .github/workflows/ci.yml    # PR・main push 自動チェック
```

## 3. 絶対遵守ルール（CRITICAL）

1. **日本語記述の徹底**:
   - コード内のコメント、JSDoc、新規ドキュメント、PR 説明、コミットメッセージは原則として **日本語** で記述すること。
2. **UI と実行エンジンの完全分離**:
   - `src/engine/` 配下から `react`、`react-dom`、`@xyflow/react`、`window`、`document`、`localStorage` 等の UI・ブラウザ API を **絶対に import / 参照しないこと**。
   - 新機能（新ノード、組み込み関数、検証ルール等）は `src/engine/registries/` のユニット単位で拡張し、エンジン本体への不要な分岐追加を避けること。
3. **任意コード実行の禁止（セキュリティ）**:
   - `eval()`、`new Function()`、`setTimeout("...", ...)` 等の文字列コード評価は **全面禁止**。
   - 数式・条件式の解釈は必ず純粋 TypeScript の字句解析・構文解析・評価器で実装すること（ESLint で `no-eval` / `no-implied-eval` / `no-new-func` を強制中）。
4. **メモノードの扱い**:
   - `type === 'memo'` のノードは学習用注釈であり、実行エンジンでは完全に無視する。
5. **広告表示とライセンス制御（Phase 3 以降）**:
   - 有料ライセンス有効時は、CSS による非表示（`display: none` 等）ではなく、**広告タグ・広告スクリプト自体を DOM に出力しない**実装とすること。
6. **既存テストの保護**:
   - 既存テストが失敗した場合、テストを安易に書き換えて通してはならない。まず実装側のバグを疑い、仕様変更が伴う場合は `docs/spec.md` と合わせて明示的に合意すること。

## 4. 開発・検証コマンド

作業完了時および PR 作成前に、以下のすべてがエラー・警告ゼロで通ることを確認すること。

```bash
npm run lint       # ESLint チェック（eval系禁止を含む）
npm run typecheck  # TypeScript 型チェック（tsc --noEmit）
npm test           # Vitest ユニットテスト実行
npm run build      # Vite MPA 本番ビルド（dist/index.html, dist/app/index.html 生成確認）
```

## 5. PR 作成前チェックリスト

- [ ] `src/engine/` が React / DOM に依存していないか
- [ ] 新しいロジック・ユニットに対応する Vitest テストを追加したか
- [ ] `npm run lint && npm run typecheck && npm test && npm run build` がすべて成功したか
- [ ] 仕様や使い方に変更がある場合、`docs/spec.md` や `README.md` を同期更新したか
