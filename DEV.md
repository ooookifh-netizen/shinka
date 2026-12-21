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
  - shell.html: HTML と CSS
- 記録は localStorage（ea_ で始まるキー）。キー名と共有コードの形式は互換性を保つこと
