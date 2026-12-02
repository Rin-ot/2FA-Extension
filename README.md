# 2FA Autofill with Windows Hello

Chrome用2FAコード生成・自動入力拡張機能（Manifest V3）。TOTPコードをローカルで生成し、Windows Hello（WebAuthn / パスキー）認証を通した場合のみ自動入力します。

※2026/12/02追記: この拡張機能が [Chrome Webstore](https://chromewebstore.google.com/detail/2fa-autofill-with-windows/lgghjahkbjkaeijgocheejnobphfebie) で公開されました！

## Features

- TOTPコードの生成・一覧表示（ポップアップ）
- 対応サイトでの2FAコード自動入力（Windows Hello認証後）
- 広範囲のホスト権限は使わず、activeTab によりユーザーが明示的に有効化した
  タブへだけ、その都度スクリプトを注入する方式（v1.1〜）
- 画像の右クリックメニューから2FA用QRコードをスキャンして登録
- アカウント情報は `chrome.storage.local` に保存され、外部サーバーへは送信されません

## Installation (Developer mode)

1. このリポジトリをクローン / ダウンロード
2. Chromeで `chrome://extensions` を開き、デベロッパーモードを有効化
3. 「パッケージ化されていない拡張機能を読み込む」でこのフォルダを選択
4. ポップアップの警告から Windows Hello のセットアップを行い、アカウントを追加
5. 2FAコードを入力したいサイトでは、拡張機能のポップアップを開いて
   「Enable autofill on this tab」を押す（そのタブでのみ自動入力が有効になります。
   ページを移動したら再度押してください）

## Structure

- `manifest.json` — 拡張機能の定義（Manifest V3）
- `src/background.js` — Service Worker（コンテキストメニュー、認証リクエストの中継）
- `src/content.js` / `src/content.css` — ページ側の入力検出・QRスキャン
- `src/popup.html` / `src/popup.js` — アカウント管理ポップアップ
- `src/setup.html` / `src/verify.html` — Windows Hello の登録・認証画面
- `src/auth.js` — WebAuthn（パスキー）登録・検証
- `src/totp.js` — OTPAuth ライブラリ（TOTP生成）
- `src/jsQR.js` — QRコード読み取りライブラリ
- `icons/` — 拡張機能アイコン（16 / 32 / 48 / 128 / 512px）
