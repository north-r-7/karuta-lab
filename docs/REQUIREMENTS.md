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

### 2.1 フロントエンド基盤：React (TypeScript) + Vite + Tailwind CSS + Vitest
現行の単一テンプレート（約2,400行の手動DOM更新）＋外部CDN依存＋`scripts/build.py` による全画像 Base64 埋め込み方式から、Phase 0 の基盤タスクで **React (TypeScript) + Vite + Tailwind CSS + Vitest** へ移行します。

- **コンポーネント共通化**: `<KarutaCard />`（縦書き/横書き・ひらがな/漢字・ローマ字補助・ヒントバッジ）や `<PoetCard />`（現代風/小倉百人一首風・レアリティ・豪華枠）を共通コンポーネント化し、対局・暗記・札流し・名鑑・ガチャで再利用する。
- **CDN脱却とオフライン耐性**: Tailwind CSS・Chart.js・Lucide Icons・confetti をローカルビルドに同梱し、将来の PWA オフライン化および Capacitor ネイティブアプリ審査にそのまま通る構成にする。
- **自動テスト基盤（Vitest）の導入**: Phase 0 の全面移植および今後のスキーマ拡張の安全網として **Vitest** を導入し、UI 非依存のコアロジック（`v2/v1 → v3` マイグレーション、場札・空札デッキ編成とクランプ、反応速度・お手付き・空札見切り・バッジ/XP判定、JSONインポート時のスキーマ検証）をユニットテスト（`npm test`）で継続検証する。あわせて Phase 0 では [SPEC.md](./SPEC.md) 全機能に対する 100% パリティ確認チェックリストで退行防止を検証する。
- **配信パイプライン**: GitHub Actions により `main` ブランチから静的ビルド成果物（`dist/`）を GitHub Pages へ自動デプロイする（基盤移行タスク完了時に [AGENTS.md](../AGENTS.md) および [review-prompt.md](./review-prompt.md) のビルド・テスト検証手順も `npm test` / `npm run build` 基準へ同期更新する）。
- **計測精度の維持**: 反応速度（ms）は React の再描画サイクルに依存させず、クリック／タップのネイティブイベント発火時点の `performance.now()` と決まり字通過タイムスタンプの差分で厳密に算出する。

### 2.2 アセット配信と100首コンテンツの段階投入設計
- **外部アセット化（画像の遅延読み込み／音声のオンデマンド・プリロード配信）**:
  - HTML への Base64 インライン埋め込みを廃止し、メディアアセットはすべて `public/assets/`（配信時 `assets/`）配下の静的ファイルとして配置する。
  - **画像（現代風ポートレート最大100名＋小倉和風絵札最大100枚）**: `<img>` の `loading="lazy"` 等による遅延読み込みを行い、初期表示に必要な画像のみ取得する。
  - **音声（将来の競技読み上げ音源100首）**: 対局や図鑑の再生要求に応じた **オンデマンド読み込みおよび出題山札の次句プリロード** を行い、未ロード・通信失敗時は Web Speech API へシームレスにフォールバックする。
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

- **親子共用ローカルプロフィール（最大5枠）**:
  - ルート保存キー `karuta_lab_state_v3` に `{ schemaVersion: 3, activeProfileId, profiles: { [id]: ProfileData } }` を保持し、プロフィールごとに表示名・設定・スタッツ・練習記録・進行度を完全分離する。
- **`v2 / v1 → v3` 自動マイグレーション仕様と旧キー保持方針**:
  - `karuta_lab_state_v3` が未存在の場合のみ、`karuta_lab_state_v2` → `karuta_lab_state_v1` の順で既存データを探索し、デフォルトプロフィール（例: `id: "default"`, `name: "プレイヤー1"`）へ自動変換して `v3` に保存する。
  - **旧キー（`v2` / `v1`）はマイグレーション後も削除せず読み取り専用バックアップとして残す**（万一のロールバック安全性を確保するため。ただし設定画面から「全データ初期化」を実行した場合のみ、`v3`・`v2`・`v1` すべてを削除する）。
  - **フィールド移行マッピング**:
    | `v3` プロフィール内領域 | 旧 `v2` / `v1` からの移行フィールド | `v3` で新規追加する初期フィールド（後方互換デフォルト） |
    | :--- | :--- | :--- |
    | プロフィールメタ (`meta`) | — | `id`, `name`（既定 `"プレイヤー1"`）, `createdAt` |
    | `settings` | `cardCount`, `karaCount`, `setMode`, `goshikiColor`, `opponentMode`, `partnerPoemId`（未定義時 `17`）, `tempoId`（未定義時 `'normal'`）, `skinId`, `hiraganaOnly`, `horizontalText`（旧 `verticalText` がある場合は `!verticalText`、未定義時 `false`）, `showKimariji`, `showCardHint`, `voiceOn`, `soundOn` | `lang`（`navigator.language` 判定値）, `cardStyle: 'modern'`, `allUnlocked`（旧 `stats.totalGames > 0` なら `true`、新規は `false`） |
    | `matchStats` | `totalGames`, `totalRounds`, `totalTaken`, `totalOtetsuki`, `totalKaraAvoided`, `fastestMs`, `history[]`, `perPoem` | `history[]` の新規レコードに `assistUsed: boolean`（既存履歴は未定義/`false` 許容） |
    | `training` | — | `memorization: {}`, `mnemonics: {}`, `fudanagashi: { bestMsBySet: {}, history: [] }` |
    | `progression` | `xp`, `unlockedBadges[]` | `unlockStep: 1`（段階アンロック進捗カウンタ）, `onboardingDone`（旧 `totalGames > 0` なら `true`、新規は `false`）, `points: 0`, `completedMissions: []`, `ownedCosmetics: { icons: [], frames: [], cardBorders: {} }` |
  - **全解放フラグと段階アンロック進捗の優先ルール**: `settings.allUnlocked` は経験者向け全解放オーバーライドフラグ、`progression.unlockStep` は初心者モードでの段階解放ステップ（`1`〜）とする。**`settings.allUnlocked === true` の場合は `progression.unlockStep` の値に関わらず全対局設定を解放済みとして扱う**（初回「経験者モード」選択・設定画面の「経験者向けワンタップ全解放」実行・旧 `totalGames > 0` データ移行時は `settings.allUnlocked = true` かつ `progression.onboardingDone = true` を設定する。`settings.allUnlocked === false` の場合のみ `progression.unlockStep` に応じて段階解放する）。
- **`matchStats`（実戦スタッツ）計上対象と `assistUsed` 判定式の明確化**:
  - **計上するもの**: **通常対局すべて（苦手札特訓 `setMode: 'weak'`、およびアシスト ON での対局を含む）**。これにより、キッズのアシスト付きプレイでも成長推移が可視化され、苦手札特訓で克服した札の獲得率が正しく更新される。
  - **`assistUsed` の厳密定義**: 対局履歴 `matchStats.history[]` の各レコードに記録する `assistUsed: boolean` は、**「対局開始時点または対局中のヒント切替を含め、当該対局中に決まり字に関わる解答補助（`showKimariji`［決まり字ハイライト］または `showCardHint`［場札の決まり字ヒントバッジ］）が一度でも ON であった場合に `true`、対局を通じて両方 OFF であった場合に `false`」** と定義する（※文字表記・組版設定である `hiraganaOnly`・`horizontalText` は `assistUsed` 判定に含めない）。
  - **計上しないもの（除外）**: **チュートリアル対局（初回および再閲覧）**、ならびに **暗記練習モード・和歌クイズ・札流しタイムアタック**（これらは `training` または `progression` にのみ記録し、`matchStats` の獲得率・反応速度には一切合算しない）。
- **JSON バックアップ出力＆インポート（復元）**:
  - ブラウザデータ消去や端末移行に備え、設定画面からプロフィールの JSON エクスポートおよび厳格なスキーマ検証付きインポートを行えるようにする（※ローカル保存データのみが対象であり、後述の Firebase 匿名認証 `uid` はバックアップ対象外）。

### 2.4 多言語化（i18n）の先回り設計と言語初期値ルール
- React+TS 移行時に **軽量な辞書参照フック（`t(key)`）と内部IDの英語スラッグ化**（例: `poetClass` の内部キー `emperor` 等と表示ラベル `帝王` の分離）を最初から組み込み、後の翻訳手戻りを防止する。
- **プロフィール単位の言語保持と初期値**: `navigator.language` による自動判定（`ja` 系なら `'ja'`、それ以外は `'en'`）は、初回起動時のデフォルトプロフィール作成時および新規プロフィール作成時の `settings.lang` 初期値として適用する。作成後はプロフィールごとに独立して `settings.lang` を切り替え・保持できる（※Phase 4 で英語辞書が本公開されるまでは UI 表示は `'ja'` 辞書にフォールバックする）。
- 英語UI翻訳・全100首ローマ字表記・現代語訳英訳の本実装は、コア練習機能が固まった Phase 4 で投入する。

### 2.5 軽量BaaS（Firebase）による全国ランキング設計と子ども向けプライバシー保護
- **位置づけ（コミュニティ参考ランキング）**:
  - クライアント計測＋匿名認証という構成上、サーバー権威型の厳密な公式競技認定ではなく、**善意のプレイヤー同士が日々の練習目標として楽しむ「コミュニティ参考ランキング」** と位置づける。
- **ログイン壁なし & 子ども向け安全表示名（定型称号パーツ組み合わせ方式）**:
  - Firebase Anonymous Auth（匿名認証）を利用し、メールアドレスやSNSログインは一切求めない。
  - **自由入力ニックネームの全国公開は行わない**: 子どもが本名・学校名などの個人情報を誤って公開するリスクや不適切ワード投稿を構造的に排除するため、ランキング上の表示名は **「定型ワード／称号パーツの組み合わせ選択方式（例：前半フレーズ『疾風の』『ちはやぶる』× 後半フレーズ『歌詠み』『かるた士』等）」＋ 推し歌人アイコン（および獲得フレーム）** に限定する（※端末内のローカルプロフィール名は外部へ送信しない）。
- **自己削除機能とプライバシー案内**:
  - ランキングへの送信はユーザーの明示操作（オプトイン）のみとし、自分の端末（現在の匿名 `uid`）から登録済みランキング記録をいつでも削除できる機能を提供する。
  - 初回登録時およびランキング／設定画面に、Firebase 匿名認証の利用と送信データ範囲（個人情報は収集せず、定型称号ID・アイコン/枠ID・クリアタイムのみ公開される旨）の簡潔なプライバシー案内を明記する。
  - **匿名 `uid` の制約**: ブラウザのサイトデータ消去や別端末への移行を行うと匿名 `uid` が再発行されるため、過去のランキング登録レコードの上書き・削除権は引き継がれない（JSON バックアップでもランキング所有権は復元されない）旨を画面および仕様上の前提とする。
- **不正値対策・Security Rules・公開環境変数の扱い**:
  - 対象は札流し100首タイムアタック（ヒント・答え閲覧なしの純粋完走記録）など競技条件が統一された種目に絞る。
  - クライアントおよび `firestore.rules` の双方で、スキーマ・型・許可された定型称号パーツID・人間不可能な理論下限タイム未満の拒否・自身の `uid` ドキュメントのみ作成／自己ベスト更新／削除可を厳格に検証する（`firestore.rules` の作成・変更時は必ず `firestore-rules-author` サブエージェントへ委譲する）。Firebase App Check は初期必須とはせず、運用上の必要が生じた際に導入を検討する。
  - `VITE_FIREBASE_*` 環境変数はフロントエンドにバンドルされる公開クライアント設定値であり秘密情報ではない。セキュリティは `firestore.rules` と Firebase コンソール側の「Authentication > 承認済みドメイン（GitHub Pages ドメインの登録）」および API キーのリファラー制限によって担保する。
- **オフライン・ファースト**: ネットワーク未接続時や `VITE_FIREBASE_*` 未設定のローカル／フォーク環境でも、アプリ本体の全練習・対局・ローカル自己ベスト記録は100%エラーなく動作する。

### 2.6 非機能要件（対応環境・パフォーマンス・アクセシビリティ）
- **対応ブラウザ・画面幅**:
  - iOS / iPadOS Safari（直近2メジャーバージョン）、Android Chrome（最新版）、デスクトップ Chrome / Edge / Safari / Firefox（最新版）。
  - 画面幅 `360px`（小型スマートフォン）〜デスクトップワイド画面まで、意図しない横スクロールや要素重なりなく操作できること。
- **パフォーマンス・初回ロードサイズ目標**:
  - 画像・音声の外部アセット化および必要に応じた動的インポート（Chart.js や Firebase SDK 等）により、初回ロード時のアプリ本体（JS + CSS + 基本和歌データ、外部画像除く）の gzip 転送サイズを **概ね 350KB 以下** に抑える。
  - 場札最大100枚表示時でもタップから効果音・獲得演出までの体感遅延が出ない軽量なDOM構成を維持する。
- **アクセシビリティ（a11y）**:
  - 全4スキン（ダークテーマの `cyber` 含む）で文字・決まり字ハイライトの十分なコントラストを確保する。
  - モバイルでの誤タップを防ぐ適切なタップ領域・札間余白を確保し、PCではキーボード操作（札流しのキー送り、モーダルの `Escape` クローズ、フォーカス移動）に対応する。

---

## 3. やらないこと（Non-Goals）の明確化

### 3.1 恒久的にやらないこと（プロダクト絶対原則）
1. **Flutter 等へのネイティブ書き換えはやらない**: Web技術（React + TS + CSS縦書き）を唯一のフロントエンド基盤とし、モバイルアプリ化は PWA / Capacitor で行う。
2. **Pay-to-Win・学習機能の課金ロックはやらない**: 百人一首100首すべての学習・練習・対局機能に課金制限や性能差（レア枠で判定が甘くなる等）は一切持ち込まない。
3. **他社IP・既存著作物の無断流用はやらない**: 漫画『ちはやふる』等のキャラ名・画像・台詞、市販書籍や他サイトの語呂合わせ文面、権利不明の読み上げ音源は一切使用せず、すべてオリジナル制作または権利クリア（PD/CC確認済）素材のみを使用する。
4. **実戦スタッツと基礎練習・チュートリアルの混同はやらない**: チュートリアル対局・暗記フラッシュカード・和歌クイズ・札流しの結果を、実戦対局スタッツ（`matchStats`）に合算しない。
5. **学習・閲覧機能の強制ロックはやらない**: 段階アンロックの対象は「対局の枚数・空札・上位CPU難易度」のみに限定し、歌人名鑑・暗記練習・札流し・スタッツは最初から開放する（初回および設定画面に「経験者向けワンタップ全解放」を必ず用意する）。
6. **日本語固有の語呂合わせの無理な英訳や、音声認識頼みの札流し自動判定はやらない**: 英語モードではマイMnemonicメモ入力で対応し、札流しは遅延のないタップ／スワイプ／キー操作を正とする。
7. **自由入力テキストの全国ランキング公開はやらない**: 子どもの個人情報流出・不適切表現リスクを防ぐため、ランキング表示名は定型称号パーツの組み合わせ方式のみとし、自由入力文字列は外部公開しない。

### 3.2 現フェーズではやらないこと（将来フェーズへ明確に先送り）
1. **有償課金（リアルマネー決済）・決済バックエンド構築**: [2026-12-28_gacha-and-cosmetic-collection-system.md](./backlog/todo/2026-12-28_gacha-and-cosmetic-collection-system.md) における有償ガチャ（特商法/資金決済法対応・サーバー抽選）はスコープ外とし、**無償ポイントで回すローカルコレクションのみ** を対象とする。
2. **メールアドレス／SNS等の強制アカウント登録・クラウドセーブ同期**: ランキングは匿名認証のみで実現し、ログイン必須化やランキング `uid` 所有権の端末間引き継ぎは行わない（ローカルデータの保全は JSON バックアップ出力・復元で対応）。
3. **リアルタイムオンライン通信対戦・サーバー権威型の不正防止基盤**: オンラインPvPおよびサーバー側での厳密な競技タイム証明は将来の別フェーズ構想とし、現フェーズでは `OpponentProvider` の疎結合設計とコミュニティ参考ランキングまでに留める。
4. **PWA / Capacitor ストアパッケージングの実作業**: Web版でのコア体験完成後に別フェーズとして実施する（ただしCDN脱却・外部アセット化など阻害要因を作らない設計は Phase 0 から徹底する）。

---

## 4. 開発ロードマップ（Phase 0〜4 全19タスク）

| フェーズ | 順序 | バックログタスク | 主な内容・狙い |
| :--- | :---: | :--- | :--- |
| **Phase 0: 技術基盤移行** | 1 | [2026-12-29_react-ts-vite-foundation.md](./backlog/done/2026-12-29_react-ts-vite-foundation.md) | React(TS)+Vite+Tailwind+Vitest移行、CDN脱却、`assets/`外部化、`StorageRepository`（v2→v3マイグレーション＆複数プロフィールスキーマ）、`i18n`土台、GitHub Actions Pages配信 |
| **Phase 1: UX基盤 & 入口整備** | 2 | [2026-12-28_settings-section-and-skin-migration.md](./backlog/done/2026-12-28_settings-section-and-skin-migration.md) | 4タブ＋右上「設定」ギア構造の確立、スキン・アシスト・データ管理の設定画面集約、ホーム画面スリム化 |
| **Phase 1: UX基盤 & 入口整備** | 3 | [2026-12-29_local-multi-profile-and-backup.md](./backlog/in-progress/2026-12-29_local-multi-profile-and-backup.md) | 親子共用プロフィール切替UI（最大5枠）＋ JSONバックアップ出力・インポート復元機能 |
| **Phase 1: UX基盤 & 入口整備** | 4 | [2026-12-28_mobile-responsive-ui.md](./backlog/todo/2026-12-28_mobile-responsive-ui.md) | モバイル下部ボトムナビ（対局中は非表示）、ホーム画面1画面完結ロビー＋ルール変更ボトムシート、グラフ・モーダル等の全体レスポンシブ最適化 |
| **Phase 1: UX基盤 & 入口整備** | 5 | [2026-12-30_karuta-card-hiragana-only.md](./backlog/todo/2026-12-30_karuta-card-hiragana-only.md) | 対局画面改善 1/3：競技かるた準拠の取札ひらがな固定、札上ヒント棚卸し、`hiraganaOnly` 設定の役割整理＆全100首データテスト |
| **Phase 1: UX基盤 & 入口整備** | 6 | [2026-12-30_play-arena-no-scroll-viewport-layout.md](./backlog/todo/2026-12-30_play-arena-no-scroll-viewport-layout.md) | 対局画面改善 2/3：`100dvh` 1画面完結レイアウト、カットイン／トーストのオーバーレイ化、スロット固定、端末サイズ別枚数上限＆純粋関数テスト |
| **Phase 1: UX基盤 & 入口整備** | 7 | [2026-12-30_play-arena-enemy-self-zone-layout.md](./backlog/todo/2026-12-30_play-arena-enemy-self-zone-layout.md) | 対局画面改善 3/3：敵陣・自陣（競技かるた風・PC50枚3段×2陣営）配置、敵陣逆さ表示（180度回転）オプション |
| **Phase 1: UX基盤 & 入口整備** | 8 | [2026-12-29_tutorial-and-progressive-feature-unlock.md](./backlog/todo/2026-12-29_tutorial-and-progressive-feature-unlock.md) | 初回「初心者（5枚チュートリアル＆対局難易度段階解放）／経験者（全解放）」選択＆アンロック導線 |
| **Phase 2: 練習コア & ランキング** | 9 | [2026-12-28_shimo-and-kimariji-memorization-mode.md](./backlog/todo/2026-12-28_shimo-and-kimariji-memorization-mode.md) | 「練習」タブ本格稼働、決まり字⇄下の句フラッシュカード＆選択クイズ練習モード |
| **Phase 2: 練習コア & ランキング** | 10 | [2026-12-28_fudanagashi-time-attack-mode.md](./backlog/todo/2026-12-28_fudanagashi-time-attack-mode.md) | 札流し100首（および各セット）高速タイムアタック・詰まった札復習・自己ベスト記録 |
| **Phase 2: 練習コア & ランキング** | 11 | [2026-12-29_mnemonic-goroawase-for-memorization.md](./backlog/todo/2026-12-29_mnemonic-goroawase-for-memorization.md) | オリジナル語呂合わせ段階データ＋ユーザー編集「マイ語呂合わせ」メモ（暗記モード＆名鑑連動） |
| **Phase 2: 練習コア & ランキング** | 12 | [2026-12-29_firebase-anonymous-national-ranking.md](./backlog/todo/2026-12-29_firebase-anonymous-national-ranking.md) | Firebase匿名認証＋定型称号組み合わせ・推し歌人アイコンによる全国参考ランキング（札流し100首タイム等） |
| **Phase 3: 世界観・継続体験** | 13 | [2026-12-28_poet-stories-and-mission-progression.md](./backlog/todo/2026-12-28_poet-stories-and-mission-progression.md) | 歌人ストーリー＆和歌クイズ（段階拡充）＋競技かるたプレイミッション＆報酬ポイント付与 |
| **Phase 3: 世界観・継続体験** | 14 | [2026-12-28_playstyle-character-diagnosis.md](./backlog/todo/2026-12-28_playstyle-character-diagnosis.md) | オリジナル競技かるた打ち筋タイプ診断（質問診断＋実戦スタッツ自動診断）＆相性歌人・練習提案 |
| **Phase 3: 世界観・継続体験** | 15 | [2026-12-28_ogura-hyakunin-isshu-card-style.md](./backlog/todo/2026-12-28_ogura-hyakunin-isshu-card-style.md) | 小倉百人一首（伝統和風・和紙金箔フレーム＋絵札段階対応）カードデザイン切替 |
| **Phase 3: 世界観・継続体験** | 16 | [2026-12-28_missing-poet-character-illustrations.md](./backlog/todo/2026-12-28_missing-poet-character-illustrations.md) | 未作成92名の現代風歌人イラストのバッチ別段階追加（SSR→五色別など、他フェーズと並行進行可） |
| **Phase 4: 大型拡張・グローバル** | 17 | [2026-12-28_gacha-and-cosmetic-collection-system.md](./backlog/todo/2026-12-28_gacha-and-cosmetic-collection-system.md) | **無償ポイント限定**のガチャ演出・歌人カード豪華枠・アイコン＆フレーム収集（ランキング表示連動） |
| **Phase 4: 大型拡張・グローバル** | 18 | [2026-12-29_english-localization-i18n.md](./backlog/todo/2026-12-29_english-localization-i18n.md) | 英語UI辞書完遂・全100首ローマ字札補助・歌人名＆現代語訳の英語ローカライズ公開 |
| **Phase 4: 大型拡張・グローバル** | 19 | [2026-12-28_competitive-karuta-recitation-audio.md](./backlog/todo/2026-12-28_competitive-karuta-recitation-audio.md) | 権利クリアな競技かるた公式風読み上げ音源の調達・序歌・決まり字タイムスタンプ同期再生 |
