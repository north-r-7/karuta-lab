# React (TypeScript) + Vite + Tailwind CSS への技術基盤移行と拡張アーキテクチャ整備

- 作成日: 2026-12-29
- 完了日: （doneのみ記入）
- 対象ブランチ:
- 関連コミット: （ブランチ内のコミットのみ）
- 関連タスク:
  - [2026-12-28_settings-section-and-skin-migration.md](./2026-12-28_settings-section-and-skin-migration.md)
  - [2026-12-29_local-multi-profile-and-backup.md](./2026-12-29_local-multi-profile-and-backup.md)
  - [2026-12-29_english-localization-i18n.md](./2026-12-29_english-localization-i18n.md)

## 背景
現在、アプリケーション全体が単一テンプレート（`src/karuta_lab.template.html` 約2,400行の手動DOM更新）＋外部CDN依存（Tailwind Play CDN / Chart.js / Lucide / confetti）＋ `scripts/build.py` による単一 `index.html` への画像 Base64 埋め込みで構成されている。
今後、[REQUIREMENTS.md](../../REQUIREMENTS.md) に定義した全16タスク（練習複数モード、イラスト92名・和風絵札・音声アセット拡充、親子複数プロフィール、日英i18n、全国ランキング、将来の PWA / Capacitor アプリ化）を高い保守性とパフォーマンスで積み上げるため、機能追加に先立つ Phase 0 として **React (TypeScript) + Vite + Tailwind CSS** への技術基盤移行を実施する。

## 仕様・方針
1. **プロジェクト・ビルド構成の移行（CDN脱却・外部アセット化）**:
   - React + TypeScript + Vite + Tailwind CSS（ローカルビルド）を導入し、Chart.js・Lucide Icons・canvas-confetti を npm パッケージ同梱へ切り替える（オフライン環境や将来の PWA / Capacitor 審査でも破綻しない構成）。
   - `assets/poets/` の歌人イラスト（および将来追加される画像・音声）は Base64 インライン埋め込みを廃止し、静的アセット配信＋遅延読み込み（`loading="lazy"`）へ切り替える。
   - GitHub Actions による GitHub Pages 自動デプロイワークフロー（`.github/workflows/deploy.yml` 等、`main` ブランチのビルド成果物 `dist/` を配信）を整備する。
2. **現行機能の100%パリティ維持と共通コンポーネント化**:
   - 現行仕様（[SPEC.md](../../SPEC.md)）の全機能（4スキン、段階枚数・空札・出題セット、CPU 5段階、読み上げテンポ4段階、Web Speech API＋合成効果音、歌人召喚カットイン、Chart.js スタッツ分析、100首名鑑、詳細モーダル等）を退行なく React コンポーネントへ移植する。
   - `<KarutaCard />` や `<PoetCard />` を再利用可能なコンポーネントとして切り出し、反応速度計測はネイティブイベント発火時の `performance.now()` 基準を維持する。
3. **疎結合アーキテクチャと先回り基盤の組み込み**:
   - **`StorageRepository` 抽象層と複数プロフィール対応スキーマ（`v3`）**:
     - UI コンポーネントからの `localStorage` 直アクセスを禁止し、`StorageRepository` インターフェース経由とする。
     - 親子共用を見据えた `profiles[id]` + `activeProfileId` 構造、およびプロフィール内4領域分離（`settings` / `matchStats` / `training` / `progression`）を型定義レベルで導入する。
     - 既存の `karuta_lab_state_v2` / `karuta_lab_state_v1` データが存在する場合は、初回ロード時にデフォルトプロフィールへ自動マイグレーションする。
   - **`OpponentProvider` / ゲームエンジンの分離**:
     - 将来のオンライン対戦等を見据え、対戦相手ロジック（ソロ／CPU）と計測ロジックを UI 描画から分離する。
   - **軽量 `i18n` フック土台と内部ID英語スラッグ化**:
     - `t(key)` による文言参照フック（初期辞書は `ja`）と、日本語文字列に直結していた内部識別子（例: `poetClass` に対応する CSS クラス・内部スラッグ等）の分離を行い、後の英語対応タスクでの手戻りを防ぐ。
4. **開発ガイドライン・レビュー指示書の同期更新**:
   - ビルド方式の変更に伴い、`AGENTS.md`・`README.md`・`docs/review-prompt.md`・`docs/SPEC.md` 内のビルド手順・ファイル構成記述を `npm run build`（Vite）基準へ更新する。

## 受け入れ条件（確認すること）
- [ ] `npm run build`（TypeScript 型チェック＋Vite 本番ビルド）がエラー・警告なく成功し、外部 JS/CSS CDN なしで全画面が正常描画されること
- [ ] 現行 `SPEC.md` の全機能（対局・計測・CPU・空札・4スキン・音声/効果音・Chart.js 2種・バッジ・名鑑・JSON出力・初期化）が退行なく動作すること
- [ ] 歌人ポートレート画像が Base64 インラインではなく外部アセットとして遅延読み込みで表示されること
- [ ] 既存の `karuta_lab_state_v2` / `v1` 保存データが新スキーマ（`v3` デフォルトプロフィール）へ欠損なく自動マイグレーションされること
- [ ] `StorageRepository` 抽象層・`OpponentProvider` 分離・`i18n` フック土台（`t()`）および内部ID英語スラッグ化が導入されていること
- [ ] GitHub Pages デプロイ用ワークフローおよび `AGENTS.md` / `README.md` / `docs/SPEC.md` / `docs/review-prompt.md` が新ビルド構成に同期されていること

## 検証結果

## メモ・未解決事項
- 本タスクでは「既存機能の完全移植＋拡張土台整備」に集中し、ナビゲーションの4タブ＋設定ギア再編やプロフィール切替UIなどの画面仕様変更は後続の Phase 1 各タスクで行う（レビュー差分の見通しを良くするため）。
- 旧 `src/karuta_lab.template.html`・`scripts/build.py`・ルート直置き生成物 `index.html`（Vite のエントリ `index.html` に置き換わる）の整理手順も本タスク内で完結させる。
