/**
 * ランディングページ（/）
 * SEO向けの静的紹介ページとして Vite MPA でビルドされる。
 */
export function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-surface)] text-[var(--color-text)]">
      <header className="border-b border-[var(--color-border)] bg-[var(--color-panel)]">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--color-accent)] text-sm font-bold text-white">
              Fl
            </span>
            <span className="text-lg font-bold tracking-tight">Fl-exe</span>
            <span className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
              Phase 1 骨格
            </span>
          </div>
          <nav className="flex items-center gap-4 text-sm">
            <a
              href="/app/"
              className="rounded-lg bg-[var(--color-accent)] px-4 py-2 font-medium text-white transition hover:bg-blue-700"
            >
              エディタを開く
            </a>
          </nav>
        </div>
      </header>

      <main className="mx-auto flex-1 max-w-5xl px-6 py-14">
        <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-panel)] p-8 shadow-sm md:p-12">
          <p className="inline-block rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
            ブラウザ完結・アカウント登録不要
          </p>
          <h1 className="mt-4 text-3xl font-bold leading-tight tracking-tight md:text-4xl">
            フローチャートを描いて、
            <br />
            そのまま1ステップずつ動かそう。
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--color-muted)]">
            Fl-exe（仮称）は、高校「情報I」やプログラミング初学者のための
            JIS標準記号ベースのフローチャート作成＆実行Webアプリです。
            インストールやサーバー通信なしで、アルゴリズムの動きを視覚的に確かめられます。
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <a
              href="/app/"
              className="rounded-lg bg-[var(--color-accent)] px-6 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-blue-700"
            >
              エディタを起動する
            </a>
            <span className="text-sm text-[var(--color-muted)]">
              現在はフェーズ1（最小土台）として基本キャンバスを公開中
            </span>
          </div>
        </section>

        <section className="mt-10 grid gap-6 md:grid-cols-2">
          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-panel)] p-6">
            <h2 className="text-base font-bold">1. 100%ブラウザ内実行</h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--color-muted)]">
              純粋な TypeScript 製の実行エンジン（eval不使用）を搭載し、
              無限ループ対策のステップ上限付きで安全に動作します。
            </p>
          </div>
          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-panel)] p-6">
            <h2 className="text-base font-bold">2. JIS標準記号 ＋ メモ配置</h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--color-muted)]">
              開始・終了・処理・条件分岐・入力・出力の6種に加え、
              実行に影響しない学習用メモをキャンバス上に配置できます。
            </p>
          </div>
          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-panel)] p-6">
            <h2 className="text-base font-bold">3. フォーム ⇔ 式のハイブリッド入力</h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--color-muted)]">
              初学者向けの選択肢＋値入力フォームと、標準プログラミング記法のテキスト式を切り替えて編集できる設計です。
            </p>
          </div>
          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-panel)] p-6">
            <h2 className="text-base font-bold">4. 1ステップ実行＆デバッグ</h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--color-muted)]">
              実行中のノードや変数の変化をリアルタイムに追跡し、ロジックの理解を深められます（フェーズ2で本実装予定）。
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--color-border)] bg-[var(--color-panel)] py-6 text-center text-xs text-[var(--color-muted)]">
        Fl-exe（仮称）— ブラウザ完結型フローチャート学習ツール
      </footer>
    </div>
  );
}
