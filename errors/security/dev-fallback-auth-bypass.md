---
title: "外部認証サービス未設定時の dev fallback がパスワード検証をスキップ"
tags: [auth, security, supabase, dev-fallback]
severity: high
date: "2026-08-02"
---

## 症状

`SUPABASE_URL` / `SUPABASE_KEY` が未設定のとき、login が email の存在確認だけでトークンを発行していた。
任意のメールアドレスで任意のパスワードを入力するとログインできる状態だった。

```js
// 危険だったコード
} else {
  // Dev fallback: look up by email only (no password check)
  console.warn('[AuthService] SUPABASE not configured — skipping password verification');
  const { data: user } = await supabase.from('users').select(...).eq('email', email).single();
  // password は一切チェックしない
}
```

## 原因

「開発時は Supabase を立てなくても動かしたい」という意図で追加された fallback。
しかし env 設定ミス・設定漏れで本番に `SUPABASE_URL` が入らなかった場合、
同じコードパスに落ちてパスワード検証がゼロになる。

`register` は同条件で `SERVICE_UNAVAILABLE` を返していたのに `login` だけ fallback があり一貫性もなかった。

## 解決策

外部認証サービスが未設定の場合はフェイルクローズする（fallback を削除）。

```js
} else {
  throw Object.assign(
    new Error('Authentication service unavailable'),
    { code: 'SERVICE_UNAVAILABLE', status: 503 }
  );
}
```

開発時は `.env.local` に Supabase の接続情報を入れるか、ローカル Supabase を使う。

## 予防

- 認証系の dev fallback は作らない。外部サービス未設定 = 起動不可にする
- `register` が `SERVICE_UNAVAILABLE` を返すなら `login` も同じ挙動にする（対称性チェック）
- 新しい環境変数を追加したら「未設定時の挙動」を必ずコードレビューで確認する
- `console.warn` で fallback を知らせているコードは「本番でも動く危険なコード」のシグナルとして疑う
