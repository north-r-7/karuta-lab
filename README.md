# 百人一首 KARUTA LAB

親子で楽しくステップアップしながら遊べ、競技かるたの練習・スタッツ分析まで対応するブラウザ完結型の百人一首ゲームです。各句の歌人を現代風ファンタジー調にキャラクター化しています。

## 主な機能

- **段階的な枚数 & 空札設定**: 場札 `5 / 10 / 20 / 30 / 50 / 100` 枚、空札 `0 / 5 / 10 / 20 / 30 / 50` 枚を自由に組み合わせ可能（場札50＋空札50で競技かるた本番ルールに対応）
- **出題セット**: ピックアップ優先 / ランダム / 五色百人一首（青・桃・黄・緑・橙） / 1・2字決まり優先 / 苦手札特訓
- **現代風・歌人キャラクター & 名鑑**:
  - 描き下ろしイラスト8名（天智天皇・小野小町・蝉丸・在原業平朝臣・菅家・紫式部・清少納言・崇徳院）を外部アセット＋遅延読み込みで配信
  - 全100首の歌人にレアリティ（SSR/SR/R）・クラス・二つ名・決め台詞を実装
  - 札獲得時の歌人カットイン召喚＆推し歌人（パートナー）設定
- **キッズ・学習アシスト**: すべてひらがな表示、縦書き／横書き切替、決まり字ハイライト、札ヒント、ブラウザ音声読み上げ（Web Speech API）
- **着せ替えスキン（4種）**: 畳クラシック / さくら和モダン / サイバーネオン / パステルキッズ
- **スタッツ分析**: 決まり字数別（1〜6字）の獲得率＆平均反応速度グラフ、成長トレンド、全100首ごとの獲得率・お手付き・反応速度テーブル、JSONエクスポート

## 技術スタック & ディレクトリ構成

- **フロントエンド**: React + TypeScript + Vite + Tailwind CSS（外部CDN依存なし・オフライン耐性構成）
- **グラフライブラリ / アイコン / 演出**: Chart.js（ESM ツリーシェイキング＋遅延ロード）、`lucide-react`、`canvas-confetti`
- **自動テスト**: Vitest（`npm test`）

```text
karuta-lab/
├── index.html                   # Vite エントリ HTML
├── package.json                 # スクリプト・依存パッケージ定義
├── vite.config.ts               # Vite / Tailwind / Vitest 設定
├── src/
│   ├── main.tsx / App.tsx       # アプリエントリ & ルートレイアウト
│   ├── types/                   # ドメイン・ストレージ型定義
│   ├── data/                    # 和歌・定数・アセットURL解決
│   ├── i18n/                    # 軽量多言語辞書 & t() フック基盤
│   ├── storage/                 # StorageRepository & v1/v2→v3 自動マイグレーション
│   ├── domain/                  # デッキ編成・対戦エンジン・OpponentProvider・XP/バッジ計算
│   ├── hooks/                   # アプリ状態管理フック
│   ├── components/              # 共通コンポーネント（KarutaCard, PoetCard, ModalDialog 等）
│   ├── views/                   # 各画面（HomeView, PlayArenaView, StatsView, ZukanView）
│   └── styles/                  # 4スキン CSS 変数・縦書き札スタイル
├── data/
│   └── poems.json               # 全100首＋決まり字検証済み＋歌人キャラ設定データ
├── public/
│   └── assets/poets/            # 描き下ろし歌人ポートレート画像（静的配信・遅延読み込み）
├── .github/workflows/
│   └── deploy.yml               # Vitest 実行 + Vite ビルド + GitHub Pages 自動デプロイ
└── docs/
    ├── SPEC.md                  # 現行仕様書（As-Is）
    ├── REQUIREMENTS.md          # 要件定義書（To-Be・拡張設計・ロードマップ）
    ├── review-prompt.md         # コードレビュー指示書（Reviewer: Claude）
    └── backlog/                 # 機能開発・改善案のバックログ管理
```

## ローカル開発・テスト・本番ビルド

Node.js（v20 以上推奨）環境で以下のコマンドを実行できます。

```bash
# 依存パッケージのインストール
npm install

# 開発サーバー起動（HMR 対応）
npm run dev

# ユニットテスト実行（Vitest）
npm test

# 型チェック + 本番ビルド（dist/ に出力）
npm run build

# 本番ビルドのローカルプレビュー確認
npm run preview
```

## GitHub Pages 自動デプロイ

`main` ブランチへのプッシュ時に `.github/workflows/deploy.yml` が自動実行され、`npm test` と `npm run build` が成功した後に `dist/` が GitHub Pages へ配信されます。

GitHub リポジトリの **Settings > Pages > Build and deployment > Source** で **`GitHub Actions`** を選択してください。
