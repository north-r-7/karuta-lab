# 親子共用ローカルプロフィール切替とJSONバックアップ出力・復元（インポート）

- 作成日: 2026-12-29
- 完了日: 2026-12-31
- 対象ブランチ: feature/local-multi-profile-and-backup
- 関連コミット:
  - `a9d2bbf` feat(profile): add local multi-profile switching and JSON backup restore
  - `61e532d` docs(backlog): record implementation commit hash
  - `e509fb3` fix(profile): address review minor findings on i18n keys and blob URL revoke
  - `3399989` docs(backlog): record review fix commit hash
- 関連タスク:
  - [2026-12-29_react-ts-vite-foundation.md](../done/2026-12-29_react-ts-vite-foundation.md)
  - [2026-12-28_settings-section-and-skin-migration.md](../done/2026-12-28_settings-section-and-skin-migration.md)
  - [2026-12-29_tutorial-and-progressive-feature-unlock.md](../todo/2026-12-29_tutorial-and-progressive-feature-unlock.md)

## 背景
『百人一首 KARUTA LAB』は親子（幼児〜小学生と大人）で遊べることをコアコンセプトとしている。1台のタブレットやスマートフォンを家族で共有する場合、単一のセーブデータしかないと「子どものひらがな5枚練習」と「親・経験者の競技50枚＆ミリ秒反応速度スタッツ・苦手札分析・段階アンロック進捗」が混ざってしまう。
また、アカウント登録不要のローカル保存（`localStorage`）を基本とするため、ブラウザのキャッシュ消去や端末買い替え時にデータを守れるバックアップ復元機能が必要である（[REQUIREMENTS.md](../../REQUIREMENTS.md) 参照）。

## 仕様・方針
1. **ローカル複数プロフィール管理・切替 UI**:
   - 最大5枠までのローカルプロフィール（表示名、推し歌人アイコン、作成日）を作成・編集・切替・削除できるようにする。
   - ヘッダー（またはホーム上部）から現在のアクティブプロフィールが一目で分かり、2タップ以内で家族の別プロフィールへ切り替えられるようにする。
   - プロフィールごとに `settings`（ひらがな表示・スキン・テンポ・全解放フラグ `allUnlocked` 等）、`matchStats`（実戦スタッツ）、`training`（暗記・札流し・マイ語呂）、`progression`（XP・段位・バッジ・ポイント・段階アンロック進捗 `unlockStep` / `onboardingDone` 等）を完全に独立保持する。
   - 最後の1枠は削除不可とし、削除操作には誤操作防止の確認モーダルを設ける（データ初期化も「現在のプロフィールのみ初期化」と、`v3` およびロールバック用旧キー `v2` / `v1` をすべて消去する「全データ初期化」を明確に区別する）。
   - 新規プロフィール作成時の初期言語 `settings.lang` は `navigator.language` の自動判定値（`ja` 系なら `'ja'`、それ以外は `'en'`）を設定する。
2. **JSON バックアップ出力 & スキーマ検証付きインポート（復元）**:
   - 設定画面のデータ管理セクションから、全プロフィール（または選択プロフィール）のデータを JSON ファイルとしてエクスポートできるようにする。
   - JSON ファイルを選択してインポート（復元）する機能を実装する。インポート時は TypeScript 型／バリデーション関数で JSON 構造・数値範囲・文字列長を厳格に検証し、不正ファイルや破損 JSON の場合は既存データを破壊せずエラーメッセージを表示する。
   - ※バックアップ・復元の対象はローカル保存データのみであり、将来の全国ランキング用 Firebase 匿名認証 `uid`（ランキング記録の上書き・削除権）は復元対象外である旨をデータ管理画面の注記に含める。
3. **安全性（XSS・例外耐性・自動テスト）**:
   - プロフィール名やインポートデータ内の文字列はすべてプレーンテキストとして扱い（また全国ランキング等へ外部送信しない）、スクリプト注入等が起きないよう安全に描画・検証する。
   - JSON インポート検証ロジック（正常系・破損JSON・スキーマ違反・境界値）に対する Vitest ユニットテストを追加する。

## 受け入れ条件（確認すること）
- [x] プロフィールの新規作成（最大5枠）・名前編集・切替・削除が正常に動作し、`StorageRepository` 経由で永続化されること
- [x] プロフィールを切り替えた際、設定（スキン・ひらがな表示等）・推し歌人・スタッツ・XP/バッジがそれぞれのデータに即座に切り替わり、混在しないこと
- [x] JSON バックアップのエクスポートと、エクスポートした JSON からのインポート（復元）が正常に動作すること
- [x] 破損した JSON やスキーマ外の不正ファイルをインポートしようとした際、アプリがクラッシュせず既存データが保護され、そのバリデーションに対する Vitest ユニットテスト（`npm test`）がパスすること
- [x] 4スキンおよびモバイル／PC 画面幅でプロフィール切替UI・モーダルが崩れないこと
- [x] 仕様変更内容を `docs/SPEC.md` に反映し、`npm test` ＆ `npm run build` でエラーがないこと

## 検証結果
- **自動テスト (`npm test`)**: Vitest 6スイート・全25テストすべてパス（新規追加 `src/storage/__tests__/profileAndBackup.test.ts` 6テストを含む：最大5枠上限・初期言語 `navigator.language` 判定・設定/戦績/練習/進行データの完全分離・削除フォールバック＆最後の1枠削除拒否・現枠のみ初期化と全データ初期化 `v3/v2/v1` 全消去の分離・全枠/単体バックアップ往復および生 `AppStorageStateV3` JSON 受理・破損JSON／サイズ超過／6枠超過／範囲外数値／制御文字／プロトタイプ汚染／XSS文字列の厳格検証）。
- **本番ビルド (`npm run build`)**: `tsc -b && vite build` がエラー・警告 0 件で成功。初回ロード資産 gzip 転送サイズは `index.html` (0.40 kB) + `index.css` (9.22 kB) + `index.js` (136.29 kB) = **約 145.9 KB**（目標 350KB 以下を維持、`StatsView` は 69.50 kB 遅延チャンク）。
- **実ブラウザ動作確認（`vite preview` + ヘッドレス Microsoft Edge CDP 自動検証、コンソールエラー 0 件・ランタイム例外 0 件・ネットワーク失敗 0 件）**:
  - ヘッダー右上およびホーム画面バナーのプロフィールボタン（1タップ目）から `ProfileManagerModal`（ネイティブ `<dialog>`）が開き、別プロフィールをタップ（2タップ目）すると即座にスキン・ひらがな表示・推し歌人・戦績が切り替わり混在しないことを確認。
  - 最大5枠までの新規作成、5/5 到達時の追加上限メッセージ表示、名前・推し歌人編集、削除確認ビュー経由の削除、および残り1枠時の削除ボタン `disabled` 保護を確認。
  - 設定画面「プロフィール・データ管理」セクションにて、破損 JSON ファイル選択時にインライン `role="alert"` エラーが表示され既存データが保護されること、および正常なバックアップ JSON 選択時に `BackupImportConfirmModal` 経由で新規枠追加／上書き復元が行えること、Firebase 匿名認証 `uid` 非復元の注記が表示されていることを確認。
  - 全4スキン（`tatami` / `sakura` / `cyber` / `pastel`）および小型スマホ幅（`360x800`）〜デスクトップ幅（`1280x900`）でホーム・プロフィールモーダル・設定画面を検査し、横スクロールや崩れゼロ（すべて `innerWidth: 360, scrollWidth: 360`）を確認。
- **`docs/` 全 Markdown 相対リンク検証**: 全24ファイルを検査し、リンク切れ 0 件を確認。
- **2026-12-30 レビュー指摘（`61e532d`）の `[Minor]` 4件への対応**:
  1. `docs/backlog/in-progress/2026-12-29_local-multi-profile-and-backup.md`: 「関連コミット」欄に混入していた BEL 制御文字（`0x07`）を除去して `` `a9d2bbf` `` に修正し、`` `61e532d` `` および本修正コミットを追記。
  2. `src/i18n/ja.ts` / `src/components/ProfileManagerModal.tsx` / `src/storage/localStorageAdapter.ts` / `src/storage/migration.ts`: 既定プロフィール名テンプレートを i18n 辞書キー `'profile.defaultName'`（`'プレイヤー{n}'`）へ切り出し、`t()` / `translate(lang, ...)` 経由で解決するよう統一。
  3. `src/i18n/ja.ts` / `src/components/ProfileManagerModal.tsx`: 全角コロン置換（`.replace('：', '')`）を廃止し、専用 i18n キー `'modal.profile.currentZukanPartnerBadge'`（`'現在設定中'`）を使用（あわせて `BackupImportConfirmModal` の日時ロケールも `lang` 連動に改善）。
  4. `src/hooks/useKarutaApp.ts`: `triggerJsonDownload` で `<a style="display:none">` を `document.body` に一時追加してクリック後に削除し、`URL.revokeObjectURL(url)` を `setTimeout(..., 1000)` で遅延実行する方式に修正（アンマウント時の `clearTimeout` ＋即時 `revokeObjectURL` クリーンアップも実装）。
  - 修正後に `npm test`（25/25 パス）および `npm run build`（警告・エラーなし）を再検証済み。

## メモ・未解決事項
- 先行タスク [2026-12-29_react-ts-vite-foundation.md](../done/2026-12-29_react-ts-vite-foundation.md) で定義した `StorageRepository` の複数プロフィールスキーマの上に UI とインポート検証ロジックを実装する。
- **責務分担**: 新規プロフィール作成時の「初心者／経験者モード選択」および「キッズ向け初期プリセット（ひらがなON・ゆっくり・ヒントON）」の適用は後続の [2026-12-29_tutorial-and-progressive-feature-unlock.md](../todo/2026-12-29_tutorial-and-progressive-feature-unlock.md) が担当する。本タスクではプロフィール作成UI（名前・アイコン）と、作成直後にオンボーディング処理を差し込めるフック（`useKarutaApp` の `onProfileCreated` / `newlyCreatedProfileId` / `clearNewlyCreatedProfile`）までを用意済み。


## レビュー結果（Claude / 2026-12-30 / 61e532d）

VERDICT: PASS
ACTION_REQUIRED: YES

### 概要
- 確認ブランチ: feature/local-multi-profile-and-backup
- コミット: 61e532d（a9d2bbf feat + 61e532d docs）
- 判定: VERDICT: PASS / ACTION_REQUIRED: YES
- 判定理由: Blocker/Major はなし。`npm test`（25件）・`npm run build` は成功。ただし未対応の Minor が 4 件あり、修正または `docs/backlog/todo/` への起票が必要。

---

### 指摘事項一覧

#### [Blocker]
- なし

#### [Major]
- なし

#### [Minor]
- ファイル:行番号: `docs/backlog/in-progress/2026-12-29_local-multi-profile-and-backup.md:7`
  - 理由: 関連コミット行の先頭に制御文字 BEL（0x07）が混入している（`a9d2bbf` の `\a` がエスケープ解釈されたもの）。また 61e532d が関連コミットに未記載。
  - 状態: 未対応（要修正）
- ファイル:行番号: `src/components/ProfileManagerModal.tsx:99`、`src/storage/localStorageAdapter.ts:194`
  - 理由: 既定のプロフィール名 `プレイヤー{n}` が日本語ハードコードで、`t()` を経由していない（英語設定でも日本語になる）。AGENTS の i18n 方針に反する。
  - 状態: 未対応（要修正または `docs/backlog/todo/` への起票が必要）
- ファイル:行番号: `src/components/ProfileManagerModal.tsx:416-421`
  - 理由: `t('modal.profile.currentZukanPartner', { author: '' }).replace('：', '')` は、翻訳文字列から全角コロンを除去する脆い実装。言語を追加すると壊れる。専用の i18n キーにすべき。
  - 状態: 未対応（要修正または `docs/backlog/todo/` への起票が必要）
- ファイル:行番号: `src/hooks/useKarutaApp.ts:76`
  - 理由: `URL.revokeObjectURL(url)` を `a.click()` の直後に同期で呼んでいる。ブラウザによってはダウンロード開始前に URL が無効化される恐れがある。`setTimeout` で遅延 revoke し、`a` を DOM に追加／削除するのが安全。
  - 状態: 未対応（要修正または `docs/backlog/todo/` への起票が必要）

---

### 検証チェックリスト（確認した観点）
- [x] 受け入れ条件の充足: 全項目が実装され、テストとコードで裏付けを確認。最大5枠、最後の1枠の削除不可、プロフィール別データ分離、現プロフィールのみ初期化と全初期化の区別を確認。
- [x] 前回指摘および Minor 指摘の解消・バックログ化確認: 初回レビューのため前回指摘なし。今回の Minor は上記のとおり未対応。
- [x] ビルド・テスト整合性: `npm test` 6スイート25テスト成功、`npm run build` 成功（警告なし）。外部 CDN 依存の混入なし。
- [x] ゲーム状態管理・タイマー／音声: プロフィール切替・全データ復元・全初期化時に `stopActiveSessionForProfileChange` で対局を中断し、音声停止とモーダル閉鎖を行っている。トーストのタイマーは既存のクリア処理を維持。
- [x] 競技かるたロジック・計測: 本差分は対象外。`cardCount + karaCount <= 100` と `assistUsed` の型検証はバックアップ検証に含まれている。
- [x] StorageRepository・マイグレーション・空状態: UI から `localStorage` を直接参照していない。v2/v1 は非破壊保持し、全初期化でのみ v3/v2/v1 を削除。破損 JSON・サイズ超過（2MB）・6枠以上・`__proto__`・制御文字・範囲外数値を拒否し、`replaceAllProfiles` でも再サニタイズする二重防御になっている。
- [x] UI・i18n・アクセシビリティ・安全性: ネイティブ `<dialog>` の `ModalDialog` 経由で Escape クローズに対応。`dangerouslySetInnerHTML` の使用なし、プロフィール名はプレーンテキストで描画。i18n の例外は上記 Minor のとおり。


## レビュー結果（Claude / 2026-12-31 / 3399989）

VERDICT: PASS
ACTION_REQUIRED: NO

### 概要
- 確認ブランチ: feature/local-multi-profile-and-backup
- コミット: 3399989（e509fb3 fix + 3399989 docs）
- 判定: VERDICT: PASS / ACTION_REQUIRED: NO
- 判定理由: 前回の Minor 4件がすべてコードで解消されたことを確認。Blocker/Major/Minor は0件。`npm test`（25件）・`npm run build` 成功。

---

### 指摘事項一覧

#### [Blocker]
- なし

#### [Major]
- なし

#### [Minor]
- なし
  - 前回指摘1（BEL 混入・関連コミット漏れ）: 解消済み。7行目を修正し 61e532d・e509fb3 を記載。
  - 前回指摘2（既定名のハードコード）: 解消済み。`profile.defaultName` キーを `translate()` 経由で利用（`ProfileManagerModal`・`localStorageAdapter`・`migration`）。
  - 前回指摘3（`.replace('：','')`）: 解消済み。専用キー `modal.profile.currentZukanPartnerBadge` に置換。
  - 前回指摘4（blob URL の即時 revoke）: 解消済み。`<a>` を DOM に追加して click 後に削除し、1秒後に遅延 revoke。アンマウント時は `clearTimeout` と即時 revoke でクリーンアップ。

---

### 検証チェックリスト（確認した観点）
- [x] 受け入れ条件の充足: 全項目が引き続き充足。
- [x] 前回指摘および Minor 指摘の解消・バックログ化確認: 4件すべてコード修正で解消。起票が必要な未解消 Minor はなし。
- [x] ビルド・テスト整合性: `npm test` 6スイート25テスト成功、`npm run build` 成功。
- [x] タイマー／リソース: 遅延 revoke タイマーはアンマウント時に確実にクリアされる。
- [x] StorageRepository・マイグレーション: `sanitizeProfileV3` で `settings` を先に解決し、言語に応じた既定名にする変更は、既存挙動を壊していない。
- [x] i18n・安全性: 日本語ハードコードを辞書化。`dangerouslySetInnerHTML` の使用なし。
