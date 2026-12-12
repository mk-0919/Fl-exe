# Fl-exe（仮称）

ブラウザだけで完結する、JIS標準記号ベースのフローチャート作成＆ステップ実行 Web アプリです。

## 特徴

- **100% ブラウザ内実行**: バックエンドやアカウント登録なしで、その場でフローチャートを描いて実行できます。
- **UI と実行エンジンの完全分離**: 実行ロジックは `src/engine/` に純粋な TypeScript として実装し、`eval()` / `new Function()` を使わない安全なステップ実行を行います。
- **教育・初学者向け設計**: JIS 標準記号（開始・終了・処理・条件分岐・入力・出力）に加え、実行に影響しない「メモ」ノードの配置や、フォーム入力 ⇔ テキスト式のハイブリッド編集を想定しています。

## ドキュメント

- 要件定義・設計仕様: [docs/spec.md](./docs/spec.md)
- AI エージェント／開発者向けルール: [AGENTS.md](./AGENTS.md)

## ローカル開発

前提: **Node.js 22 LTS** 以上（[Volta](https://volta.sh/) でのバージョン固定に対応）

```bash
npm install
npm run dev
```

- トップページ（LP）: `http://localhost:5173/`
- エディタ画面: `http://localhost:5173/app/`

## 品質チェック・ビルド

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Cloudflare Workers デプロイ設定

Static Assets 設定は [wrangler.jsonc](./wrangler.jsonc) で管理しています。

- **Root directory**: `/`
- **Build command**: `npm run build`
- **Deploy command**: `npx wrangler deploy`
- **Build variables**: `NODE_VERSION` = `22`
