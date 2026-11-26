# Privacy Policy — 2FA Autofill with Windows Hello

Effective date: November 26, 2026

## Overview

2FA Autofill with Windows Hello ("the Extension") is a Chrome extension that
generates time-based one-time passcodes (TOTP) for two-factor authentication
(2FA) and, only after the user verifies with Windows Hello (WebAuthn), fills
the generated code into a sign-in form.

The Extension runs entirely on your device. It has no server, no user
accounts, and no analytics.

## Data the Extension handles

The following data is stored only in the browser's local extension storage
(`chrome.storage.local`) on your own device, because the Extension cannot
generate your codes without it:

- For each 2FA account you register: the site domain, the username, and the
  TOTP secret key.
- The credential ID of the passkey you register for Windows Hello
  verification (a random identifier, not biometric data).

When you use the "Scan 2FA QR Code" context-menu item, the QR code image you
selected is read and decoded locally in the page, in memory only, to extract
the standard `otpauth://` registration data. The image itself is not stored
or transmitted anywhere.

## What the Extension does NOT do

- It does not collect, transmit, upload, sell, or share any data. The
  Extension makes no network requests and has no backend.
- It does not use analytics, advertising, tracking, or cookies.
- It never receives your biometric data. Windows Hello verification is
  performed by the operating system through the WebAuthn API; the Extension
  only receives the success or failure result.
- Website content is accessed only to detect 2FA code input fields, to show
  the account picker next to a focused field, and to fill in a code after
  you select an account and pass Windows Hello verification.

## Data retention and deletion

Your registered accounts remain in local storage until you delete them.
You can delete any account at any time from the Extension's popup, and
uninstalling the Extension removes all of its locally stored data.

## Changes to this policy

If this policy changes, the updated version will be published at this URL
with a new effective date.

## Contact

Questions about this policy can be filed as an issue on the project's
GitHub repository: https://github.com/Rin-ot/2FA-Extension/issues

---

# プライバシーポリシー — 2FA Autofill with Windows Hello

発効日：2026年11月26日

## 概要

2FA Autofill with Windows Hello（以下「本拡張機能」）は、二要素認証（2FA）用の
時間ベースワンタイムパスコード（TOTP）を生成し、Windows Hello（WebAuthn）で
本人が確認できた場合にのみ、生成したコードをサインインフォームへ自動入力する
Chrome拡張機能です。

本拡張機能は利用者の端末上でのみ動作します。サーバー、ユーザーアカウント、
アクセス解析は一切ありません。

## 取り扱うデータ

以下のデータは、コード生成に不可欠なため、利用者自身の端末上のブラウザの
ローカルストレージ（`chrome.storage.local`）にのみ保存されます。

- 登録した2FAアカウントごとに：サイトのドメイン、ユーザー名、TOTPシークレットキー
- Windows Hello確認用に登録したパスキーのクレデンシャルID
  （ランダムな識別子であり、生体情報ではありません）

右クリックメニュー「Scan 2FA QR Code」を使った場合、選択したQRコード画像は
ページ内でメモリ上のみ読み取ってデコードし、標準の `otpauth://` 登録情報を
取り出します。画像自体を保存・送信することはありません。

## 行わないこと

- データの収集、送信、アップロード、販売、第三者への共有は一切行いません。
  本拡張機能はネットワークリクエストを行わず、バックエンドも持ちません。
- アクセス解析、広告、トラッキング、Cookieの利用はありません。
- 生体情報を受け取ることはありません。Windows Helloの確認はOSがWebAuthn API
  経由で行い、本拡張機能が受け取るのは成功／失敗の結果のみです。
- Webサイトの内容へは、2FAコード入力欄の検出、フォーカスした入力欄の横への
  アカウント選択UIの表示、およびアカウント選択とWindows Hello確認後に
  コードを入力する目的でのみアクセスします。

## データの保持と削除

登録したアカウントは、削除するまでローカルストレージに保持されます。
アカウントは拡張機能のポップアップからいつでも削除でき、本拡張機能を
アンインストールすると、ローカルに保存されたデータはすべて削除されます。

## 本ポリシーの変更

本ポリシーを変更する場合は、発効日を更新したうえで、このURLで公開します。

## お問い合わせ

本ポリシーに関する質問は、プロジェクトのGitHubリポジトリのIssueへお願いします。
https://github.com/Rin-ot/2FA-Extension/issues
