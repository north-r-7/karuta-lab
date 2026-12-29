# 要件定義書（REQUIREMENTS.md）の策定とバックログ整合

- 作成日: 2026-12-29
- 完了日: （doneのみ記入）
- 対象ブランチ: docs/requirements-definition-and-roadmap
- 関連コミット: （ブランチ内のコミットのみ）
  - `2bc4caf` docs: define product requirements, architecture roadmap, and backlog updates
  - `6a565f9` docs(backlog): align backlog tasks with requirements definition
  - `b6218f0` docs(backlog): track requirements definition task with remaining action items

## 背景
本格的な機能拡張に先立ち、現行仕様（As-Is: `docs/SPEC.md`）と目指す姿（To-Be）・拡張アーキテクチャ方針・Non-Goals・ロードマップを `docs/REQUIREMENTS.md` として正式定義し、既存バックログ全16タスクをその方針に整合させる。

## 仕様・方針
- `docs/REQUIREMENTS.md` を新設し、プロダクトビジョン・画面情報設計・技術アーキテクチャ（React+TS+Vite+Vitest、StorageRepository、i18n、Firebase 参考ランキング）・非機能要件・Non-Goals・Phase 0〜4 ロードマップを定義する。
- `docs/SPEC.md` を現行仕様（As-Is）として最新化し、REQUIREMENTS.md への参照を追加する。
- 各バックログタスクを REQUIREMENTS.md の確定方針（ビルド/テスト基準・保存データモデル・IA・ロック範囲・責務分担・プライバシー配慮）に整合させる。

## 受け入れ条件（確認すること）
- [x] `docs/REQUIREMENTS.md` が作成され、AGENTS.md・backlog/README.md から参照されていること
- [x] `docs/SPEC.md` が現行実装と整合した As-Is 仕様になっていること（CPU遅延・空札1500ms・保存キー等をテンプレートと照合済み）
- [x] バックログ内の REQUIREMENTS.md との矛盾（下記レビュー指摘 1〜5）が解消されていること
- [x] 下記「残対応事項」の要件決定事項（6〜9）が REQUIREMENTS.md（および関連バックログ）に反映されていること
- [x] 下記「残対応事項」の Minor 事項（10〜14 および audio タスク旧記述）がすべて反映済みであること
- [ ] `docs/review-prompt.md` に基づく Claude レビューで `VERDICT: PASS` かつ `ACTION_REQUIRED: NO` であること

## 検証結果
- 2026-12-29 要件定義レビューを実施し、14件の指摘を抽出。
- 指摘 1〜5（整合性 Major）を `6a565f9` で対応済み:
  1. tutorial タスクのロック対象を「場札枚数・空札・上位CPU」のみに限定、チュートリアル枚数を5枚に統一
  2. Phase 0 以降のタスクの受け入れ条件を `npm run build` 基準に統一し、backlog/README.md に共通ルールを追記
  3. `state.settings` / `state.stats` / `localStorage` 直書き記述をプロフィール単位4領域（`settings` / `matchStats` / `training` / `progression`）へ置換
  4. settings タスク本文を REQUIREMENTS.md §1.2 の確定 IA（4タブ＋設定ギア、対戦タブ廃止、アリーナ遷移、設定項目）に合わせて書き直し
  5. 初心者／経験者モード選択・キッズプリセットの担当を tutorial タスクに、作成UI＋フックを profile タスクに分担
- 2026-12-29 オーナー判断を確定し、残対応事項 6〜14 および参考事項をすべて反映済み:
  6. `REQUIREMENTS.md` §2.3 に `v2/v1 → v3` の全フィールド対応表および「旧キー（`v2`/`v1`）はマイグレーション後も読み取り専用バックアップとして残し、全データ初期化時のみ全削除する」方針を明記（Phase 0 / profile タスクにも同期）。
  7. `matchStats` 計上対象を「チュートリアル対局のみ除外、通常対局（苦手札特訓・アシストON含む）はすべて計上（履歴に `assistUsed: boolean` を記録）」と確定し、`REQUIREMENTS.md` §2.3・§3.1-4 および Phase 0・tutorial タスクに反映。
  8. Phase 0 で Vitest（`npm test`）を導入し、コアロジック（マイグレーション・デッキ編成・計測判定・後続のJSONインポート検証）のユニットテストおよび `SPEC.md` 100%パリティ確認チェックリストを受け入れ条件に追加（`REQUIREMENTS.md` §2.1、`backlog/README.md`、Phase 0 / profile タスクに反映）。
  9. 全国ランキングを「コミュニティ参考ランキング」と位置づけ、`firestore.rules`＋クライアント検証でシンプルに運用（App Check は将来必要時のみ検討）、`VITE_FIREBASE_*` が公開クライアント設定値である旨と GitHub Pages の Firebase 承認済みドメイン登録・APIキーリファラー制限手順を `REQUIREMENTS.md` §2.5 およびランキングタスクに追記。
  10. 子ども向けプライバシー保護として、自由入力ニックネームの全国公開を廃止（恒久 Non-Goal §3.1-7 にも追加）し、「定型ワード／称号パーツの組み合わせ選択方式」＋端末からの自己記録削除ボタン＋Firebase 利用に関する簡易プライバシー案内に変更。
  11. ブラウザデータ消去や端末移行で匿名 `uid` が再発行されるとランキング記録の上書き・削除権は引き継がれず、JSON バックアップでも復元対象外である旨を `REQUIREMENTS.md` §2.3・§2.5・§3.2-2、ランキングタスク、profile タスクに明記。
  12. `REQUIREMENTS.md` §2.2（および Phase 0 タスク）で、画像は `<img loading="lazy">` による遅延読み込み、音声はオンデマンド読み込み／次句プリロードと正確に書き分け。
  13. `REQUIREMENTS.md` に §2.6「非機能要件（対応ブラウザ・画面幅360px〜・初回ロード gzip 350KB以下目標・コントラスト/タップ領域/キーボード操作の a11y 方針）」を追加。
  14. `navigator.language` による言語自動判定は初回デフォルトプロフィールおよび新規プロフィール作成時の `settings.lang` 初期値とし、作成後はプロフィールごとに独立保持する旨を `REQUIREMENTS.md` §2.4・i18n タスク・profile タスクに明記（i18n タスクの画面一覧も4タブ＋アリーナ構成に同期）。
  - 参考事項: `2026-12-28_competitive-karuta-recitation-audio.md` の旧記述「キャラ別 rate/pitch」を現行の「読み上げテンポ `tempoId` 別の `rate`/`pitch` 設定」に修正。
  - `docs/` 配下の全 Markdown 相対リンク検証を実施し、リンク切れ 0 件を確認。
- 本ブランチはドキュメントのみの変更のため、ビルド・ブラウザ検証は対象外。

## メモ・未解決事項

### 残対応事項（2026-12-29 時点 — すべて対応完了、再レビュー待ち）

#### [Major] 要件として決定・追記が必要（オーナー判断確定・反映済み）
- [x] **6. v2→v3 フィールド対応表の明記**: `REQUIREMENTS.md` §2.3 および Phase 0 / profile タスクにフィールド対応表と旧キー保持（全初期化時のみ全削除）を明記済み。
- [x] **7. `matchStats` 計上対象の定義**: チュートリアル対局のみ除外、通常対局（苦手札特訓・アシストON含む）はすべて計上（`history` に `assistUsed` 記録）と決定し、`REQUIREMENTS.md` §2.3 および tutorial / Phase 0 タスクに反映済み。
- [x] **8. 自動テスト方針**: Phase 0 で Vitest（`npm test`）導入＋コアロジックテスト＋`SPEC.md` パリティチェックリスト必須化を決定し、`REQUIREMENTS.md` §2.1・`backlog/README.md`・Phase 0 / profile タスクに反映済み。
- [x] **9. ランキング不正対策の現実化**: 「コミュニティ参考ランキング」としての位置づけ、`firestore.rules`＋クライアント検証運用（App Check は将来検討）、公開設定値 `VITE_FIREBASE_*` の注記および GitHub Pages 承認済みドメイン登録手順を `REQUIREMENTS.md` §2.5・ランキングタスクに追記済み。

#### [Minor] 改善提案（すべて反映済み）
- [x] **10. 子ども向けプライバシー**: 自由入力ニックネーム公開を廃止し「定型ワード／称号パーツの組み合わせ選択方式」＋自己削除ボタン＋簡易プライバシー案内に変更済み（`REQUIREMENTS.md` §2.5・§3.1-7・ランキングタスク）。
- [x] **11. 匿名 uid の制約明記**: データ消去／端末移行時にランキング所有権が失われ JSON バックアップでも復元対象外である旨を `REQUIREMENTS.md` §2.3・§2.5・§3.2-2・ランキング／profile タスクに明記済み。
- [x] **12. §2.2 の表現修正**: 画像は `loading="lazy"` 遅延読み込み、音声はオンデマンド読み込み／次句プリロードと書き分け済み。
- [x] **13. 非機能要件の追加**: `REQUIREMENTS.md` §2.6 に対応ブラウザ／画面幅・初回ロードサイズ目標・a11y 方針を追加済み。
- [x] **14. 言語初期値とプロフィールの関係**: 初回および新規プロフィール作成時の初期値として `navigator.language` を適用し、作成後はプロフィール別 `settings.lang` を優先する旨を `REQUIREMENTS.md` §2.4・i18n／profile タスクに明記済み。

#### 参考（対応済み）
- [x] audio タスク本文の旧仕様「キャラ別 rate/pitch」記述を現行の「読み上げテンポ `tempoId` 別の `rate`/`pitch` 設定」に修正済み。
