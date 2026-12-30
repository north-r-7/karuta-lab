# AGENTS.md - 百人一首 KARUTA LAB 開発ガイドライン

> **【レビュアー（Claude）として起動された場合】**
> あなたは原則「読み取り専用」のゲートキーパーです。プロダクトコード（`src/`, `data/`, `public/`, `index.html`, `package.json`, `vite.config.ts` 等）、仕様書（`docs/SPEC.md`, `docs/REQUIREMENTS.md`）、設定ファイルはいかなる場合も編集・作成・削除してはなりません。
> ただし、`docs/review-prompt.md` の指示に従い、**レビュー対象タスクのバックログファイル（`docs/backlog/in-progress/` 等）の末尾にレビュー結果を直接追記（`edit_file`）することのみ許可（必須化）**されています。
> 本ファイルの「2〜3」の節（実装者向けルール）はすべて無視し、`docs/review-prompt.md` の指示にのみ従ってください。

---

## 1. プロダクト概要と構成方針
- プロダクト名: 百人一首 KARUTA LAB
- コンセプト: 親子で楽しくステップアップしながら遊べ、競技かるたの練習・スタッツ分析まで対応するブラウザ完結型の百人一首ゲーム
- 技術・ビルド構成（React + TypeScript + Vite + Tailwind CSS + Vitest）:
  - ソース編集対象: `src/`（コンポーネント・ドメインエンジン・`StorageRepository`・`i18n`・スタイル）、`data/poems.json`、`public/assets/poets/`、`index.html`（Vite エントリ HTML）
  - テスト & 本番ビルド: `npm test`（Vitest ユニットテスト）、`npm run build`（TypeScript 型チェック `tsc -b` ＋ Vite 本番ビルド → `dist/` 生成。GitHub Actions `.github/workflows/deploy.yml` により GitHub Pages へ自動配信）
  - 永続化原則: UI コンポーネントからの `localStorage` 直アクセスは行わず、必ず `StorageRepository` 抽象層（`karuta_lab_state_v3` 複数プロフィールスキーマ）を経由する
- 仕様書（現行 As-Is）: `docs/SPEC.md`
- 要件定義・拡張方針・ロードマップ（To-Be / Non-Goals）: `docs/REQUIREMENTS.md`

---

## 2. Git運用とバックログ管理ルール
バックログの詳細は `docs/backlog/README.md` に従うこと。

1. 作業前に `git status` を確認し、あわせて `docs/backlog/todo/` と `docs/backlog/in-progress/` を確認する
2. 改善案・タスクの起票時は、`docs/backlog/README.md` の共通雛形および命名規則（`YYYY-MM-DD_<english-kebab-case>.md`）に従い、`docs/backlog/todo/` に作成する
3. 機能実装・修正に着手する際は、最新の `main` から作業用ブランチを作成する（命名: `feature/<機能名>` または `fix/<不具合内容>`）
4. バックログ運用ルールに従い、対象タスクを `docs/backlog/todo/` から `docs/backlog/in-progress/` へ `git mv` で移動する
5. 着手前に、当該タスクファイル（背景・仕様・受け入れ条件）および `docs/SPEC.md`・`docs/REQUIREMENTS.md` を精読する
6. 仕様が不明瞭な場合は勝手に創作せず、既存ドキュメントを最優先とし、必要に応じてオーナーに確認する

---

## 3. ビルド・品質担保・完了条件（コミット・レビュー・タスク完了ルール）
1. `src/`・`data/`・`public/`・`index.html` 等を変更した場合は `npm test`（Vitest）および `npm run build`（TypeScript 型チェック＋Vite 本番ビルド）を実行し、エラー・警告なくすべてパスすることを確認する
2. 変更箇所および主要フローをブラウザ上で確認し、コンソールエラーや表示崩れがないことを検証する
3. 仕様変更を伴う場合は `docs/SPEC.md` を最新化する
4. 上記の検証がすべてパスしたら、対象バックログタスク（`docs/backlog/in-progress/` 配下）の受け入れ条件をチェックし、検証結果（再レビュー対応時は対応内容）を追記する。**この段階ではまだ `docs/backlog/done/` へは移動しない**
5. 実装とバックログの更新を、**Conventional Commits** に準拠した明確なメッセージでコミットする（作業ツリーをクリーンな状態にする）
   - 形式: `<type>(<scope>): <description>`（例: `feat: ...`, `fix: ...`, `docs: ...`, `refactor: ...`）
   - `description` は英語で記述する
6. `docs/review-prompt.md` に基づく Claude モデルのコードレビューを受ける。レビュー結果は Claude によって直接バックログファイル末尾に追記される
   - `[Blocker]` / `[Major]` 指摘がある場合は修正して同じブランチに追加コミットし、再レビューを受ける
   - `[Minor]` 指摘のみの場合、Claude は `VERDICT: PASS` を出力するが、**当該 `[Minor]` 指摘を修正するか、動作に影響しない改善として次回以降のタスク用に `docs/backlog/todo/` へ起票・追記し、Claude の再レビューで未対応指摘がなくなる（`VERDICT: PASS` かつ `ACTION_REQUIRED: NO`）までは、`docs/backlog/done/` への移動は行わずレビューを継続する**
7. Claude レビューで `VERDICT: PASS` かつ `ACTION_REQUIRED: NO` が確認されたら、バックログファイルの「完了日」「関連コミット」を記入し、`git mv` で `docs/backlog/in-progress/` から `docs/backlog/done/` へ移動して最終コミットを行う
8. リモートへのプッシュ（`git push`）と `main` へのマージ（`git merge --no-ff`）は自律的に行わず、必ずオーナーの承認・指示のもとで行う

---

## 4. 例外運用：Claude レビュー待機時の `staging` ブランチ運用
Claude モデルの利用上限等により即時レビューができない場合、`main` をレビュー済み状態に保ったまま開発・実機確認を継続するため、以下の `staging` 暫定運用を適用する。

1. **ブランチ作成元**: タスク着手時は最新の `staging` から作業用ブランチ（`feature/<機能名>` / `fix/<不具合内容>`）を作成する
2. **実装〜動作確認の統合**: 実装・`npm test`・`npm run build`・ローカル確認・`docs/SPEC.md` 更新・バックログ検証結果追記まで完了してコミットした後、**バックログファイルは `docs/backlog/in-progress/` のまま**（`done/` へ移動せず）オーナーの承認のもと `staging` へ `--no-ff` マージ＆`git push origin staging` する
3. **GitHub Pages での実機確認**: GitHub Actions の `Build, Test & Deploy to GitHub Pages` を `workflow_dispatch` で `staging` ブランチを指定して手動実行し、動作確認を行う
4. **制限解除後のまとめレビューと `main` 反映**:
   - Claude 制限解除後、`staging` ブランチ上で `git diff main...HEAD`（またはマージ単位）および `docs/backlog/in-progress/` 配下の未レビュータスクを対象にまとめてレビューを受ける
   - 指摘事項は `staging`（または修正ブランチ → `staging`）で修正・再レビューを行い、対象タスクすべてで `VERDICT: PASS` かつ `ACTION_REQUIRED: NO` を確認した時点で `in-progress/` → `done/` へ `git mv`・最終コミットし、オーナー承認のもと `staging` を `main` へマージ＆Push する
