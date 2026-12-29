# 百人一首 KARUTA LAB — 現行仕様書（As-Is）

> 今後の目指す姿（To-Be）・拡張アーキテクチャ方針・やらないこと（Non-Goals）・開発ロードマップについては [REQUIREMENTS.md](./REQUIREMENTS.md) を参照してください。

## 1. コンセプト & 現行機能仕様
- **ターゲット**: 親子（幼児〜小学生の子どもと大人）で楽しくステップアップしながら遊べ、競技かるたの練習・データ分析まで対応するブラウザ完結型百人一首ゲーム。
- **世界観（現代風・歌人召喚 × 競技かるた）**:
  - 全100首の歌人を現代風ファンタジー調にキャラクター化し、各首にレアリティ（`SSR` / `SR` / `R`）、クラス（`帝王` / `雅華` / `風流` / `賢者` / `孤高` の5種）、二つ名（`epithet`）、決め台詞（`quote`）を設定。
  - 描き下ろしキャラクターイラスト実装済み8名（#1 天智天皇、#9 小野小町、#10 蝉丸、#17 在原業平朝臣、#24 菅家、#57 紫式部、#62 清少納言、#77 崇徳院）。未作成の92名はクラス別グラデーション背景＋頭文字クレストのフォールバック表示に対応。
  - 「推し歌人（パートナー）」を1名設定でき（初期値: #17 在原業平朝臣）、ホーム画面・対局中ステージ・結果画面でボイス（Web Speech API）や決め台詞を演出。
  - 対局中に正解札を獲得すると「歌人召喚カットイン」が表示され、獲得回数に応じて歌人名鑑上の「絆Lv（最大 Lv.10）」が上昇する。
- **画面構成（4ビュー＋3モーダル）**:
  - `view-home`（ホーム）: 推し歌人＆プレイヤー段位/XPバナー、枚数・空札設定、出題セット、対戦モード・読み上げテンポ・キッズアシスト、ピックアップ歌人ギャラリー、スキン着せ替え、対局スタートボタン。
  - `view-play`（対戦アリーナ）: 上部HUD（残り場札・残り山札・スコア・コンボ・お手付き）、読み上げステージ（プログレスバー・もう一度読む・空札スルー）、歌人召喚カットイン、フィードバックバー、場札グリッド。
  - `view-stats`（スタッツ分析ラボ）: 全体KPI（6指標）、決まり字数別（1〜6字）獲得率＆平均反応速度グラフ、直近15対局の成長トレンドグラフ、実績バッジ（10種）、全100首詳細テーブル（検索・決まり字/苦手/プレイ済みフィルタ・ソート）、「苦手札で特訓する」起動、JSON出力、データ初期化。
  - `view-zukan`（歌人名鑑）: 全100首の歌人カード一覧（イラスト有無・レアリティ・クラス・五色・決まり字数フィルタ＆キーワード検索）。
  - モーダル: 対局結果モーダル（`modal-result`）、歌人・和歌詳細モーダル（`modal-poem`）、スタッツ初期化確認モーダル（`modal-reset`）。
- **段階的な枚数・空札・出題セット設定**:
  - **場札枚数**: `5 / 10 / 20 / 30 / 50 / 100` 枚の6段階。
  - **空札（からふだ）枚数**: `0 / 5 / 10 / 20 / 30 / 50` 枚の6段階（`cardCount + karaCount <= 100` に自動制約。場札50＋空札50で競技かるた本番ルールに対応）。
  - **出題セット**: `featured`（ピックアップ優先） / `random`（ランダム出題） / `goshiki`（五色百人一首: 青・桃・黄・緑・橙 各20首） / `kimariji12`（1・2字決まり優先） / `weak`（苦手札特訓: 獲得率とお手付き数から算出）。
- **対戦モード & 読み上げテンポ**:
  - **対戦相手（`opponentMode`）**: `solo`（ソロ練習） / `easy`（CPU よわい） / `normal`（CPU ふつう） / `hard`（CPU つよい） / `master`（CPU 名人）の5段階。
  - **読み上げテンポ（`tempoId`）**: `slow`（ゆっくり） / `normal`（標準バランス） / `pro`（競技テンポ） / `fast`（超ハイテンポ）の4段階。Web Speech API（`ja-JP`）の `rate`・`pitch` と画面上の文字送り間隔（`charMs`）が連動。
  - **効果音**: Web Audio API のオシレーター合成による効果音（札払い・お手付き・空札パス・CPU獲得・開始音）。
- **着せ替えスキン（4テーマ）**:
  - `tatami`（畳クラシック） / `sakura`（さくら和モダン） / `cyber`（サイバーネオン） / `pastel`（パステルキッズ）。CSSカスタムプロパティにより背景・カード・アクセント配色を即時切替。
- **ゲーミフィケーション**:
  - 獲得枚数・空札回避・ノーお手付きボーナス・最大コンボに応じた XP 獲得、レベル算出、段位8段階（見習い〜名人 / クイーン）、実績バッジ10種、獲得率60%以上での紙吹雪演出（`canvas-confetti`）。
- **キッズ・学習アシスト**:
  - すべてひらがな表示（`hiraganaOnly`）、札の横書き切替（`horizontalText`、OFFで伝統的な縦書き `vertical-rl`）、読み上げ中の決まり字ハイライト（`showKimariji`）、場札の決まり字ヒントバッジ（`showCardHint`）、音声読み上げ ON/OFF（`voiceOn`）、効果音 ON/OFF（`soundOn`）。

## 2. 状態管理・データモデル（現行 `karuta_lab_state_v2`）
- `POEMS[100]` (`data/poems.json`):
  - `{ id, kami, kamiKana, kamiRead, shimo, shimoKana, shimoRead, author, kimariji, kimarijiLen, color, meaning, rarity, poetClass, epithet, quote, hasArt, art }`
- `state.settings`:
  - `{ cardCount, karaCount, setMode, goshikiColor, opponentMode, partnerPoemId, tempoId, skinId, hiraganaOnly, horizontalText, showKimariji, showCardHint, voiceOn, soundOn }`
- `state.game`:
  - `{ active, deck, deckIndex, fieldCards, currentPoem, isKara, roundDone, readTimer, cpuTimer, nextTimer, readCharPos, roundStartMs, kimarijiPassedMs, playerTaken, cpuTaken, otetsukiCount, karaAvoided, combo, maxCombo, roundReactionList[], sessionHadOtetsuki }`
- `state.stats` (`localStorage` キー: `karuta_lab_state_v2`、`karuta_lab_state_v1` からのフォールバック読込あり):
  - `{ xp, totalGames, totalRounds, totalTaken, totalOtetsuki, totalKaraAvoided, fastestMs, history[], perPoem: { [id]: { seen, taken, otetsuki, totalMs, fastestMs } }, unlockedBadges[] }`

## 3. 計測・判定ロジック
- **反応速度**: 上の句の文字送りが決まり字文字数（`kimarijiLen`）に到達した時刻（`kimarijiPassedMs`）を基準とし、正解札をタップするまでのミリ秒（ms）を計測する。決まり字到達前に取った場合（見切り取り）はラウンド開始時刻（`roundStartMs`）を基準とし、最小値は `80ms` にクランプする。
- **CPU獲得判定**: ソロ以外かつ場札がある場合、決まり字到達時点で難易度別のランダム遅延タイマー（`easy`: 2.6〜4.6s / `normal`: 1.3〜2.6s / `hard`: 0.65〜1.45s / `master`: 0.26〜0.72s）を起動し、プレイヤーより先に発火すると CPU 獲得となる。
- **お手付き・空札見切り**:
  - 出題と異なる場札をタップ、空札読み上げ中にいずれかの場札をタップ、または場札が存在するのに「空札スルー」を押した場合にお手付き（`otetsukiCount++`、コンボリセット）とし、該当札の個別スタッツ `otetsuki` に加算する。
  - 空札読み上げ中に「空札スルー」ボタンを押すか、上の句読み上げ完了後お手付きなしで `1,500ms` 経過すると空札回避成功（`karaAvoided++`）となる。
