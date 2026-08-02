---
title: "Supabase .or() フィルタ文字列への user input 直接展開でインジェクション"
tags: [supabase, postgrest, injection, security]
severity: high
date: "2026-08-02"
---

## 症状

Supabase JS クライアントの `.or()` に user input を直接テンプレートリテラルで展開していた。

```js
// 危険
query = query.or(`title.ilike.%${filters.q}%,description.ilike.%${filters.q}%`);
```

PostgREST の `.or()` は文字列をそのままフィルタ構文として解釈するため、
`filters.q` に `)or(id.gt.0` のような値を入れるとフィルタ構造が破壊される。

## 原因

Supabase JS クライアントの `.eq()` / `.ilike()` などの個別メソッドは内部でエスケープするが、
`.or(string)` は文字列を Raw PostgREST フィルタとして直接 URL クエリに渡す。
ユーザー入力値がそのまま流れるとフィルタのグループ化・論理演算子を操作できる。

## 解決策

展開前に PostgREST フィルタ構文文字を除去する。

```js
if (filters.q) {
  const q = String(filters.q).replace(/[(),]/g, '');
  query = query.or(`title.ilike.%${q}%,description.ilike.%${q}%`);
}
```

除去対象: `(` `)` `,`（条件グループ・OR 区切りに使われる文字）

## 予防

- `.or(string)` を使う場合は必ず user input をサニタイズしてから渡す
- 単一カラム検索なら `.ilike('title', \`%${q}%\`)` でメソッドチェーンを使う方が安全
- Supabase の `.or()` は「SQL の OR を文字列で書ける便利API」ではなく「Raw フィルタ文字列」と認識する
