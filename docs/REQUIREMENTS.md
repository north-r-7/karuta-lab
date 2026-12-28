# 百人一首 KARUTA LAB — 要件定義書（To-Be像・拡張設計・Non-Goals・ロードマップ）

本ドキュメントは、本格的な機能拡張に着手するにあたり、現行仕様（[SPEC.md](./SPEC.md)）とバックログ全体を俯瞰して定めた **「目指すプロダクトの姿（To-Be）」「技術アーキテクチャと拡張方針」「やらないこと（Non-Goals）」「段階的ロードマップ」** の正式定義です。今後の設計・実装・コードレビューは本方針に準拠します。

---

## 1. プロダクトビジョン（To-Be 像）

### 1.1 コアコンセプト
**「親子のはじめての5枚から、競技かるた100首の暗記・札流し・全国ランキング挑戦まで、歌人キャラクターと一緒に楽しくステップアップできるWebベース百人一首ラボ」**

- **Web技術の強みを最大化＋将来のアプリ化に対応**:
  - URLを開くだけですぐ遊べる手軽さと、CSS縦書き（`writing-mode: vertical-rl`）による伝統的な取り札表現を活かす。
  - 将来の iOS / Android ストア配信は **PWA または Capacitor** ラップで行い、単一の Web コードベース（**React + TypeScript + Vite**）で Web / モバイル双方をカバーする。
- **1台の端末を親子・兄弟でシェア可能**:
  - ローカル複数プロフィール切替により、「子どものひらがな5枚入門」と「親・経験者の競技50枚＆ミリ秒スタッツ計測」が混ざらず共存できる。
- **3つの体験ループの融合**:
  1. **段階的オンボーディング & 学習ループ**: 5枚チュートリアル → 決まり字・下の句暗記（＋語呂合わせ） → 札流しタイムアタック → 競技本番（場札50＋空札50）
  2. **データ分析 & 競技挑戦ループ**: 札別・決まり字数別の獲得率／反応速度（ms）可視化 → 苦手札ワンクリック特訓 → プレースタイル診断 → 全国ランキング（軽量BaaS）
  3. **歌人キャラクター & コレクションループ**: 全100首の歌人召喚カットイン → 絆Lv・ストーリー＆クイズ → ミッション達成 → 無償ポイントによるカード豪華枠・アイコン／枠コレクション（ランキングでも披露可能）

### 1.2 画面情報設計（ナビゲーション・IA）
スマートフォン幅（360px〜）でも情報過多にならず直感的に操作できるよう、常設ナビゲーションは **「主要4タブ（モバイルは下部ボトムナビ／PCは上部ナビ）＋ ヘッダー右上アイコン」** に集約し、プレイ中は集中できる **専用アリーナ画面** に遷移します（※現行の「押すと即対局が始まる『対戦』常設タブ」は廃止）。

```mermaid
flowchart TD
  Header["ヘッダー共通: プロフィール切替 / 効果音トグル / 設定ギアアイコン"]

  subgraph MainTabs["常設 4 タブ (モバイル: 下部ナビ / PC: 上部ナビ)"]
    TabHome["1. ホーム (推し歌人バナー / 対局ルール設定 & 開始 / ミッション)"]
    TabTrain["2. 練習 (暗記モード・語呂合わせ / 札流しタイムアタック / 苦手札特訓)"]
    TabStats["3. スタッツ (個人分析グラフ & 100首表 / 実績バッジ / スタイル診断 / 全国ランキング)"]
    TabZukan["4. 歌人名鑑 (全100首カード [現代風⇄小倉和風] / ストーリー & クイズ / 無償ガチャ & 装飾)"]
  end

  SettingsView["設定画面 (スキン4種 / 表示・学習アシスト / 音声・テンポ / 言語 ja⇄en / 経験者全解放 / JSONバックアップ出力・復元・初期化)"]
  ArenaView["専用アリーナ画面 (通常対局 / チュートリアル / 暗記セッション / 札流し計測)"]

  Header --> SettingsView
  TabHome -->|"スタート"| ArenaView
  TabTrain -->|"練習開始"| ArenaView
  ArenaView -->|"結果・記録保存"| TabStats
```

---

## 2. 拡張性・技術アーキテクチャ方針

### 2.1 フロントエンド基盤：React (TypeScript) + Vite + Tailwind CSS
現行の単一テンプレート（約2,400行の手動DOM更新）＋外部CDN依存＋`scripts/build.py` による全画像 Base64 埋め込み方式から、Phase 0 の基盤タスクで **React (TypeScript) + Vite + Tailwind CSS** へ移行します。

- **コンポーネント共通化**: `<KarutaCard />`（縦書き/横書き・ひらがな/漢字・ローマ字補助・ヒントバッジ）や `<PoetCard />`（現代風/小倉百人一首風・レアリティ・豪華枠）を共通コンポーネント化し、対局・暗記・札流し・名鑑・ガチャで再利用する。
- **CDN脱却とオフライン耐性**: Tailwind CSS・Chart.js・Lucide Icons・confetti をローカルビルドに同梱し、将来の PWA オフライン化および Capacitor ネイティブアプリ審査にそのまま通る構成にする。
- **配信パイプライン**: GitHub Actions により `main` ブランチから静的ビルド成果物（`dist/`）を GitHub Pages へ自動デプロイする（基盤移行タスク完了時に [AGENTS.md](../AGENTS.md) および [review-prompt.md](./review-prompt.md) のビルド検証手順も `npm run build` 基準へ同期更新する）。
- **計測精度の維持**: 反応速度（ms）は React の再描画サイクルに依存させず、クリック／タップのネイティブイベント発火時点の `performance.now()` と決まり字通過タイムスタンプの差分で厳密に算出する。

### 2.2 アセット配信と100首コンテンツの段階投入設計
- **外部アセット＋遅延読み込み**: 画像（現代風100名＋小倉和風100枚）および将来の競技読み上げ音声（100首）は HTML への Base64 埋め込みを廃止し、`public/assets/`（配信時 `assets/`）からのオンデマンド・遅延読み込み（`loading="lazy"`）とする。
- **フォールバック前提の段階投入**: イラスト残り92名・小倉百人一首絵札・ストーリー・語呂合わせ・読み上げ音声は「100首すべて揃うまで非公開」とせず、**未登録データでも破綻しないフォールバックUI**（小倉百人一首版もまずは CSS/SVG による和紙・金箔・雲霞デザインで全100首対応し、絵札画像を順次追加可能にする）を備えたデータ駆動設計とし、バッチ単位（8名・五色20首・決まり字順等）で段階拡充する。

### 2.3 データ永続化・複数プロフィール・疎結合設計
将来のオンライン対戦やクラウド連携を見据え、UIコンポーネントからの `localStorage` 直叩きを禁止し、**Repository / Engine 抽象層** を設けます。

```mermaid
flowchart LR
  UI["React UI Components"] --> Hooks["State & i18n Hooks (t())"]
  Hooks --> Engine["Game & Training Engine (OpponentProvider 抽象化)"]
  Hooks --> Repo["StorageRepository Interface"]
  Repo --> Local["LocalStorageAdapter (複数プロフィール + v2自動マイグレーション)"]
  Repo -.->|"ランキング送信・取得のみ"| Firebase["Firebase (Anonymous Auth + Firestore Leaderboard)"]
```

- **親子共用ローカルプロフィール（最大5枠想定）**:
  - `activeProfileId` と `profiles[id]` を持ち、プロフィールごとに名前・アイコン・フレーム・設定・スタッツ・進行度を完全分離する。
  - 既存の `karuta_lab_state_v2` / `v1` 保存データが存在する場合は、初回起動時にデフォルトプロフィールへ自動マイグレーションし、かつ段階アンロックも「解放済み」として後方互換を維持する。
- **プロフィール内データの4領域分離（競技スタッツ汚染の防止）**:
  1. `settings`: スキン、カードデザイン（現代風/小倉和風）、アシスト設定、テンポ、言語（`ja`/`en`）、全解放フラグ
  2. `matchStats`: **実戦対局のみ**の獲得率・反応速度（ms）・お手付き・空札見切り・対局履歴
  3. `training`: 暗記モード習熟状態、ユーザー入力「マイ語呂合わせ（Mnemonic）」、札流しタイムアタック履歴＆自己ベスト
  4. `progression`: XP・段位、段階アンロック進捗、実績バッジ、ミッション達成・無償ポイント、所持カード枠／アイコン／フレーム
- **JSON バックアップ出力＆インポート（復元）**:
  - ブラウザデータ消去や端末移行に備え、設定画面からプロフィールの JSON エクスポートおよびスキーマ検証付きインポートを行えるようにする。

### 2.4 多言語化（i18n）の先回り設計
- React+TS 移行時に **軽量な辞書参照フック（`t(key)`）と内部IDの英語スラッグ化**（例: `poetClass` の内部キー `emperor` 等と表示ラベル `帝王` の分離）を最初から組み込み、後の翻訳手戻りを防止する。
- 英語UI翻訳・全100首ローマ字表記・現代語訳英訳の本実装は、コア練習機能が固まった後半フェーズ（Phase 4）で投入する。

### 2.5 軽量BaaS（Firebase）による全国ランキング設計
- **ログイン壁なし**: Firebase Anonymous Auth（匿名認証）＋任意のニックネーム＋推し歌人アイコン＆フレームで手軽に参加可能とする。
- **オフライン・ファースト**: ネットワーク未接続時や Firebase 環境変数未設定のローカル環境でも、アプリ本体の全練習・対局・ローカル自己ベスト記録は100%エラーなく動作する。
- **対象と不正対策**: 札流し100首タイムアタックなど競技条件が統一された種目に絞り、人間不可能な異常タイムの除外および Firestore Security Rules によるバリデーション・レート制限を設ける（`firestore.rules` の作成・変更時は必ず `firestore-rules-author` サブエージェントへ委譲する）。

---

## 3. やらないこと（Non-Goals）の明確化

### 3.1 恒久的にやらないこと（プロダクト絶対原則）
1. **Flutter 等へのネイティブ書き換えはやらない**: Web技術（React + TS + CSS縦書き）を唯一のフロントエンド基盤とし、モバイルアプリ化は PWA / Capacitor で行う。
2. **Pay-to-Win・学習機能の課金ロックはやらない**: 百人一首100首すべての学習・練習・対局機能に課金制限や性能差（レア枠で判定が甘くなる等）は一切持ち込まない。
3. **他社IP・既存著作物の無断流用はやらない**: 漫画『ちはやふる』等のキャラ名・画像・台詞、市販書籍や他サイトの語呂合わせ文面、権利不明の読み上げ音源は一切使用せず、すべてオリジナル制作または権利クリア（PD/CC確認済）素材のみを使用する。
4. **実戦スタッツと基礎暗記スコアの混同はやらない**: フラッシュカードやクイズの結果を、実戦対局の獲得率・反応速度（ms）に合算しない。
5. **学習・閲覧機能の強制ロックはやらない**: 段階アンロックの対象は「対局の枚数・空札・上位CPU難易度」のみに限定し、歌人名鑑・暗記練習・スタッツは最初から開放する（初回および設定画面に「経験者向けワンタップ全解放」を必ず用意する）。
6. **日本語固有の語呂合わせの無理な英訳や、音声認識頼みの札流し自動判定はやらない**: 英語モードではマイMnemonicメモ入力で対応し、札流しは遅延のないタップ／スワイプ／キー操作を正とする。

### 3.2 現フェーズではやらないこと（将来フェーズへ明確に先送り）
1. **有償課金（リアルマネー決済）・決済バックエンド構築**: [2026-12-28_gacha-and-cosmetic-collection-system.md](./backlog/todo/2026-12-28_gacha-and-cosmetic-collection-system.md) における有償ガチャ（特商法/資金決済法対応・サーバー抽選）はスコープ外とし、**無償ポイントで回すローカルコレクションのみ** を対象とする。
2. **メールアドレス／SNS等の強制アカウント登録・クラウドセーブ同期**: ランキングは匿名認証のみで実現し、ログイン必須化は行わない（データ保全はローカル保存＋JSONバックアップ出力・復元で対応）。
3. **リアルタイムオンライン通信対戦**: オンラインPvPは将来の別フェーズ構想とし、現フェーズでは `OpponentProvider` の疎結合設計のみ確保してソロ・CPU対戦の完成度を高める。
4. **PWA / Capacitor ストアパッケージングの実作業**: Web版でのコア体験完成後に別フェーズとして実施する（ただしCDN脱却・外部アセット化など阻害要因を作らない設計は Phase 0 から徹底する）。

---

## 4. 開発ロードマップ（Phase 0〜4 全16タスク）

| フェーズ | 順序 | バックログタスク | 主な内容・狙い |
| :--- | :---: | :--- | :--- |
| **Phase 0: 技術基盤移行** | 1 | [2026-12-29_react-ts-vite-foundation.md](./backlog/todo/2026-12-29_react-ts-vite-foundation.md) | React(TS)+Vite+Tailwind移行、CDN脱却、`assets/`外部参照化、`StorageRepository`（v2マイグレーション＆複数プロフィール対応スキーマ）、`i18n`辞書フック土台、GitHub Actions Pages配信 |
| **Phase 1: UX基盤 & 入口整備** | 2 | [2026-12-28_settings-section-and-skin-migration.md](./backlog/todo/2026-12-28_settings-section-and-skin-migration.md) | 4タブ＋右上「設定」ギア構造の確立、スキン・アシスト・データ管理の設定画面集約、ホーム画面スリム化 |
| **Phase 1: UX基盤 & 入口整備** | 3 | [2026-12-29_local-multi-profile-and-backup.md](./backlog/todo/2026-12-29_local-multi-profile-and-backup.md) | 親子共用プロフィール切替UI（最大5枠）＋ JSONバックアップ出力・インポート復元機能 |
| **Phase 1: UX基盤 & 入口整備** | 4 | [2026-12-28_mobile-responsive-ui.md](./backlog/todo/2026-12-28_mobile-responsive-ui.md) | モバイル下部ボトムナビ、スマホ幅での場札グリッド（5〜100枚×縦横）・グラフ・モーダルの完全レスポンシブ最適化 |
| **Phase 1: UX基盤 & 入口整備** | 5 | [2026-12-29_tutorial-and-progressive-feature-unlock.md](./backlog/todo/2026-12-29_tutorial-and-progressive-feature-unlock.md) | 初回「初心者（5枚チュートリアル＆対局難易度段階解放）／経験者（全解放）」選択＆アンロック導線 |
| **Phase 2: 練習コア & ランキング** | 6 | [2026-12-28_shimo-and-kimariji-memorization-mode.md](./backlog/todo/2026-12-28_shimo-and-kimariji-memorization-mode.md) | 「練習」タブ本格稼働、決まり字⇄下の句フラッシュカード＆選択クイズ練習モード |
| **Phase 2: 練習コア & ランキング** | 7 | [2026-12-28_fudanagashi-time-attack-mode.md](./backlog/todo/2026-12-28_fudanagashi-time-attack-mode.md) | 札流し100首（および各セット）高速タイムアタック・詰まった札復習・自己ベスト記録 |
| **Phase 2: 練習コア & ランキング** | 8 | [2026-12-29_mnemonic-goroawase-for-memorization.md](./backlog/todo/2026-12-29_mnemonic-goroawase-for-memorization.md) | オリジナル語呂合わせ段階データ＋ユーザー編集「マイ語呂合わせ」メモ（暗記モード＆名鑑連動） |
| **Phase 2: 練習コア & ランキング** | 9 | [2026-12-29_firebase-anonymous-national-ranking.md](./backlog/todo/2026-12-29_firebase-anonymous-national-ranking.md) | Firebase匿名認証＋ニックネーム・推し歌人アイコンによる全国ランキング（札流し100首タイム等） |
| **Phase 3: 世界観・継続体験** | 10 | [2026-12-28_poet-stories-and-mission-progression.md](./backlog/todo/2026-12-28_poet-stories-and-mission-progression.md) | 歌人ストーリー＆和歌クイズ（段階拡充）＋競技かるたプレイミッション＆報酬ポイント付与 |
| **Phase 3: 世界観・継続体験** | 11 | [2026-12-28_playstyle-character-diagnosis.md](./backlog/todo/2026-12-28_playstyle-character-diagnosis.md) | オリジナル競技かるた打ち筋タイプ診断（質問診断＋実戦スタッツ自動診断）＆相性歌人・練習提案 |
| **Phase 3: 世界観・継続体験** | 12 | [2026-12-28_ogura-hyakunin-isshu-card-style.md](./backlog/todo/2026-12-28_ogura-hyakunin-isshu-card-style.md) | 小倉百人一首（伝統和風・和紙金箔フレーム＋絵札段階対応）カードデザイン切替 |
| **Phase 3: 世界観・継続体験** | 13 | [2026-12-28_missing-poet-character-illustrations.md](./backlog/todo/2026-12-28_missing-poet-character-illustrations.md) | 未作成92名の現代風歌人イラストのバッチ別段階追加（SSR→五色別など、他フェーズと並行進行可） |
| **Phase 4: 大型拡張・グローバル** | 14 | [2026-12-28_gacha-and-cosmetic-collection-system.md](./backlog/todo/2026-12-28_gacha-and-cosmetic-collection-system.md) | **無償ポイント限定**のガチャ演出・歌人カード豪華枠・アイコン＆フレーム収集（ランキング表示連動） |
| **Phase 4: 大型拡張・グローバル** | 15 | [2026-12-29_english-localization-i18n.md](./backlog/todo/2026-12-29_english-localization-i18n.md) | 英語UI辞書完遂・全100首ローマ字札補助・歌人名＆現代語訳の英語ローカライズ公開 |
| **Phase 4: 大型拡張・グローバル** | 16 | [2026-12-28_competitive-karuta-recitation-audio.md](./backlog/todo/2026-12-28_competitive-karuta-recitation-audio.md) | 権利クリアな競技かるた公式風読み上げ音源の調達・序歌・決まり字タイムスタンプ同期再生 |
