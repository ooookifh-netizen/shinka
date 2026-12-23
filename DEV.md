# しんか研究所 開発メモ

- 公開: GitHub Pages（main ブランチの index.html）
- 編集するのは src/ の部品。編集後に `python3 build.py` で index.html を作り直してコミットする
- src の構成
  - logic.js: データ（生物・進化・特殊進化・環境・戦術）、戦闘シミュレーション、共有コード
  - part_head.js: 生物の絵（creatureSVG）、能力表示、render
  - part_main.js: タイトル・育成・戦闘前後・結果・図鑑・お世話・家系図・達成報酬・挑戦状・引っ越し
  - part_group.js: 仲間と対戦（データをURLに入れる方式、シーズン、レイド）
  - part_extra.js: 交配・効果音
  - part_audio.js: BGM・キャラの声・会話
  - part_play.js: 戦闘の再生と演出（覚醒・神化の演出）
  - part_save.js: 版の番号（VER）、新しい版のお知らせ、自動バックアップ（引っ越し番号）
  - part_team.js: 3体チーム戦（編成は出場の記録の x 欄に T~ で入れる）、超・神化の試練
  - shell.html: HTML と CSS
- 記録は localStorage（ea_ で始まるキー）。キー名と共有コードの形式は互換性を保つこと
- 版の番号は part_save.js の `VER` だけを変える。build.py が version.json も作り、公開ページはそれを見て古い版の人に知らせる
- 育成の途中保存は `ea_cur`（part_main.js の saveRun / resumeRun）。戦闘に入る前に乱数の状態と種を保存し、再開しても結果は変わらない
- 予告（foreBox / simGen の foresee）は表示だけで、戦闘の計算と乱数には影響させない
- firestore.rules は Firebase のルールの控え。変えたら、作者が Firebase の画面に貼り直す必要がある（ここを変えるだけでは反映されない）
- 作戦の3すくみは logic.js の DIR_G / dirAdv、ストーリーの強さは part_extra.js の STORY_M と GD_M。強さの数値を変えたら、この2つも計算し直す

## v3.1（第3弾）
- `part_run.js`：研究ルート（`r.rt`・`r.hpr`・`mulOf`）、難度（`ea_diff`、`DIFFS`）、継承（`r.inh`）、今日の研究（`ea_today`、出場の記録の x 欄に `D~日付~点~コード~道筋`）、下部のタブ（`tabBar`）。
- 今日の研究の候補は `drawCands` が日付と段階から作る。`genCandidates` の `plain` は解放した進化を混ぜない指定。候補・特性・乱数を変えると、版の違う人と条件がずれる。
- x 欄を書き換えるときは、`withTeam` に `teamSeg` と `daySeg` の両方を渡すこと。

## v3.2
- `part_new.js`：研究道具（`TOOLS`、`r.tool`、`toolFx` は `withHp` の中で1回だけ適用）、ドラフト戦（x 欄に `R~週~番号,作戦×3`）、週のまとめ（`ea_week`）、最初の案内（`GUIDE`、`ea_guide`）。x 欄の書き換えは `setSeg` / `segsOf` を使う。
- `part_wrap.js`：BudouX による文節の折り返し。画面の文字にゼロ幅スペースが入るので、画面から文字を読むときは `\u200b` と `\u2060` を除く。
- （v3.3でテーマ色を青に変更）見た目：`shell.html` の「v3.2 学習図鑑の見た目」以降が最終の指定。色は `:root` の変数。戦闘・進化の演出だけ暗い舞台のまま。

## v3.5
- `part_scene.js`：風景の描画。`SCN`（場面ごとの色と部品の並び）、`scene(id,{h,boss,calm,nocol,notrav,dim,pal})`、`banner`。章の id・環境の id がそのまま場面名。巨大な姿（col）はこのゲームの生物を使う。他作品のキャラや外部の画像は入れない。
- 8地方の `w` が舞台の名前。戦闘の背景は `arenaScene`（物語では `S.scnId` の章の場面）。
- 途中保存や再読み込みのテストは http で配信して行う（file:// では保存が消えることがある）。

## v3.6
- 進化（`confirmEvo` の evo-ov）と神格化・超・神化・覚醒体（`bigReveal`）の演出は、`scene` の風景＋光の柱＋`haloSVG`＋手前の丘（文字の帯）＋`travHTML`（研究者）。見た目の指定は `shell.html` の「v3.6」以降。進む時間は変えていない。

## v3.7
- 研究道具の指定：`TOOL_COST`（30ポイント）。`toolPaid` が3つの候補の外かを見る。今日の研究では使えない。
- 図鑑の整理：`showTidy`。`tidyKeep` が残す理由を返す（神格化・超神化・覚醒・お気に入り・出場中・チーム戦・交換の申し込み中）。2回押しで消す。

## v3.8
- src/part_arena.js：対戦ページ（showArena）と、まとめて参加・結果（showBulk、タブは「結果」「まとめて参加」）。
- 下のメニューの「対戦」は showArena を開く。超・神化の試練の欄は、挑める生物がいるときだけ出る。
- まとめて参加は、選んだ項目だけを、選んだグループに反映する。同じ内容なら1日2回の変更回数は減らない。レイドは raidAttack と同じ乱数の種を使うので、個別に挑んだときと同じダメージになる。
- 保存の形、共有の形、Firestoreのルールは変更なし。

## v3.9
- 超・神化の試練：番人の強さを、挑む子・番人の順・土地・戦い方（手動／オート）ごとに trialTune が模擬戦で決める（1戦あたり勝率 0.2^(1/3)、HP持ち越しも含める）。調整値は TRIAL.rate / top / n / steps。
- 手動は mbBegin を使う。A.hpr で持ち越しHPを渡す。
- 実測（5種×8通り）：有利な作戦を適当に選ぶと 5〜20%、最良の作戦で 21〜38%、不利な作戦はほぼ0%。

## v3.10
- 超・神化の試練の回数制限（1日3回）を廃止。ea_trial は使わなくなった（残っていても影響なし）。
