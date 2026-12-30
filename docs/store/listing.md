# Google Play ストア掲載情報

techgymjp/play-publisher の Actions（Upload store listing）で登録します。

- 掲載文（20 言語）： `docs/store/listings/listings.json`。直すときは `scripts/store-copy.mjs`（本文）と `scripts/store-aso.mjs`（周辺キーワードの段落）を書き換えて `node scripts/store-text.mjs` を実行する
  （遊び方と城の一覧は、ゲーム内の文言 `lang/` から自動で入る。上限 4,000 文字の近くまで詰め、文字数も確認する）
- リリースノート（20 言語）： `docs/store/release-notes.json`
- 画像： `docs/store/play/<言語コード>/`（`feature-graphic.png` 1024×500、`screenshots/` 1080×1920 を 8 枚）、`docs/store/play/icon-512.png`
- パッケージ名： `jp.techgym.tenshu` ／ カテゴリ： ゲーム ＞ カジュアル
- プライバシーポリシー： 日本語 https://techgym.jp/privacy-policy/ ・英語 https://techgym.jp/privacy-policy-en/
- 広告： あり（AdMob）／アプリ内課金： なし／ターゲットユーザー： 13 歳以上
