# 百人一首 KARUTA LAB

親子で楽しくステップアップしながら遊べ、競技かるたの練習・スタッツ分析まで対応するブラウザ完結型の百人一首ゲームです。各句の歌人を現代風ファンタジー（FGO・刀剣乱舞風）にキャラクター化しています。

## 主な機能

- **段階的な枚数 & 空札設定**: 場札 `5 / 10 / 20 / 30 / 50 / 100` 枚、空札 `0 / 5 / 10 / 20 / 30 / 50` 枚を自由に組み合わせ可能（場札50＋空札50で競技かるた本番ルールに対応）
- **出題セット**: ピックアップ優先 / ランダム / 五色百人一首（青・桃・黄・緑・橙） / 1・2字決まり優先 / 苦手札特訓
- **現代風・歌人キャラクター & 名鑑**:
  - 描き下ろし美麗イラスト8名（天智天皇・小野小町・蝉丸・在原業平朝臣・菅家・紫式部・清少納言・崇徳院）
  - 全100首の歌人にレアリティ（SSR/SR/R）・クラス・二つ名・決め台詞を実装
  - 札獲得時の歌人カットイン召喚＆推し歌人（パートナー）設定
- **キッズ・学習アシスト**: すべてひらがな表示、縦書き／横書き切替、決まり字ハイライト、札ヒント、ブラウザ音声読み上げ（Web Speech API）
- **着せ替えスキン（4種）**: 畳クラシック / さくら和モダン / サイバーネオン / パステルキッズ
- **スタッツ分析**: 決まり字数別（1〜6字）の獲得率＆平均反応速度グラフ、成長トレンド、全100首ごとの獲得率・お手付き・反応速度テーブル、JSONエクスポート

## ディレクトリ構成

```text
karuta-lab/
├── index.html                   # そのまま開いて遊べる配信用ビルド（GitHub Pages対応）
├── src/
│   └── karuta_lab.template.html # 開発・編集用テンプレートHTML
├── data/
│   └── poems.json               # 全100首＋決まり字検証済み＋歌人キャラ設定データ
├── assets/
│   └── poets/                   # 描き下ろし歌人ポートレート画像（8名）
├── scripts/
│   └── build.py                 # template + data + assets から index.html を生成
└── docs/
    ├── SPEC.md                  # 仕様書
    ├── review-prompt.md         # コードレビュー指示書（Reviewer: Claude）
    └── backlog/                 # 機能開発・改善案のバックログ管理
        ├── README.md            # バックログ運用ルール
        ├── todo/                # 未対応のタスク・改善案
        ├── in-progress/         # 対応中
        └── done/                # 完了・中止
```

## ローカル実行 & 再ビルド

そのまま `index.html` をブラウザで開くだけで動作します。歌人データやイラストを追加・編集した場合は以下で `index.html` を再ビルドできます。

```bash
pip install pillow
python3 scripts/build.py
```

## GitHub リポジトリ作成 & GitHub Pages 公開手順

```bash
cd karuta-lab
git init
git add .
git commit -m "Initial commit: 百人一首 KARUTA LAB"
git branch -M main

# GitHub CLI (gh) を使う場合（最も簡単）
gh repo create karuta-lab --public --source=. --remote=origin --push

# または GitHub Web で空リポジトリ作成後に push する場合
# git remote add origin https://github.com/<your-username>/karuta-lab.git
# git push -u origin main
```

GitHub リポジトリの **Settings > Pages > Build and deployment** で `Branch: main` / `/(root)` を選ぶと、スマホやタブレットからいつでも遊べるURLが発行されます。
