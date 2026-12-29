# React (TypeScript) + Vite + Tailwind CSS への技術基盤移行と拡張アーキテクチャ整備

- 作成日: 2026-12-29
- 完了日: （doneのみ記入）
- 対象ブランチ: feature/react-ts-vite-foundation
- 関連コミット: （ブランチ内のコミットのみ）
- 関連タスク:
  - [2026-12-28_settings-section-and-skin-migration.md](../todo/2026-12-28_settings-section-and-skin-migration.md)
  - [2026-12-29_local-multi-profile-and-backup.md](../todo/2026-12-29_local-multi-profile-and-backup.md)
  - [2026-12-29_english-localization-i18n.md](../todo/2026-12-29_english-localization-i18n.md)

## 背景
現在、アプリケーション全体が単一テンプレート（`src/karuta_lab.template.html` 約2,400行の手動DOM更新）＋外部CDN依存（Tailwind Play CDN / Chart.js / Lucide / confetti）＋ `scripts/build.py` による単一 `index.html` への画像 Base64 埋め込みで構成されている。
今後、[REQUIREMENTS.md](../../REQUIREMENTS.md) に定義した全16タスク（練習複数モード、イラスト92名・和風絵札・音声アセット拡充、親子複数プロフィール、日英i18n、全国ランキング、将来の PWA / Capacitor アプリ化）を高い保守性とパフォーマンスで積み上げるため、機能追加に先立つ Phase 0 として **React (TypeScript) + Vite + Tailwind CSS + Vitest** への技術基盤移行を実施する。

## 仕様・方針
1. **プロジェクト・ビルド・テスト構成の移行（CDN脱却・外部アセット化・Vitest導入）**:
   - React + TypeScript + Vite + Tailwind CSS（ローカルビルド）を導入し、Chart.js・Lucide Icons・canvas-confetti を npm パッケージ同梱へ切り替える（オフライン環境や将来の PWA / Capacitor 審査でも破綻しない構成）。
   - `assets/poets/` の歌人イラストは Base64 インライン埋め込みを廃止し、`public/assets/poets/` からの静的アセット配信＋遅延読み込み（`<img loading="lazy">`）へ切り替える（※将来の音声アセットはオンデマンド読み込み／次句プリロード方式とする）。
   - **Vitest** を導入し、`npm test`（`vitest run`）で UI 非依存のコアロジック（`v2/v1 → v3` マイグレーション、デッキ編成・枚数クランプ、反応速度・お手付き・空札見切り・バッジ/XP計算）を自動テストできるようにする。
   - GitHub Actions による GitHub Pages 自動デプロイワークフロー（`.github/workflows/deploy.yml` 等、`npm test` ＆ `npm run build` 実行後に `dist/` を配信）を整備する。
2. **現行機能の100%パリティ維持と共通コンポーネント化**:
   - 現行仕様（[SPEC.md](../../SPEC.md)）の全機能（4スキン、段階枚数・空札・出題セット、CPU 5段階、読み上げテンポ4段階、Web Speech API＋合成効果音、歌人召喚カットイン、Chart.js スタッツ分析、100首名鑑、詳細モーダル等）を退行なく React コンポーネントへ移植する。
   - `<KarutaCard />` や `<PoetCard />` を再利用可能なコンポーネントとして切り出し、反応速度計測はネイティブイベント発火時の `performance.now()` 基準を維持する。
3. **疎結合アーキテクチャと先回り基盤の組み込み**:
   - **`StorageRepository` 抽象層と複数プロフィール対応スキーマ（`v3`）**:
     - UI コンポーネントからの `localStorage` 直アクセスを禁止し、`StorageRepository` インターフェース経由とする。
     - [REQUIREMENTS.md](../../REQUIREMENTS.md) §2.3 のフィールド移行マッピング表に従い、`karuta_lab_state_v3`（`{ schemaVersion: 3, activeProfileId, profiles: { [id]: { meta, settings, matchStats, training, progression } } }`）を実装する。
     - 既存の `karuta_lab_state_v2` / `karuta_lab_state_v1` データが存在する場合は、初回ロード時にデフォルトプロフィールへ自動マイグレーションする。**マイグレーション後も旧キー（`v2` / `v1`）は削除せず読み取り専用バックアップとして残し**、データ全初期化実行時のみ `v3`・`v2`・`v1` すべてを削除する。
     - 通常対局（苦手札特訓・アシストON含む）はすべて `matchStats` に計上し、`matchStats.history[]` の新規レコードには `assistUsed: boolean`（対局開始時点または対局中の切替を含め、当該対局中に `showKimariji` または `showCardHint` が一度でも ON であった場合に `true`、終始両方 OFF の場合に `false` ※`hiraganaOnly`・`horizontalText` は含めない）を記録する。
   - **`OpponentProvider` / ゲームエンジンの分離**:
     - 将来のオンライン対戦等を見据え、対戦相手ロジック（ソロ／CPU）と計測ロジックを UI 描画から分離する。
   - **軽量 `i18n` フック土台と内部ID英語スラッグ化**:
     - `t(key)` による文言参照フック（初期辞書は `ja`、プロフィール初期 `settings.lang` は `navigator.language` 判定値を格納しつつ Phase 4 まで表示は `ja` フォールバック）と、日本語文字列に直結していた内部識別子（例: `poetClass` に対応する CSS クラス・内部スラッグ等）の分離を行い、後の英語対応タスクでの手戻りを防ぐ。
4. **開発ガイドライン・レビュー指示書の同期更新**:
   - ビルド・テスト方式の変更に伴い、`AGENTS.md`・`README.md`・`docs/review-prompt.md`・`docs/SPEC.md` 内のビルド／検証手順・ファイル構成記述を `npm test` / `npm run build`（Vite）基準へ更新する。

## 受け入れ条件（確認すること）
- [x] `npm test`（Vitest: `v2/v1 → v3` マイグレーション＆破損データ耐性・デッキ編成/上限クランプ・計測/判定エンジンのユニットテスト）がすべてパスすること
- [x] `npm run build`（TypeScript 型チェック＋Vite 本番ビルド）がエラー・警告なく成功し、外部 JS/CSS CDN なしで全画面が正常描画されること
- [x] `docs/SPEC.md` の全機能に対する 100% パリティ確認チェックリストを作成・検証し、本バックログの「検証結果」に記録されていること
- [x] 歌人ポートレート画像が Base64 インラインではなく外部アセットとして遅延読み込み（`loading="lazy"`）で表示されること
- [x] 既存の `karuta_lab_state_v2` / `v1` 保存データが [REQUIREMENTS.md](../../REQUIREMENTS.md) §2.3 の対応表どおり新スキーマ（`v3` デフォルトプロフィール）へ欠損なく自動マイグレーションされ、旧キーがロールバック用に保持されること（全初期化時のみ全削除）
- [x] `StorageRepository` 抽象層・`OpponentProvider` 分離・`i18n` フック土台（`t()`）および内部ID英語スラッグ化が導入されていること
- [x] GitHub Pages デプロイ用ワークフローおよび `AGENTS.md` / `README.md` / `docs/SPEC.md` / `docs/review-prompt.md` が新ビルド・テスト構成に同期されていること

## 検証結果
- **自動テスト (`npm test`)**: Vitest 4スイート・全17テストすべてパス（`deckBuilder.test.ts` 3件、`progression.test.ts` 4件、`migration.test.ts` 5件、`matchSessionEngine.test.ts` 5件）。
- **本番ビルド・バンドル検証 (`npm run build`)**: `tsc -b && vite build` がエラー・警告 0 件で成功。
  - 初回ロード資産 gzip 転送サイズ: `index.html` (0.40 kB) + `index.css` (8.47 kB) + `index.js` (119.91 kB) = **約 128.8 KB**（目標 350KB 以下を達成。Chart.js を含む `StatsView` は `React.lazy` により 69.86 kB の遅延チャンクとして分離）。
  - `dist/` 出力全ファイルに対する静的検査およびヘッドレスブラウザの Network 監視にて、外部 CDN URL（`cdn.tailwindcss.com`, `jsdelivr.net`, `unpkg.com`, `fonts.googleapis.com`）へのリクエスト 0 件、および `data:image/jpeg;base64` インライン埋め込み 0 件を確認。
- **`docs/` 全 Markdown 相対リンク検証**: 全23ファイルを検査し、リンク切れ 0 件を確認。
- **`docs/SPEC.md` 100% パリティ確認チェックリスト（本番ビルド `vite preview` + ヘッドレス Microsoft Edge 実ブラウザ検証済み、コンソールエラー 0 件・ランタイム例外 0 件・ネットワーク失敗 0 件）**:
  - [x] **世界観・歌人キャラクター**: 全100首データ（レアリティ `SSR/SR/R`、クラス英語スラッグ `emperor/grace/elegance/sage/solitary` → 日本語ラベル変換、二つ名、決め台詞）、描き下ろし8名の外部画像（`assets/poets/*.jpg`）表示と未作成92名のクラス別グラデーション＋頭文字クレストのフォールバック表示
  - [x] **推し歌人（パートナー）**: ホームバナー表示（初期値 #17 在原業平朝臣）、バナー・ギャラリー・詳細モーダルからの変更・セリフ読み上げ・トースト通知、対局ステージおよび結果モーダルへの反映
  - [x] **4画面ナビゲーション＋効果音トグル**: `ホーム / 対戦 / スタッツ / 歌人名鑑` 切替（対局中の別タブ移動時のタイマー・音声自動停止）、右上効果音 ON/OFF トグル＆トースト通知、モバイル幅 `360px` でも横スクロールや文字折り返し崩れがないこと（`innerWidth: 360, scrollWidth: 360`）
  - [x] **枚数・空札・出題セット設定**: 場札6段階（`5/10/20/30/50/100`）、空札6段階（`0/5/10/20/30/50`、`cardCount + karaCount <= 100` 自動クランプ＆上限超えボタン disabled）、出題セット5種（`featured/random/goshiki/kimariji12/weak`）および五色5カラーピッカー
  - [x] **対戦モード & 読み上げテンポ & キッズアシスト**: `OpponentProvider` 5段階（`solo/easy/normal/hard/master`）、テンポ4段階（`slow/normal/pro/fast`）、アシスト5項目（ひらがな表示、横書き／縦書き `vertical-rl` 切替、決まり字ハイライト、札ヒントバッジ、音声読み上げ ON/OFF）
  - [x] **着せ替えスキン4種**: `tatami` / `sakura` / `cyber`（`color-scheme: dark`） / `pastel` の即時切替と `StorageRepository` への永続化
  - [x] **対戦アリーナ・計測・演出**: 残り場札・山札・スコア・コンボ・お手付き HUD、文字送りプログレスバー、もう一度読む、空札スルー（手動回避・1,500ms 自動回避・場札あり時の誤スルーお手付き）、ネイティブイベント `performance.now()` 基準の反応速度算出（見切り取り時 `roundStartMs` 基準＆最小 `80ms` クランプ）、正解札獲得時のポップ演出＆歌人召喚カットイン（初回 `NEW! 名鑑登録` バッジ・絆Lv加算）、お手付きシェイク＆フィードバックバー、CPU 獲得処理、途中ヒント ON/OFF 切替、終了ボタン
  - [x] **ゲーミフィケーション & 結果モーダル**: XP 獲得・Lv・段位8段階更新、実績バッジ10種解除判定、獲得率 60% 以上での `canvas-confetti` 紙吹雪演出、結果モーダル（もういちど遊ぶ／スタッツを見る／ホーム）、`matchStats.history[]` への `assistUsed: boolean` 記録
  - [x] **スタッツ分析ラボ**: 6 KPI カード（0件時の `--%` / `--秒` ゼロ除算防止含む）、Chart.js 2グラフ（決まり字数別・直近15対局トレンド、スキン連動配色＆アンマウント時 `destroy()`）、実績バッジ10種一覧、全100首詳細テーブル（検索・決まり字/苦手/プレイ済みフィルタ・4種ソート・評価 S〜C）、苦手札特訓起動、JSON 出力、スタッツ初期化確認モーダル
  - [x] **歌人名鑑 & 詳細モーダル**: 全100首一覧（イラスト実装8名優先ソート、`<img loading="lazy">` 遅延読み込み、獲得済み `絆Lv.1〜10` 表示）、検索＋4種セレクトフィルタ、歌人・和歌詳細モーダル（ネイティブ `<dialog>` による `Escape` キー・背景クリック・閉じるボタンでのクローズ、和歌読み上げ、推し歌人設定）
  - [x] **`v2/v1 → v3` マイグレーション**: 実ブラウザ `localStorage` に `karuta_lab_state_v2` を投入してリロードし、`karuta_lab_state_v3`（デフォルトプロフィール）へ全項目欠損なく移行されること、および旧 `karuta_lab_state_v2` キーがロールバック用に非破壊保持されることを確認

## メモ・未解決事項
- 本タスクでは「既存機能の完全移植＋拡張土台・自動テスト整備」に集中し、ナビゲーションの4タブ＋設定ギア再編やプロフィール切替UIなどの画面仕様変更は後続の Phase 1 各タスクで行う（レビュー差分の見通しを良くするため）。
- 旧 `src/karuta_lab.template.html`・`scripts/build.py`・ルート直置き生成物 `index.html`（Vite のエントリ `index.html` に置き換わる）の整理手順も本タスク内で完結させる。
