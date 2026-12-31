# 百人一首 KARUTA LAB — 現行仕様書（As-Is）

> 今後の目指す姿（To-Be）・拡張アーキテクチャ方針・やらないこと（Non-Goals）・開発ロードマップについては [REQUIREMENTS.md](./REQUIREMENTS.md) を参照してください。

## 1. コンセプト & 現行機能仕様
- **ターゲット**: 親子（幼児〜小学生の子どもと大人）で楽しくステップアップしながら遊べ、競技かるたの練習・データ分析まで対応するブラウザ完結型百人一首ゲーム。
- **世界観（現代風・歌人召喚 × 競技かるた）**:
  - 全100首の歌人を現代風ファンタジー調にキャラクター化し、各首にレアリティ（`SSR` / `SR` / `R`）、クラス（内部識別子 `emperor` / `grace` / `elegance` / `sage` / `solitary` → 表示ラベル `帝王` / `雅華` / `風流` / `賢者` / `孤高` の5種）、二つ名（`epithet`）、決め台詞（`quote`）を設定。
  - 描き下ろしキャラクターイラスト実装済み8名（#1 天智天皇、#9 小野小町、#10 蝉丸、#17 在原業平朝臣、#24 菅家、#57 紫式部、#62 清少納言、#77 崇徳院）を外部静的アセット（`public/assets/poets/*.jpg` → 配信時 `assets/poets/*.jpg`）として配置し、ギャラリー・名鑑・カットイン・モーダルアバター等では `<img loading="lazy">` による遅延読み込みを行う（ホーム上部の推し歌人バナーアバターのみ初期 LCP 要素として通常／高優先度読み込み）。未作成の92名はクラス別グラデーション背景＋頭文字クレストのフォールバック表示（共通 `<PoetAvatar />` / `<PoetCard />`）に対応。
  - 「推し歌人（パートナー）」をプロフィールごとに1名設定でき（初期値: #17 在原業平朝臣）、ホーム画面・ヘッダーアバター・対局中ステージ・結果画面でボイス（Web Speech API）や決め台詞を演出。
  - 対局中に正解札を獲得すると「歌人召喚カットイン」が表示され、獲得回数に応じて歌人名鑑上の「絆Lv（最大 Lv.10）」が上昇する。
- **画面構成（主要4タブ［モバイル下部ボトムナビ／PC上部ナビ］＋設定画面＋専用対戦アリーナ＋6モーダル）**:
  - 常設ナビゲーションは主要4タブ（`ホーム / 練習 / スタッツ / 歌人名鑑`）＋ ヘッダー右上クイック操作（アクティブプロフィール切替ピル・効果音 ON/OFF トグル・設定ギアアイコン）で構成し、常設「対戦」タブは持たず各開始ボタンから専用アリーナ画面へ遷移する。
  - **レスポンシブナビゲーション & セーフエリア対応（`768px` / `md` 境界）**:
    - モバイル幅（`< 768px`）ではヘッダーにロゴ・アプリタイトル・右上3操作のみをゆとりをもって配置し、主要4タブはセーフエリア対応（`viewport-fit=cover` + `env(safe-area-inset-*)`）の下部固定ボトムナビ（`MobileBottomNav`）に表示する。対局アリーナ（`PlayArenaView`）表示中は下部ボトムナビを自動的に非表示とし、場札領域を確保する。
    - タブレット・PC幅（`>= 768px`）ではヘッダー内に主要4タブのインライン上部ナビを表示し、下部ボトムナビは非表示とする。
  - `HomeView`（ホーム）:
    - **モバイル幅（`< 768px`）1画面完結ロビー**: スクロール不要でファーストビューから1タップで対局開始できるロビー構成。①パートナー歌人ヒーロー（大きめのポートレート・タップで決め台詞読み上げ・プロフィール切替・段位/XP・推し変更導線・4指標サマリー）、②メイン対局カード（現在のルール要約チップ、`かるた対局をスタート！` ボタン、`ルール・対戦相手をかえる` ボトムシート起動ボタン）、③2列サブカード（`ひとりで練習` ソロ即開始・`歌人名鑑` 獲得数表示＆遷移）、④1行環境・アシスト設定サマリー帯（`SettingsView` 導線）で構成する。
    - **タブレット・PC幅（`>= 768px`）**: 推し歌人＆プレイヤー段位/XPバナー、インラインの枚数・空札設定・出題セット・対戦モード選択、対局スタートボタン、環境・学習アシスト状態サマリー、ミッション表示枠（Phase 3 準備枠）の2カラム（`lg:grid-cols-12`）構成。
  - `TrainView`（かるた練習道場）: 現在の苦手札対象数を可視化して即座に起動できる「苦手札ピンポイント特訓」、および Phase 2 で段階公開予定の練習メニュー（決まり字・下の句暗記、札流しタイムアタック、語呂合わせ暗記ノート）の受け皿枠。
  - `StatsView`（スタッツ分析ラボ、`React.lazy` 遅延ロード）: 全体KPI（6指標）、決まり字数別（1〜6字）獲得率＆平均反応速度グラフ（狭幅画面向けコンパクト軸ラベル対応）、直近15対局の成長トレンドグラフ、実績バッジ（10種）、全100首詳細テーブル（検索・決まり字/苦手/プレイ済みフィルタ・ソート、CSS `@container` クエリにより狭幅では横スクロール不要のスタックカード表示・広幅ではstickyヘッダー付き9列テーブル表示）、「苦手札で特訓する」起動、設定画面のデータ管理セクションへの導線。
  - `ZukanView`（歌人名鑑）: 全100首の歌人カード一覧（共通 `<PoetCard />`、イラスト有無・レアリティ・クラス・五色・決まり字数フィルタ＆キーワード検索、モバイル2列フィルタグリッド対応）。
  - `SettingsView`（環境・アプリ設定）: ヘッダー右上の設定ギアアイコン（またはホーム・スタッツからの導線）で開く独立設定画面。着せ替えスキン4種、表示・学習アシスト4種（ひらがな・横書き・決まり字ハイライト・札ヒントバッジ）、音声・読み上げテンポ（音声読み上げ・効果音・テンポ4段階＋競技読み上げ音源受け皿）、言語・進行オプション受け皿、プロフィール・データ管理（最大5枠の複数プロフィール切替・作成・編集・削除、全プロフィール一括／現在プロフィール単体の JSON バックアップ出力、厳格スキーマ検証付き JSON バックアップ復元＋将来の Firebase 匿名認証 `uid` が復元対象外である旨の案内、現在プロフィールのみの戦績初期化／全データ完全消去）を集約。
  - `PlayArenaView`（専用対戦アリーナ）: 上部HUD（残り場札・残り山札・スコア・コンボ・お手付き・ヒント切替・終了）、読み上げステージ（パートナーアイコン・プログレスバー・もう一度読む・空札スルー）、歌人召喚カットイン（反応速度表示付き）、フィードバックバー、場札グリッド（共通 `<KarutaCard />`、縦書きひらがな折り返し高さ拘束および決まり字ヒントバッジ重なり防止クリアランス対応）。
  - モーダル（ネイティブ `<dialog>` + `showModal()` ベース、`Escape` クローズ対応）: ルール変更ボトムシートモーダル（`RuleBottomSheetModal`、モバイル下部シート表示・対戦相手→場札→出題セット→空札の順で設定し下部固定ボタンから即対局開始可能、Light Dismiss 対応）、対局結果モーダル（`ResultModal`）、歌人・和歌詳細モーダル（`PoemDetailModal`、モバイル右上閉じるオーバーレイボタン・背景クリック Light Dismiss 対応）、プロフィール切替・管理モーダル（`ProfileManagerModal`、一覧表示時は Light Dismiss 対応）、バックアップ復元確認モーダル（`BackupImportConfirmModal`、Light Dismiss 対応）、データ初期化確認モーダル（`ResetConfirmModal`、「現在のプロフィールのみ戦績初期化」と「全データ完全消去」の2モード対応、Light Dismiss 対応）。
- **親子共用ローカル複数プロフィール管理 & JSONバックアップ**:
  - **複数プロフィール（最大5枠）**: ヘッダー右上・ホーム画面バナー・設定画面から `ProfileManagerModal` を開き、2タップで家族の別プロフィールへ即座に切替可能。プロフィールごとに表示名（1〜20文字）・推し歌人アイコン・設定（スキン・ひらがな表示・テンポ等）・実戦スタッツ・練習記録・XP/段位/バッジを完全分離保持する。新規作成時の初期 `settings.lang` は `navigator.language` 自動判定値（`'ja'` / `'en'`）を設定。最後の1枠は削除不可とし、削除時は確認ビューを挟む。また対局中にプロフィール切替・削除・復元・全初期化を行った場合は進行中の対局・音声を安全に中断する。
  - **JSON バックアップ出力・厳格検証インポート**: `backupService.ts` により「全プロフィール一括バックアップ（`scope: 'all'`）」および「単体プロフィールバックアップ（`scope: 'single-profile'`）」の JSON 出力に対応。インポート時はファイルサイズ上限（2MB）・JSON構文・プロトタイプ汚染キー・ネスト深さ・全フィールドの型／列挙値／数値範囲／文字列長を厳格検証し（生の `AppStorageStateV3` JSON も受理）、不正ファイルは既存データを一切変更せずエラーメッセージを表示する。単体プロフィール復元時は空き枠があれば「新規枠追加」と「現在のプロフィールへ上書き」を選択可能。
- **段階的な枚数・空札・出題セット設定**:
  - **場札枚数**: `5 / 10 / 20 / 30 / 50 / 100` 枚の6段階。
  - **空札（からふだ）枚数**: `0 / 5 / 10 / 20 / 30 / 50` 枚の6段階（`cardCount + karaCount <= 100` に自動制約。場札50＋空札50で競技かるた本番ルールに対応）。
  - **出題セット**: `featured`（ピックアップ優先） / `random`（ランダム出題） / `goshiki`（五色百人一首: 青・桃・黄・緑・橙 各20首） / `kimariji12`（1・2字決まり優先） / `weak`（苦手札特訓: 獲得率とお手付き数から算出）。
- **対戦モード & 読み上げテンポ**:
  - **対戦相手（`opponentMode`）**: `solo`（ソロ練習） / `easy`（CPU よわい） / `normal`（CPU ふつう） / `hard`（CPU つよい） / `master`（CPU 名人）の5段階（`OpponentProvider` インターフェースにより `SoloOpponentProvider` / `CpuOpponentProvider` としてエンジンから疎結合化）。
  - **読み上げテンポ（`tempoId`）**: `slow`（ゆっくり） / `normal`（標準バランス） / `pro`（競技テンポ） / `fast`（超ハイテンポ）の4段階。Web Speech API（`ja-JP`）の `rate`・`pitch` と画面上の文字送り間隔（`charMs`）が連動。
  - **効果音**: Web Audio API のオシレーター合成による効果音（札払い・お手付き・空札パス・CPU獲得・開始音）。
- **着せ替えスキン（4テーマ）**:
  - `tatami`（畳クラシック） / `sakura`（さくら和モダン） / `cyber`（サイバーネオン、`color-scheme: dark`） / `pastel`（パステルキッズ）。設定画面から選択でき、CSSカスタムプロパティにより背景・カード・アクセント配色を即時切替。
- **ゲーミフィケーション**:
  - 獲得枚数・空札回避・ノーお手付きボーナス・最大コンボに応じた XP 獲得、レベル算出、段位8段階（内部キー `apprentice`〜`master` → 表示 `見習い`〜`名人 / クイーン`）、実績バッジ10種、獲得率60%以上での紙吹雪演出（`canvas-confetti`）。
- **キッズ・学習アシスト**:
  - 設定画面の「表示・学習アシスト」および「音声・読み上げテンポ」セクションに集約: すべてひらがな表示（`hiraganaOnly`）、札の横書き切替（`horizontalText`、OFFで伝統的な縦書き `vertical-rl`）、読み上げ中の決まり字ハイライト（`showKimariji`）、場札の決まり字ヒントバッジ（`showCardHint`）、音声読み上げ ON/OFF（`voiceOn`）、効果音 ON/OFF（`soundOn`、ヘッダー右上アイコンと同期）。

## 2. 状態管理・永続化モデル（現行 `karuta_lab_state_v3`）
- `POEMS[100]` (`data/poems.json`):
  - `{ id, kami, kamiKana, kamiRead, shimo, shimoKana, shimoRead, author, kimariji, kimarijiLen, color, meaning, rarity, poetClass, epithet, quote, hasArt, art }`（`poetClass` は英語スラッグ `'emperor' | 'grace' | 'elegance' | 'sage' | 'solitary'`）
- `StorageRepository` / `LocalStorageAdapter` (`localStorage` ルートキー: `karuta_lab_state_v3`):
  - UI コンポーネントは `localStorage` に直接アクセスせず、`StorageRepository` 経由で読み書きする（最大 `MAX_PROFILES = 5` 枠）。
  - ルート構造: `{ schemaVersion: 3, activeProfileId, profiles: { [id]: ProfileData } }`
  - `ProfileData` の5領域:
    - `meta`: `{ id, name, createdAt }`（初期デフォルト: `id: 'default'`, `name: 'プレイヤー1'`）
    - `settings`: `{ cardCount, karaCount, setMode, goshikiColor, opponentMode, partnerPoemId, tempoId, skinId, hiraganaOnly, horizontalText, showKimariji, showCardHint, voiceOn, soundOn, lang, cardStyle, allUnlocked }`
    - `matchStats`: `{ totalGames, totalRounds, totalTaken, totalOtetsuki, totalKaraAvoided, fastestMs, history[], perPoem: { [id]: { seen, taken, otetsuki, totalMs, fastestMs } } }`
      - `history[]` の新規記録レコードには `assistUsed: boolean`（対局開始時点または対局中の切替を含め、`showKimariji` または `showCardHint` が一度でも ON であった場合に `true`、終始両方 OFF の場合に `false` ※`hiraganaOnly`・`horizontalText` は含めない）を付与する。
    - `training`: `{ memorization: {}, mnemonics: {}, fudanagashi: { bestMsBySet: {}, history: [] } }`
    - `progression`: `{ xp, unlockedBadges[], unlockStep, onboardingDone, points, completedMissions[], ownedCosmetics: { icons[], frames[], cardBorders: {} } }`
  - **旧データ自動マイグレーション・2種類の初期化とロールバック保護**:
    - `karuta_lab_state_v3` が未存在の場合、`karuta_lab_state_v2` → `karuta_lab_state_v1` の順で探索し、デフォルトプロフィールへ自動変換して `v3` に保存する（旧 `verticalText` は `!verticalText` として `horizontalText` へ変換、旧 `totalGames > 0` の場合は `allUnlocked: true` かつ `onboardingDone: true`、`unlockStep: 1` を設定）。
    - 旧キー（`v2` / `v1`）はマイグレーション後も削除せず読み取り専用バックアップとして保持する。`StorageRepository.resetProfileStats()` は対象プロフィールの戦績・練習記録・進行報酬のみをリセット（設定・他プロフィール・旧キーは維持）し、`StorageRepository.resetAllData()`（全データ初期化）実行時のみ `v3`・`v2`・`v1` すべてを削除して初期状態へ再生成する。
- **軽量 i18n 基盤**:
  - `useTranslation()` / `t(key, params)` により UI 文言およびクラス・段位・バッジ・スキン表示名を辞書解決する。`settings.lang` の初期値は `navigator.language` 自動判定値（`ja` / `en`）を保持し、英語辞書本実装（Phase 4）までは表示を `ja` 辞書へフォールバックする。

## 3. 計測・判定ロジック（`MatchSessionEngine`）
- **反応速度**: 上の句の文字送りが決まり字文字数（`kimarijiLen`）に到達した時刻（`kimarijiPassedMs`）を基準とし、札クリック時のネイティブイベント発火時点 `performance.now()` との差分ミリ秒（ms）を計測する。決まり字到達前に取った場合（見切り取り）はラウンド開始時刻（`roundStartMs`）を基準とし、最小値は `80ms` にクランプする。
- **CPU獲得判定**: `CpuOpponentProvider` により、ソロ以外かつ場札がある場合、決まり字到達時点で難易度別のランダム遅延タイマー（`easy`: 2.6〜4.6s / `normal`: 1.3〜2.6s / `hard`: 0.65〜1.45s / `master`: 0.26〜0.72s）を起動し、プレイヤーより先に発火すると CPU 獲得となる。
- **お手付き・空札見切り**:
  - 出題と異なる場札をタップ、空札読み上げ中にいずれかの場札をタップ、または場札が存在するのに「空札スルー」を押した場合にお手付き（`otetsukiCount++`、コンボリセット）とし、該当札の個別スタッツ `otetsuki` に加算する。
  - 空札読み上げ中に「空札スルー」ボタンを押すか、上の句読み上げ完了後お手付きなしで `1,500ms` 経過すると空札回避成功（`karaAvoided++`）となる。
  - 途中終了（中断）した対局は `matchStats` に加算せず、完走した通常対局のみコミットする。

## 4. 技術アーキテクチャ・ビルド・テスト基盤
- **フロントエンドビルド**: React + TypeScript + Vite + Tailwind CSS（外部 JS/CSS CDN 依存ゼロ、`base: './'` 相対パス配信）
- **自動テスト**: Vitest（`npm test`）によりマイグレーション、複数プロフィール管理、JSONバックアップ出力・厳格スキーマ検証、設定永続化・後方互換、モバイルUI状態補助・i18nキー整合性、デッキ編成・上限クランプ、対戦セッション計測・`assistUsed` 判定、XP・段位・バッジ算出ロジックを継続検証
- **配信**: `.github/workflows/deploy.yml` による GitHub Actions → GitHub Pages 自動デプロイ（`dist/` 配信）
