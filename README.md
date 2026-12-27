# 天守 正面を向け！（Castle, Face Me!）

回転台に載って流れてくる日本の名城を回し、太鼓の瞬間に正面でピタリと止める 3D ゲームです。23 城、20 言語。

**遊ぶ： https://techgymjp.github.io/tenshu/**

- 静的サイトです。ビルドは不要で、`main` の内容がそのまま GitHub Pages で公開されます
- 手元で動かす： `python3 -m http.server` を実行し、http://localhost:8000/ を開く

| ファイル | 内容 |
|---|---|
| `castles.js` | 城の形のデータ |
| `builder.js` | 屋根・破風・石垣・木などの部品 |
| `scene.js` | 照明・空・回転台・演出。スマホでは自動で軽い設定になる |
| `audio.js` | 音。開始前にすべて波形へ書き出しておき、プレイ中は再生だけを行う |
| `game.js` | 進行・操作・判定・結果とシェア |
| `i18n.js`、`lang/` | 20 言語の文言（使う言語だけを読み込む） |
| `howto.html` | 遊び方と城の一覧 |

確認用の URL： `?lang=en`（言語）、`?q=low` / `?q=high`（画質）、`?lv=7`（途中から。記録は残らない）

城の形はゲーム用に簡略化しています。江戸城と安土城の天守は現存せず、姿は想像を含みます。

使用ライブラリ： [three.js](https://threejs.org/)（MIT License、`vendor/`）
