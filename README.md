# 天守 正面を向け！（Castle, Face Me!）

回転台に載って流れてくる日本の名城を回し、太鼓の瞬間に正面でピタリと止める 3D ゲームです。23 城、20 言語。

**遊ぶ： https://techgymjp.github.io/tenshu/**

- Web 版は静的サイトです。ビルドは不要で、`main` の内容がそのまま GitHub Pages で公開されます
- 手元で動かす： `python3 -m http.server` を実行し、http://localhost:8000/ を開く

| ファイル | 内容 |
|---|---|
| `castles.js` | 城の形のデータ |
| `builder.js` | 屋根・破風・石垣・木などの部品 |
| `lantern.js` | 庭の石灯籠 |
| `scene.js` | 照明・空・回転台・演出。スマホでは自動で軽い設定になる |
| `audio.js` | 音。開始前にすべて波形へ書き出しておき、プレイ中は再生だけを行う |
| `game.js` | 進行・操作・判定・結果とシェア |
| `i18n.js`、`lang/` | 20 言語の文言（使う言語だけを読み込む） |
| `howto.html` | 遊び方と城の一覧 |
| `ads.js`、`ads-config.js`、`build-info.js` | 広告とバージョン表示（Android アプリのときだけ動く） |
| `fonts/` | 見出しの字体 Shippori Mincho（使う文字だけを同梱） |
| `android/`、`scripts/build-web.js`、`assets/` | Android アプリ、アプリ用のファイル作成、アイコンと起動画面の元画像 |

確認用の URL： `?lang=en`（言語）、`?q=low` / `?q=high`（画質）、`?lv=7`（途中から。記録は残らない）

城の形はゲーム用に簡略化しています。江戸城と安土城の天守は現存せず、姿は想像を含みます。

## Android アプリ

[Capacitor](https://capacitorjs.com/) でゲームのファイルをアプリに同梱しています（オフラインで遊べる）。構成は techgymjp/jet-fighter の `docs/ANDROID_PORTING.md` と同じです。

- パッケージ名： `jp.techgym.tenshu`
- アプリ名： ストアでは「天守 正面を向け！」（英語「Castle, Face Me!」）、ホーム画面では「天守」（英語「Castle Face Me」）。ホーム画面の名前は端末の言語に合わせて 20 言語
- 動作確認用（テスト広告）： https://github.com/techgymjp/tenshu/releases/tag/android-latest
  （APK 直接： https://github.com/techgymjp/tenshu/releases/latest/download/tenshu.apk ）

![リリース画面の QR コード](docs/apk-qr.png)

- 縦画面固定・全画面。戻るボタンは、プレイ中は一時停止、一時停止中は再開、遊び方は閉じる、それ以外は終了
- 広告（AdMob）
  - バナー： タイトル・遊び方・一時停止・結果画面だけ（プレイ中は出さない）
  - 全画面広告： 開始、もう一度、再開、タイトルへ戻るとき
  - リワード広告： BAD のあと「広告を見てやり直す」。同じ城・同じ向きでやり直せる（1 ゲーム 5 回まで。結果とシェア文に回数が出る）
- ビルドは GitHub Actions（`.github/workflows/android.yml`）。`main` への push のたびに Release `android-latest` の `tenshu.apk` を差し替え、
  署名鍵の Secrets（`ANDROID_KEYSTORE_BASE64`、`ANDROID_KEYSTORE_PASSWORD`、`ANDROID_KEY_ALIAS`、`ANDROID_KEY_PASSWORD`）があれば Google Play 用の AAB も作る
- AdMob の ID： 広告ユニット 3 つは `ads.js` の `production`、アプリ ID は `android/app/src/main/res/values/strings.xml` の `admob_app_id`。
  本番の広告が出るのは AAB だけで、動作確認用の APK はテスト広告
- ストアの掲載文と画像： `docs/store/`

文言を増やして見出しに新しい漢字を使うときは、`fonts/` に字があるかを確かめてください（ない字は端末の明朝体で出ます）。

使用ライブラリ： [three.js](https://threejs.org/)（MIT License、`vendor/`）
