# 要件定義書（REQUIREMENTS.md）の策定とバックログ整合

- 作成日: 2026-12-29
- 完了日: （doneのみ記入）
- 対象ブランチ: docs/requirements-definition-and-roadmap
- 関連コミット: （ブランチ内のコミットのみ）
  - `2bc4caf` docs: define product requirements, architecture roadmap, and backlog updates
  - `6a565f9` docs(backlog): align backlog tasks with requirements definition

## 背景
本格的な機能拡張に先立ち、現行仕様（As-Is: `docs/SPEC.md`）と目指す姿（To-Be）・拡張アーキテクチャ方針・Non-Goals・ロードマップを `docs/REQUIREMENTS.md` として正式定義し、既存バックログ全16タスクをその方針に整合させる。

## 仕様・方針
- `docs/REQUIREMENTS.md` を新設し、プロダクトビジョン・画面情報設計・技術アーキテクチャ（React+TS+Vite、StorageRepository、i18n、Firebase ランキング）・Non-Goals・Phase 0〜4 ロードマップを定義する。
- `docs/SPEC.md` を現行仕様（As-Is）として最新化し、REQUIREMENTS.md への参照を追加する。
- 各バックログタスクを REQUIREMENTS.md の確定方針（ビルド基準・保存データモデル・IA・ロック範囲・責務分担）に整合させる。

## 受け入れ条件（確認すること）
- [x] `docs/REQUIREMENTS.md` が作成され、AGENTS.md・backlog/README.md から参照されていること
- [x] `docs/SPEC.md` が現行実装と整合した As-Is 仕様になっていること（CPU遅延・空札1500ms・保存キー等をテンプレートと照合済み）
- [x] バックログ内の REQUIREMENTS.md との矛盾（下記レビュー指摘 1〜5）が解消されていること
- [ ] 下記「残対応事項」の要件決定事項（6〜9）が REQUIREMENTS.md に反映されていること
- [ ] 下記「残対応事項」の Minor 事項（10〜14）が反映済み、または別タスクとして `todo/` に起票済みであること
- [ ] `docs/review-prompt.md` に基づく Claude レビューで `VERDICT: PASS` かつ `ACTION_REQUIRED: NO` であること

## 検証結果
- 2026-12-29 要件定義レビューを実施し、14件の指摘を抽出。
- 指摘 1〜5（整合性 Major）を `6a565f9` で対応済み:
  1. tutorial タスクのロック対象を「場札枚数・空札・上位CPU」のみに限定、チュートリアル枚数を5枚に統一
  2. Phase 0 以降のタスクの受け入れ条件を `npm run build` 基準に統一し、backlog/README.md に共通ルールを追記
  3. `state.settings` / `state.stats` / `localStorage` 直書き記述をプロフィール単位4領域（`settings` / `matchStats` / `training` / `progression`）へ置換
  4. settings タスク本文を REQUIREMENTS.md §1.2 の確定 IA（4タブ＋設定ギア、対戦タブ廃止、アリーナ遷移、設定項目）に合わせて書き直し
  5. 初心者／経験者モード選択・キッズプリセットの担当を tutorial タスクに、作成UI＋フックを profile タスクに分担
- 本ブランチはドキュメントのみの変更のため、ビルド・ブラウザ検証は対象外。

## メモ・未解決事項

### 残対応事項（2026-12-29 時点）

#### [Major] 要件として決定・追記が必要（オーナー判断待ち）
- [ ] **6. v2→v3 フィールド対応表の明記**: `xp` / `unlockedBadges` → `progression`、`perPoem` / `history` / `totalGames` 等 → `matchStats`、`skinId` 等の設定 → `settings`、`partnerPoemId` の配置先などを REQUIREMENTS.md §2.3 または Phase 0 タスクに明記する。移行後に旧キー（`karuta_lab_state_v2` / `v1`）を削除するか、ロールバック用に残すかも決定する。
- [ ] **7. `matchStats` 計上対象の定義**: チュートリアル対局、アシストON（決まり字ハイライト／ヒントバッジ）での対局、苦手札特訓を実戦スタッツに含めるか（除外／フラグ付き記録）を決定し、REQUIREMENTS.md §2.3 に追記する。tutorial タスクのメモはこの決定を参照している。
- [ ] **8. 自動テスト方針**: Phase 0（約2,400行の全面移植＋100%パリティ）の安全網として、Vitest 等によるユニットテスト（マイグレーション、インポート時スキーマ検証、計測エンジン）を Phase 0 受け入れ条件に追加するか決定する。SPEC.md 機能一覧ベースのパリティ確認チェックリストの作成も検討する。
- [ ] **9. ランキング不正対策の現実化**: 匿名認証では uid を無制限に作れ、Firestore Rules だけではタイムの真正性・レート制限は担保できない。App Check 導入の要否、または「参考ランキング」としての期待値調整を決定する。あわせて `VITE_FIREBASE_*` は公開値である旨の注記、GitHub Pages ドメインの Firebase 承認済みドメイン登録手順を追記する。

#### [Minor] 改善提案（反映または別タスク起票）
- [ ] **10. 子ども向けプライバシー**: 自由入力ニックネームの全国公開の再検討（定型語の組み合わせ選択方式等）、通報／削除手段、プライバシーポリシー（Firebase 利用明示）、ランキング登録データの削除方法。
- [ ] **11. 匿名 uid の制約明記**: ブラウザデータ消去でランキング記録の所有権が失われ、JSON バックアップでは復元できない旨を Non-Goals または注意事項に記載する。
- [ ] **12. §2.2 の表現修正**: 音声に `loading="lazy"` は適用できないため、画像は遅延読み込み、音声はプリロード／オンデマンド読み込みと書き分ける。
- [ ] **13. 非機能要件の追加**: 対応ブラウザ／OS、初回ロードサイズ目標、a11y（キーボード操作・コントラスト）方針を REQUIREMENTS.md に1節追加する。
- [ ] **14. 言語初期値とプロフィールの関係**: `navigator.language` の自動判定値を新規プロフィールの初期値とするか等、i18n タスクとプロフィール設定の関係を明記する。

#### 参考（今回スコープ外で気付いた軽微事項）
- audio タスク本文に旧仕様の「キャラ別 rate/pitch」記述が残っている（現行はテンポ `tempoId` 方式）。上記対応時に合わせて修正する。
