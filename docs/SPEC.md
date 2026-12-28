# 百人一首 KARUTA LAB — 仕様書

## 1. コンセプト & ユーザー要件マッピング
- **ターゲット**: 親子（幼児〜小学生の子供と大人）で楽しく遊べ、競技かるたの練習・データ分析まで対応するブラウザ完結型百人一首ゲーム。
- **段階的な枚数選択**: 場札を `5 / 10 / 20 / 30 / 50 / 100` 枚の6段階から選択可能。さらに「五色百人一首（青・桃・黄・緑・橙 各20首）」「決まり字別」「苦手札特訓」のセット選択に対応。
- **空札（からふだ）設定**: `0 / 5 / 10 / 20 / 30 / 50` 枚から段階選択可能（場札＋空札 <= 100枚に自動制約、場札50+空札50で競技かるた本番ルールに対応）。
- **今風の詠み人キャラクター（4人）**:
  - みやび（和モダン配信者・標準バランス）
  - レオン（サイバーストリートDJ・ハイテンポ）
  - こはる（競技かるた部主将・本格競技モード）
  - まる（ゆるかわ柴犬マスコット・キッズ向けゆっくり）
  - 各キャラに専用アバター画像、音声読み上げパラメータ（Web Speech API の rate/pitch）、獲得・お手付き・空札スルー・コンボ時の専用セリフを搭載。
- **着せ替えスキン（4テーマ）**:
  - 畳クラシック / さくら和モダン / サイバーネオン / パステルキッズ
  - 画面背景・カード配色・アクセントカラー・札枠スタイルがリアルタイムに変化。
- **ゲーミフィケーション**: XP・レベル・段位（見習い〜名人/クイーン）・コンボ演出・実績バッジ。
- **詳細スタッツ分析（Chart.js + localStorage永続化）**:
  - 全体KPI（総対戦数、獲得率、お手付き率、平均反応速度、最速タイム）
  - 決まり字数別（1〜6字）の獲得率・平均反応速度・お手付き率の複合グラフ
  - プレイ履歴トレンドグラフ
  - 100首個別スタッツテーブル（出題数・獲得数・お手付き数・獲得率・平均反応速度・習熟ランク）＋フィルタ＆ソート＋「苦手札特訓」ワンクリック起動。
- **キッズ・学習アシスト**:
  - すべてひらがな表記 / 漢字まじり表記切替
  - 縦書き札 / 横書き札切替
  - 決まり字ハイライト表示、場札ヒント（頭文字バッジ）ON/OFF
  - 100首図鑑（音声読み上げ・決まり字確認・やさしい現代語訳つき）

## 2. 状態管理・データモデル
- `POEMS[100]`: `{ id, kami, kamiKana, shimo, shimoKana, author, kimariji, kimarijiLen, color, meaning }`
- `state.settings`: `{ cardCount, karaCount, setMode, goshikiColor, opponentMode, cpuLevel, readerId, skinId, hiraganaOnly, verticalText, showKimariji, showCardHint, soundOn, voiceOn }`
- `state.game`: `{ active, phase, deck, fieldCards, currentPoem, isKara, readIndex, kimarijiTime, startTime, score, combo, maxCombo, playerTaken, cpuTaken, otetsukiCount, karaAvoided, results[] }`
- `state.stats` (localStorage保存): `{ xp, totalGames, totalRounds, totalTaken, totalOtetsuki, totalKaraAvoided, fastestMs, history[], perPoem: { [id]: { seen, taken, otetsuki, totalMs, fastestMs } }, unlockedBadges[] }`

## 3. 計測ロジック
- **反応速度**: 上の句の読み上げ開始から決まり字を通過した時刻（または読み上げ開始時刻）を基準に、正解札をタップするまでのミリ秒（ms）を計測。決まり字より前に取った場合は「見切り取り（反応速度 0.00s〜）」として記録。
- **お手付き**: 場札以外の札をタップ、または空札の読み上げ中にいずれかの札をタップした場合にお手付きカウントを加算し、該当出題札（または誤タップ札）のスタッツに記録。
