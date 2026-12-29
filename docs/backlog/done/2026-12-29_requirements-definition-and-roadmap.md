# 要件定義書（REQUIREMENTS.md）の策定とバックログ整合

- 作成日: 2026-12-29
- 完了日: 2026-12-29
- 対象ブランチ: docs/requirements-definition-and-roadmap
- 関連コミット: （ブランチ内のコミットのみ）
  - `2bc4caf` docs: define product requirements, architecture roadmap, and backlog updates
  - `6a565f9` docs(backlog): align backlog tasks with requirements definition
  - `b6218f0` docs(backlog): track requirements definition task with remaining action items
  - `2c515a6` docs(requirements): resolve review items 6-14 and sync backlog tasks
  - `2420148` docs(requirements): resolve minor review items on unlock priority and assistUsed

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
- [x] `docs/review-prompt.md` に基づく Claude レビューで `VERDICT: PASS` かつ `ACTION_REQUIRED: NO` であること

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
- 2026-12-29 再レビュー（`2c515a6`）の `[Minor]` 指摘 3 件をすべて修正済み:
  1. `2026-12-29_local-multi-profile-and-backup.md` L20 の領域説明を `REQUIREMENTS.md` §2.3 の定義に合わせて `settings`（全解放フラグ `allUnlocked` 等）・`progression`（段階アンロック進捗 `unlockStep` / `onboardingDone` 等）に統一。
  2. `REQUIREMENTS.md` §2.3 および `2026-12-29_tutorial-and-progressive-feature-unlock.md` に全解放の優先判定ルール（「`settings.allUnlocked === true` の場合は `progression.unlockStep` に関わらず全対局設定を解放扱いとし、マイグレーション時も `unlockStep: 1` のまま `allUnlocked = true` で全解放する」単一ルール）を明記。
  3. `REQUIREMENTS.md` §2.3・Phase 0 タスク・tutorial タスクにて `assistUsed` を「対局開始時点または対局中の切替を含め、当該対局中に `showKimariji` または `showCardHint` が一度でも ON であった場合に `true`、終始両方 OFF の場合に `false`（`hiraganaOnly`・`horizontalText` は含めない）」と厳密に定義。あわせて `REQUIREMENTS.md` §2.1 冒頭文（L50）に `+ Vitest` を追記。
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


## レビュー結果（Claude / 2026-12-29 / 2c515a6）

VERDICT: PASS
ACTION_REQUIRED: YES

### 概要
- 確認ブランチ: docs/requirements-definition-and-roadmap
- コミット: 2c515a6
- 判定: VERDICT: PASS / ACTION_REQUIRED: YES
- 判定理由: 前回指摘 6〜14 はすべて REQUIREMENTS.md および関連バックログに反映され、`docs/` 配下の相対リンク切れは 0 件、`ニックネーム`・`キャラ別 rate/pitch` 等の旧記述の残存もありません。[Blocker] / [Major] はありません。ただし文書間の軽微な不整合（[Minor]）が 3 件あり、修正または `todo/` への引き継ぎが未了のため ACTION_REQUIRED は YES とします。

---

### 指摘事項一覧

#### [Blocker]
- なし

#### [Major]
- なし

#### [Minor]
- `docs/backlog/todo/2026-12-29_local-multi-profile-and-backup.md:20`
  - 理由: `settings` の説明に「アンロック状態等」とあるが、REQUIREMENTS.md §2.3（L86・L89）の対応表では `unlockStep` / `onboardingDone` は `progression`、`allUnlocked`（全解放フラグ）のみ `settings` に置く定義であり、tutorial タスクも解放状態は `progression` に保存すると記載している。領域の帰属を取り違えて実装されるおそれがある。
  - 改善案: profile タスクの当該行を「`settings`（ひらがな表示・スキン・テンポ・全解放フラグ等）」「`progression`（XP・段位・バッジ・ポイント・アンロック進捗等）」に修正する。
  - 状態: 未対応（要修正または `docs/backlog/todo/` への起票が必要）
- `docs/REQUIREMENTS.md:86,89`
  - 理由: 全解放が `settings.allUnlocked`（旧 `totalGames > 0` なら `true`）と `progression.unlockStep`（同条件で最大値）の二重管理になっており、どちらが正かが定義されていない。経験者モードの全解放ボタンがどちらを更新するか、片方だけ更新された場合の解釈が実装時にぶれる。
  - 改善案: 「全解放は `allUnlocked` が `true` なら `unlockStep` に関わらず全解放扱い」等の優先ルールを §2.3 または tutorial タスクに 1 行明記するか、どちらか一方に統一する。
  - 状態: 未対応（要修正または `docs/backlog/todo/` への起票が必要）
- `docs/REQUIREMENTS.md:91`（および `docs/backlog/todo/2026-12-29_tutorial-and-progressive-feature-unlock.md:54`）
  - 理由: `assistUsed` の定義が「`showCardHint` 等の使用有無」と曖昧。`showKimariji`（決まり字ハイライト）や `hiraganaOnly` を含めるか、対局中に切り替えた場合の扱いが不明で、後続の打ち筋診断（`matchStats` を入力とする）の判定がぶれる。あわせて §2.1 冒頭（L50）の移行先記述は Vitest が含まれておらず、見出し・箇条書きと不一致。
  - 改善案: `assistUsed` を「対局開始時点で `showKimariji` または `showCardHint` が ON」等の判定式で明文化し、L50 の記述に Vitest を追記する。
  - 状態: 未対応（要修正または `docs/backlog/todo/` への起票が必要）

---

### 検証チェックリスト（確認した観点）
- [x] 受け入れ条件の充足: 本タスクの受け入れ条件 5 件はチェック済みで、反映内容を実ファイルで確認した。残る 1 件（Claude レビュー PASS かつ ACTION_REQUIRED: NO）は本レビューと Minor 解消後に確定する。
- [x] 前回指摘および Minor 指摘の解消・バックログ化確認: 指摘 6〜14 と audio タスクの旧記述が解消されていることを REQUIREMENTS.md §2.1〜2.6・§3.1-4/7・§3.2-2 と各タスクで確認した。今回の [Minor] 3 件は未解消。
- [x] ビルド整合性・`index.html` の最新化確認: 本ブランチはドキュメントのみの変更で、`src/`・`data/`・`assets/` の差分はなく対象外。AGENTS.md・review-prompt.md の `build.py` 記述は Phase 0 完了時に同期する方針で、REQUIREMENTS §2.1 と Phase 0 タスクに明記されており矛盾しない。
- [x] ゲーム状態管理・タイマー／音声・Chart.js リソース破棄の確認: コード変更なしのため対象外。
- [x] 競技かるたロジック・計測・`poems.json` 整合性の確認: コード変更なしのため対象外。SPEC.md の CPU 遅延値・空札 1500ms・保存キーは前回確認済みでこのコミットでの変更なし。
- [x] `localStorage` 後方互換・空状態・エッジケースの確認: v2/v1→v3 対応表で `verticalText`→`horizontalText` 反転、`partnerPoemId` / `tempoId` の未定義デフォルト、旧キー保持（全初期化時のみ全削除）、`history` 既存レコードの `assistUsed` 未定義許容を確認した。
- [x] 4スキン（CSS変数）・レスポンシブ・縦書き／ひらがな表示の確認: コード変更なし。非機能要件 §2.6 に 360px〜・`cyber` 含むコントラスト方針が定義されていることを確認した。

## レビュー結果（Claude / 2026-12-29 / 2420148）

VERDICT: PASS
ACTION_REQUIRED: NO

### 概要
- 確認ブランチ: docs/requirements-definition-and-roadmap
- コミット: 2420148
- 判定: VERDICT: PASS / ACTION_REQUIRED: NO
- 判定理由: 前回（`2c515a6`）の [Minor] 3 件がすべて修正されており、新規指摘はありません。`docs/` 配下の相対リンク切れも 0 件です。

---

### 指摘事項一覧

#### [Blocker]
- なし

#### [Major]
- なし

#### [Minor]
- なし
  - 前回 [Minor] 1（`docs/backlog/todo/2026-12-29_local-multi-profile-and-backup.md:20` の領域帰属）: `settings`（全解放フラグ `allUnlocked` 等）と `progression`（`unlockStep` / `onboardingDone` 等）に修正済みで、REQUIREMENTS §2.3 の対応表と一致。対応済み。
  - 前回 [Minor] 2（`docs/REQUIREMENTS.md:86,89` の全解放の二重管理）: `allUnlocked === true` ならば `unlockStep` の値に関わらず全解放、`false` のときのみ `unlockStep` で段階解放、という優先ルールを §2.3 に明記済み。tutorial タスクの仕様・受け入れ条件・マイグレーション記述（`totalGames > 0` → `allUnlocked = true`）も同じ内容に揃っている。`unlockStep` の新規初期値も `1` に統一済み。対応済み。
  - 前回 [Minor] 3（`assistUsed` の曖昧さと §2.1 の Vitest 表記）: 「当該対局中に `showKimariji` または `showCardHint` が一度でも ON なら `true`、終始両方 OFF なら `false`。`hiraganaOnly`・`horizontalText` は含めない」と §2.3・Phase 0 タスク・tutorial タスクで同一に定義済み。§2.1 冒頭も `+ Vitest` に修正済み。対応済み。

---

### 検証チェックリスト（確認した観点）
- [x] 受け入れ条件の充足: 本タスクの受け入れ条件のうち、最後の 1 件（Claude レビュー PASS かつ ACTION_REQUIRED: NO）が本レビューで満たされる。ほかの 5 件はチェック済みで、反映内容を実ファイルで確認した。
- [x] 前回指摘および Minor 指摘の解消・バックログ化確認: 前回 [Minor] 3 件の解消を上記のとおり実ファイルで確認した。未解消の [Minor] はなく、引き継ぎが必要な項目もない。
- [x] ビルド整合性・`index.html` の最新化確認: 本ブランチはドキュメントのみの変更で、`src/`・`data/`・`assets/` の差分はなく対象外。
- [x] ゲーム状態管理・タイマー／音声・Chart.js リソース破棄の確認: コード変更なしのため対象外。
- [x] 競技かるたロジック・計測・`poems.json` 整合性の確認: コード変更なしのため対象外。
- [x] `localStorage` 後方互換・空状態・エッジケースの確認: 旧データからの移行時の `allUnlocked` / `onboardingDone` の初期値、`unlockStep: 1` の既定値、`assistUsed` の未定義許容に矛盾がないことを確認した。
- [x] 4スキン（CSS変数）・レスポンシブ・縦書き／ひらがな表示の確認: コード変更なし。非機能要件 §2.6 の方針に変更なし。