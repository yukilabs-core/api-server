---
title: "Express でルーターファイルを分けると認証ミドルウェアが適用されない"
tags: [express, middleware, auth, security]
severity: high
date: "2026-08-02"
---

## 症状

`src/routes/monitoring.js` を独立ファイルに切り出した結果、
`index.js` の `authMiddleware` が monitoring ルートに適用されていなかった。
全エンドポイント (`/health/detailed`, `/metrics`, `/errors`, `/dashboard`) が無認証でアクセス可能だった。

## 原因

Express のルーターファイルは独立した Mini-app として動作する。
`index.js` 側でグローバルに `app.use(authMiddleware)` していても、
ルーターを `app.use('/api/monitoring', monitoringRoutes)` でマウントする位置によっては
適用されないケースがある（マウント前に宣言していれば適用されるが、忘れやすい）。

また、ルーターファイル内で認証を追加し忘れると単体テストは通っても本番でも抜ける。

## 解決策

ルートマウント時に明示的にミドルウェアを差し込む。

```js
// index.js
import authMiddleware from './src/middleware/auth.middleware.js';
import requireRole from './src/middleware/roleMiddleware.js';

// 認証・認可が必要なルートは登録時に宣言
app.use('/api/monitoring', authMiddleware, requireRole('admin'), monitoringRoutes);
```

この書き方なら「このルートには admin 必須」が index.js を見るだけで一覧できる。

## 予防

- 新しいルーターを追加するときは index.js の `app.use(...)` 行で認証要件を宣言する
- 管理系・内部メトリクス系のエンドポイントはデフォルトで `requireRole('admin')` を疑う
- ルーターファイル内のテストは認証なしで動くため、認証の有無はインテグレーションテストで確認する
