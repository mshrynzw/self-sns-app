<!--
project: self-sns-app
document: System Architecture
version: 0.1.0
status: draft
created_at: 2026-12-13
updated_at: 2026-12-13
-->

# self-sns-app — System Architecture

`v0.1.0` · `DRAFT`

---

## 1. 概要（Overview）

### 1.1. 本ドキュメントの目的

本ドキュメントは、self-sns-appのシステムアーキテクチャ、技術構成、アプリケーション構造、責務分離、データフロー、インフラストラクチャおよび開発上の設計方針を定義する。

[REQUIREMENTS.md](./REQUIREMENTS.md) で定義された機能要件および非機能要件と、[PWA.md](./PWA.md) で定義されたPWA技術仕様を実現するためのシステム設計を行う。

また、開発者およびAIエージェントが一貫性のある技術的判断を行えるよう、アーキテクチャ上の制約、採用技術、設計原則および未決定事項を明確にする。

### 1.2. 設計目標

- Voidの標準機能を最大限活用する。
- Svelte 5による宣言的かつ型安全なUIを構築する。
- Cloudflareを中心としたインフラストラクチャを構築する。
- 発信者別PWAを単一のアプリケーション基盤から提供する。
- 発信者間のデータ分離を確保する。
- リアルタイム通信とプッシュ通知を適切に分離する。
- 初期開発における複雑性と運用コストを抑制する。
- 将来的な機能拡張に対応できる構造とする。
- AIエージェントによる継続的な開発・保守を容易にする。

### 1.3. ドキュメントの位置づけ

本ドキュメントは以下の情報を含む。

- 確定済みの技術的制約
- 現在のソースコードに基づく実装状況
- アーキテクチャの提案
- 技術検証が必要な設計
- 将来的な拡張候補

提案段階の設計を確定事項として扱ってはならない。

要件定義書との矛盾が発生した場合は、独断で要件を変更せず、開発者に報告する。

### 1.4. 参照した実装

初版作成時の参照コミット：

`262f3b9def45854e79c977ca94f059e2cc6e3bb3`

対象ブランチ：

`main`

主な参照ファイル：

- `package.json`
- `void.config.ts`
- `pages/index.server.ts`
- `db/schema.ts`
- `AGENTS.md`
- `docs/REQUIREMENTS.md`
- `docs/PWA.md`

---

## 2. アーキテクチャ設計原則（Architecture Principles）

### 2.1. Framework First

Voidが提供する標準機能を優先する。

以下の機能について、既存フレームワークの機能を不必要に再実装しない。

- Pages Routing
- Server Routing
- Server Loaders
- Server Actions
- Typed Routing
- Server-side Rendering
- バリデーション
- データベースアクセス
- Cloudflareとの統合

Voidの機能で要件を満たせない場合に限り、追加ライブラリまたは独自実装を検討する。

### 2.2. Cloudflare First

インフラストラクチャはCloudflareを中心に構成する。

外部サービスを追加する場合は、Cloudflareの既存サービスで代替できないかを先に検討する。

ただし、Cloudflareを利用すること自体を目的とした不必要なサービス導入は行わない。

### 2.3. Modular Monolith

初期アーキテクチャとして、モジュラーモノリスを第一候補とする。

単一のアプリケーション基盤を維持しながら、機能単位で責務を分離する。

初期段階ではマイクロサービスアーキテクチャを採用しない。

理由：

- 個人開発における管理負荷の軽減
- デプロイ構成の簡素化
- デバッグの容易性
- インフラコストの抑制
- 型定義やビジネスロジックの共有
- AIエージェントによるコード理解の容易性

必要に応じて通知配信やリアルタイム通信などの一部機能を、Cloudflareの独立した実行コンポーネントへ分離する。

### 2.4. Server First

データ取得、認証、認可、入力検証など、サーバー側で処理すべき責務をクライアント側へ移さない。

初期表示にはVoidのサーバーレンダリング機能を積極的に利用する。

クライアント側のJavaScriptは、インタラクションやブラウザAPIへのアクセスなど、必要な範囲で利用する。

### 2.5. Type Safety

TypeScriptによる型安全性を重視する。

以下の境界において、適切な型定義と実行時検証を行う。

- クライアントとサーバー
- Server LoaderとSvelteコンポーネント
- Server Actionとフォーム入力
- APIリクエストとレスポンス
- データベースとアプリケーション
- リアルタイムイベント
- プッシュ通知ペイロード

型エラーを回避する目的で、不必要に `any` や型アサーションを使用しない。

### 2.6. Separation of Concerns

以下の責務を適切に分離する。

- UI
- プレゼンテーションロジック
- アプリケーションロジック
- ビジネスルール
- 認証・認可
- データアクセス
- 外部サービスとの通信
- PWA関連処理

ただし、責務分離を理由とした過剰なレイヤー構造は避ける。

### 2.7. Security by Design

セキュリティを後から追加する機能として扱わない。

認可、入力検証、秘密情報の管理、発信者間のデータ分離などを、アーキテクチャの初期段階から考慮する。

### 2.8. Progressive Enhancement

JavaScriptやPWA関連機能が利用できない環境でも、可能な限り基本的な公開投稿の閲覧機能を提供する。

### 2.9. Least Complexity

同じ要件を満たせる場合は、より単純で理解しやすく、保守しやすい構成を優先する。

将来的な可能性のみを理由として、不要なインフラストラクチャや抽象化を導入しない。

### 2.10. Documentation Driven Development

実装時には、関連するプロジェクトドキュメントを確認する。

設計変更が発生した場合は、実装だけでなく関連ドキュメントも更新する。

---

## 3. 技術スタック（Technology Stack）

### 3.1. 現在の技術スタック

初版作成時点のソースコードおよび開発環境の確認結果を以下に示す。

| 技術 | バージョン・指定 | 状態 |
|---|---|---|
| Node.js | 24.22.0 | 導入済み |
| pnpm | 12.29.0 | ローカル環境で使用 |
| Void | 1.13.1 | 導入済み |
| @void/svelte | 1.13.1 | 導入済み |
| Svelte | ^5.53.9 | 導入済み |
| TypeScript | ^7.0.2 | 導入済み |
| Vite+ | 1.9.0 | 導入済み |
| Vite+ Core | 8.4.0 | 導入済み |
| Hono | ^4.11.9 | 導入済み |
| Zod | ^4.6.7 | 導入済み |
| Drizzle ORM | 0.45.4 | Void経由で利用 |
| Drizzle Kit | 0.31.11 | Void経由で利用 |
| Cloudflare D1 | — | ローカル動作確認済み |
| Cloudflare Workers | — | 本番利用予定 |
| Git | — | 導入済み |
| GitHub | — | リポジトリ作成済み |
| Cursor | — | 開発エージェントとして利用 |

バージョン情報にはpackage.jsonの指定値と、ローカル環境で確認された実際のバージョンが含まれる。

依存関係の厳密な解決バージョンについては、実装時点のロックファイルおよびインストール済みパッケージを確認する。

### 3.2. 必須技術

以下の技術はREQUIREMENTS.mdに基づき、必須技術として扱う。

- Void
- Svelte 5
- TypeScript
- Vite+
- pnpm
- Cloudflare
- Cloudflare D1

開発者の事前承認なしに、必須技術を別の技術へ置き換えてはならない。

### 3.3. 採用候補技術

| 技術 | 用途 | 状態 |
|---|---|---|
| Better Auth | 認証・セッション管理 | PROPOSED |
| Tailwind CSS | スタイリング | TBD |
| shadcn-svelte | UIコンポーネント | TBD |
| Lucide | アイコン | PROPOSED |
| GSAP | アニメーション | TBD |
| Cloudflare R2 | 画像・メディア保存 | PROPOSED |
| Cloudflare Images | 画像処理 | PROPOSED |
| Cloudflare Durable Objects | リアルタイム通信 | PROPOSED |
| Cloudflare Queues | 非同期通知配信 | PROPOSED |
| Cloudflare KV | 補助的なキャッシュ・設定管理 | TBD |
| Vitest | ユニットテスト | PROPOSED |
| Playwright | E2Eテスト | PROPOSED |
| Web Pushライブラリ | 通知配信 | TBD |
| Workbox | Service Worker関連処理 | TBD |

Better AuthはVoidの依存関係として存在することが以前のインストール結果から確認されている。

ただし、依存関係として存在することと、本プロジェクトの認証方式として正式採用することは区別する。

### 3.4. 技術導入の判断基準

追加ライブラリを導入する場合は、以下を確認する。

- 既存技術で代替できないか。
- VoidおよびSvelteとの互換性があるか。
- Cloudflare Workersで動作するか。
- セキュリティ上の問題がないか。
- 適切なライセンスが付与されているか。
- 継続的なメンテナンスが行われているか。
- バンドルサイズや運用コストへの影響が許容範囲か。
- 学習および保守の負担に見合う価値があるか。

---

## 4. 現在の実装状況（Current Implementation）

### 4.1. Void設定

現在の `void.config.ts` では、以下の設定が確認されている。

```typescript
import { defineConfig } from 'void/config';

export default defineConfig({
  "routing": {
    "typedRoutes": true
  },
  "worker": {
    "compatibility_date": "2026-03-24"
  }
});
```

Typed Routingが有効化されている。

Cloudflare Workersの互換性日付については、既存設定を尊重する。

互換性日付や互換性フラグを変更する場合は、その必要性と影響を確認する。

### 4.2. Server Loader

現在のスターターでは、Voidの `defineHandler` を利用したServer Loaderが実装されている。

```typescript
import { defineHandler } from "void";
import { db, desc } from "void/db";
import { messages } from "@schema";

export const loader = defineHandler(async () => {
  const rows = await db
    .select()
    .from(messages)
    .orderBy(desc(messages.id));

  return { messages: rows };
});
```

今後の公開投稿やプロフィールの取得についても、VoidのServer Loaderを優先的に利用する。

### 4.3. Server Action

現在のスターターでは、`defineHandler.withValidator` による入力検証付きServer Actionが実装されている。

```typescript
export const action = defineHandler.withValidator({
  body: createInsertSchema(messages, {
    text: schema => schema.trim().min(1).max(1000)
  }).pick({ text: true }),
})(async (_c, { body }) => {
  await db.insert(messages).values(body);
});
```

この実装パターンを参考に、投稿作成、プロフィール編集などの機能を設計する。

なお、スターターにおける1000文字の入力制限は、本アプリケーションの投稿文字数制限を確定するものではない。

### 4.4. 型推論

現在のスターターでは、以下の型推論が利用されている。

```typescript
export type Props = InferProps<typeof loader>;
```

Server Loaderの返却値とSvelteコンポーネント間の型整合性を確保するため、Voidの型推論機能を優先する。

### 4.5. データベースアクセス

現在のスターターでは、以下のVoid提供モジュールが使用されている。

- `void/db`
- `void/schema-d1`
- `void/drizzle-zod`
- `@schema`

新規実装時にも、Voidが提供するデータベース統合機能を優先的に利用する。

独自のデータベース接続処理やDrizzle初期化処理を不必要に追加しない。

### 4.6. スターターコードの取り扱い

現在の `messages` テーブルは、環境構築および技術確認用のサンプルである。

本番用の投稿テーブルとして、そのまま採用することを前提としない。

本格的なデータベース設計を行った後、必要に応じてスターターコードを段階的に置き換える。

### 4.7. 残存する環境上の課題

以下の事項については、必要に応じて追加確認を行う。

- Cloudflare認証および本番接続設定
- Windows環境でのbetter-sqlite3のビルド
- pnpm設定に関する非推奨警告
- 開発サーバーにおけるイベントリスナー数の警告
- 依存ライブラリのソースマップに関する警告

現在のローカル開発環境が動作していることと、新規環境で完全に再現可能であることは区別する。

---

## 5. システム全体構成（System Context）

### 5.1. システム構成図

```mermaid
flowchart TD
    Publisher["発信者"]
    Reader["読者"]
    Admin["サービス管理者"]

    Browser["Web Browser / PWA"]
    Edge["Cloudflare Network"]
    App["Cloudflare Workers / Void"]

    Publisher --> Browser
    Reader --> Browser
    Admin --> Browser

    Browser --> Edge
    Edge --> App

    App --> D1["Cloudflare D1"]
    App -.採用候補.-> R2["Cloudflare R2"]
    App -.採用候補.-> DO["Durable Objects"]
    App -.採用候補.-> Queues["Cloudflare Queues"]

    App --> Push["Browser Push Service"]
    Queues -.非同期配信候補.-> Push
    Push --> SW["Browser Service Worker"]
    SW --> Notification["OS Notification"]

    DO -.リアルタイム更新候補.-> Browser
```

本構成図は目標アーキテクチャの概念図である。

すべてのCloudflareサービスが現時点で導入済みであることを示すものではない。

### 5.2. 外部システム

| システム | 用途 |
|---|---|
| GitHub | ソースコード管理 |
| Cloudflare | アプリケーション実行基盤 |
| Browser Push Service | Web Push配送 |
| 認証プロバイダー | 認証方式に応じて利用 |
| メール配信サービス | 必要に応じて検討 |

外部サービスへの依存は、必要最小限とする。

### 5.3. アプリケーションの提供形態

発信者ごとに独立したPWAを提供するが、サーバー側のアプリケーションコードおよびインフラストラクチャは原則として共有する。

発信者が新規登録するたびに、新しいCloudflare WorkerやD1データベースを作成する構成は初期設計では採用しない。

---

## 6. アプリケーションアーキテクチャ（Application Architecture）

### 6.1. 論理レイヤー

```mermaid
flowchart TD
    Client["Presentation Layer<br/>Svelte 5 / Browser APIs"]

    Entry["Application Entry Points<br/>Void Pages / Server Actions / API Routes"]

    Features["Application Modules<br/>Publisher / Posts / Auth / PWA / Notifications"]

    Access["Data Access & Infrastructure Integration<br/>Void DB / Drizzle ORM / Cloudflare Bindings"]

    Storage["Infrastructure<br/>D1 / External Services"]

    Client --> Entry
    Entry --> Features
    Features --> Access
    Access --> Storage
```

### 6.2. Presentation Layer

主な責務：

- ページ表示
- コンポーネント描画
- フォーム操作
- UI状態管理
- エラー表示
- ローディング状態表示
- アクセシビリティ
- ブラウザAPIとの連携
- PWAインストール支援
- リアルタイム更新の表示

SvelteコンポーネントからD1へ直接アクセスしてはならない。

### 6.3. Application Entry Points

VoidのPages、Server Loaders、Server ActionsおよびAPI Routesをアプリケーションの入口として利用する。

主な責務：

- リクエストの受信
- 認証状態の確認
- 認可処理
- 入力検証
- 必要なアプリケーション処理の呼び出し
- レスポンス生成
- エラーハンドリング

複数の入口で共通するビジネスロジックについては、必要に応じてモジュールへ分離する。

### 6.4. Application Modules

機能単位でアプリケーションロジックを管理する。

想定するモジュール：

| モジュール | 責務 |
|---|---|
| Auth | 認証・セッション |
| Publishers | 発信者管理 |
| Profiles | 公開プロフィール管理 |
| Posts | 投稿管理 |
| PWA | Manifest・アイコン・関連設定 |
| Subscriptions | 通知購読 |
| Notifications | 通知配信 |
| Realtime | リアルタイム更新 |
| Media | 画像・メディア管理 |
| Administration | サービス運用 |

初期段階では必要な機能のみを作成する。

将来的に利用する可能性があるという理由だけで、空のモジュールを大量に作成しない。

### 6.5. Data Access Layer

VoidおよびDrizzle ORMを利用したデータアクセスを行う。

主な責務：

- データ取得
- データ登録
- データ更新
- データ削除
- クエリの共通化
- 発信者IDによるデータ分離
- データ整合性の確保

単純なクエリについては、Server LoaderやServer ActionからVoidのデータベースAPIを直接使用することを許容する。

複雑なクエリや複数箇所で利用される処理については、必要性に応じて分離する。

汎用Repositoryクラスなどの過剰な抽象化は初期段階では導入しない。

### 6.6. Infrastructure Integration

以下の外部リソースとの接続を担当する。

- Cloudflare D1
- Cloudflare R2
- Cloudflare Durable Objects
- Cloudflare Queues
- Web Push Service
- その他の承認済み外部サービス

Cloudflare固有の処理を複数のUIコンポーネントやルートへ無秩序に分散させない。

---

## 7. Cloudflareインフラストラクチャ（Cloudflare Infrastructure）

### 7.1. Cloudflare Workers

状態：DECIDED

アプリケーションのサーバー側実行環境として利用する。

主な用途：

- Voidアプリケーションの実行
- SSR
- API処理
- 認証・認可
- 入力検証
- Dynamic Manifest生成
- Service Workerスクリプトの提供
- データベースアクセス
- 通知関連処理

Node.js環境で動作するライブラリが、Cloudflare Workersでもそのまま動作するとは仮定しない。

### 7.2. Cloudflare D1

状態：DECIDED

アプリケーションの主要な永続データストアとして利用する。

主な保存対象：

- 発信者
- 認証関連情報
- プロフィール
- 投稿
- PWA設定
- 通知購読情報
- 必要な運用データ

具体的なテーブル定義はDATABASE.mdにて管理する。

### 7.3. Cloudflare R2

状態：PROPOSED

以下のデータの保存先として検討する。

- プロフィール画像
- PWAアイコン
- 投稿画像
- 音声ファイル
- その他のメディア

画像投稿やメディア対応の要件が確定した段階で、正式採用を判断する。

### 7.4. Cloudflare Durable Objects

状態：PROPOSED

以下の用途を検討する。

- WebSocket接続管理
- 発信者単位のリアルタイム通信
- リアルタイムイベントの配信
- 接続状態の管理

発信者IDを基準にDurable Objectを割り当てる方式を候補とする。

ただし、利用者規模、通信頻度、実装コスト、運用コストを確認したうえで正式採用を判断する。

### 7.5. Cloudflare Queues

状態：PROPOSED

通知配信など、HTTPリクエストの処理と分離すべき非同期タスクへの利用を検討する。

想定する用途：

- 新規投稿通知
- 配信失敗時の再試行
- 通知購読情報のクリーンアップ
- メディア関連の非同期処理

初期段階では、必要性が確認されるまで導入しない。

### 7.6. Cloudflare KV

状態：TBD

以下の用途を候補とする。

- 読み取り頻度の高い設定
- 補助的なキャッシュ
- 変更頻度の低い公開データ

強い整合性が必要なデータの主要ストレージとして利用することは前提としない。

### 7.7. Cloudflare Images

状態：PROPOSED

画像のリサイズ、最適化、PWAアイコン生成などへの利用を検討する。

料金体系および実際の必要性を確認してから採用する。

### 7.8. Cloudflareリソースの導入原則

必要性が明確になったリソースから段階的に導入する。

本番リソースの作成、課金設定の変更、独自ドメインの設定などは開発者の承認を必要とする。

---

## 8. ディレクトリ構成（Directory Structure）

### 8.1. 基本方針

Voidが提供するファイルベースルーティングおよびプロジェクト構成を尊重する。

Next.jsやSvelteKitのディレクトリ構成を、そのまま持ち込まない。

以下のディレクトリ構成は目標構成案であり、実際のVoidの仕様に従って調整する。

### 8.2. 目標ディレクトリ構成案

```text
self-sns-app/
├── .agents/
├── .cursor/
├── .github/
│   └── workflows/
│
├── db/
│   ├── migrations/
│   ├── schema.ts
│   └── seed.ts
│
├── docs/
│   ├── REQUIREMENTS.md
│   ├── ARCHITECTURE.md
│   ├── DATABASE.md
│   ├── UI_UX.md
│   ├── PWA.md
│   └── ROADMAP.md
│
├── pages/
│   ├── index.svelte
│   ├── index.server.ts
│   ├── login/
│   ├── register/
│   ├── dashboard/
│   └── u/
│
├── routes/
│   └── api/
│
├── src/
│   ├── components/
│   │   ├── ui/
│   │   ├── layout/
│   │   ├── posts/
│   │   ├── profiles/
│   │   └── pwa/
│   │
│   ├── features/
│   │   ├── auth/
│   │   ├── publishers/
│   │   ├── profiles/
│   │   ├── posts/
│   │   ├── subscriptions/
│   │   └── notifications/
│   │
│   ├── lib/
│   │   ├── pwa/
│   │   ├── validation/
│   │   └── utils/
│   │
│   ├── server/
│   │   ├── services/
│   │   └── infrastructure/
│   │
│   └── types/
│
├── public/
│
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
│
├── AGENTS.md
├── README.md
├── package.json
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
├── tsconfig.json
├── vite.config.ts
└── void.config.ts
```

### 8.3. 各ディレクトリの責務

| ディレクトリ | 責務 |
|---|---|
| `pages/` | ページ、Server Loaders、Server Actions |
| `routes/` | APIおよびHTTPエンドポイント |
| `db/` | スキーマ、マイグレーション、シード |
| `docs/` | プロジェクトドキュメント |
| `src/components/` | 再利用可能なUIコンポーネント |
| `src/features/` | 機能単位のアプリケーションロジック |
| `src/lib/` | 共通処理、ブラウザ関連ユーティリティ |
| `src/server/` | サーバー専用処理 |
| `src/types/` | 共通型定義 |
| `public/` | 公開静的リソース候補 |
| `tests/` | テストコード |

Voidの実際の静的アセット配信規則、サーバー専用モジュールの管理方法、パスエイリアスなどを確認してから正式な配置を決定する。

### 8.4. サーバー専用モジュール

認証情報、秘密情報、データベースアクセスなどを扱うモジュールが、クライアントバンドルに含まれないようにする。

ディレクトリ名だけでサーバー専用であることが保証されるとは仮定しない。

VoidおよびVite+が提供するサーバー・クライアント境界の仕様を確認する。

### 8.5. 機能単位の整理

機能の実装量が増加した場合は、必要に応じて関連する以下のファイルを近接して管理する。

- 型定義
- バリデーション
- ビジネスロジック
- UIコンポーネント
- テスト

機能単位の構造と共通レイヤーの構造を適切に組み合わせる。

---

## 9. ルーティング設計（Routing Architecture）

### 9.1. 基本方針

Voidのファイルベースルーティングを利用する。

Typed Routingを維持し、利用可能な型安全機能を優先する。

動的ルートの具体的なファイル命名規則は、インストール済みVoidの公式ドキュメントに従う。

### 9.2. 公開ルート

| HTTP Method | URL案 | 用途 |
|---|---|---|
| GET | `/` | サービストップ |
| GET | `/u/{publisherId}/` | 発信者の公開ページ |
| GET | `/u/{publisherId}/posts/{postId}` | 投稿詳細ページ |
| GET | `/login` | ログイン |
| GET | `/register` | ユーザー登録 |
| GET | `/terms` | 利用規約 |
| GET | `/privacy` | プライバシーポリシー |

公開ページは、原則として読者のログインを要求しない。

### 9.3. 発信者向け管理ルート

| URL案 | 用途 |
|---|---|
| `/dashboard/` | ダッシュボード |
| `/dashboard/posts/` | 投稿管理 |
| `/dashboard/posts/new` | 投稿作成 |
| `/dashboard/posts/{postId}/edit` | 投稿編集 |
| `/dashboard/settings/profile` | プロフィール設定 |
| `/dashboard/settings/pwa` | PWA設定 |
| `/dashboard/settings/account` | アカウント設定 |

管理ルートは認証済みの発信者のみ利用できる。

### 9.4. PWA関連ルート

PWA関連ルートはPWA.md第6章との整合性を維持する。

| URL案 | 用途 |
|---|---|
| `/u/{publisherId}/manifest.webmanifest` | Dynamic Manifest |
| `/u/{publisherId}/sw.js` | Service Worker |
| `/u/{publisherId}/icons/192.png` | PWAアイコン |
| `/u/{publisherId}/icons/512.png` | PWAアイコン |

### 9.5. APIルート案

| HTTP Method | URL案 | 用途 |
|---|---|---|
| GET | `/api/publishers/{publisherId}/posts` | 投稿取得 |
| POST | `/api/publishers/{publisherId}/subscriptions` | 通知購読登録 |
| DELETE | `/api/publishers/{publisherId}/subscriptions/{subscriptionId}` | 通知購読解除 |
| GET | `/api/publishers/{publisherId}/events` | リアルタイム通信候補 |

上記は論理的なAPI設計案である。

すべてのルートを実装することを要求するものではない。

### 9.6. Publisher IDとUsername

発信者の内部識別子と公開用ユーザー名を区別する。

| 識別子 | 役割 |
|---|---|
| Publisher ID | 変更されない内部識別子 |
| Username | 人間が理解しやすい公開用名称 |
| Display Name | UI上に表示する名称 |

PWAの起動URLおよびManifest IDには、永続的なPublisher IDを利用する方式を第一候補とする。

公開用Username URLを別途提供する方式については、PWAのスコープおよびSEOとの整合性を考慮する。

### 9.7. ルーティングの決定状態

URL構造はPROPOSEDとする。

OQ-004およびPWA-OQ-001は未解決であり、ユーザー別PWAのPoC結果に基づいて正式決定する。

---

## 10. Server-side Rendering（SSR）

### 10.1. 基本方針

公開ページの初期表示には、Voidのサーバーレンダリング機能を優先的に利用する。

以下の情報を可能な限り初期HTMLに含める。

- 発信者の公開プロフィール
- 最新の公開投稿
- ページタイトル
- ページ説明
- Manifestへの参照
- Theme Color
- アイコンへの参照
- 必要に応じたOGP

### 10.2. 初期表示のデータフロー

```mermaid
sequenceDiagram
    participant Browser
    participant Void as Void Pages
    participant Loader as Server Loader
    participant D1 as Cloudflare D1
    participant Svelte as Svelte Renderer

    Browser->>Void: GET publisher page
    Void->>Loader: Execute loader
    Loader->>D1: Fetch profile and posts
    D1-->>Loader: Public data
    Loader-->>Void: Typed loader result
    Void->>Svelte: Render page
    Svelte-->>Browser: Initial HTML
    Browser->>Browser: Initialize client-side behavior
```

### 10.3. Server Loaderの責務

Server Loaderは以下を担当する。

- ページ表示に必要なデータの取得
- 必要な認証・認可
- URLパラメーターの検証
- 公開状態の確認
- Svelteコンポーネントへ渡すデータの構築

秘密情報や非公開データを、クライアントへ渡すPropsに含めない。

### 10.4. Hydration

クライアント側で必要なインタラクションを有効化するため、VoidおよびSvelteが提供するHydration機構を利用する。

SSR時とクライアント側で初期表示の不整合が発生しないようにする。

### 10.5. ブラウザ専用API

以下のAPIはブラウザ環境でのみ利用する。

- `window`
- `document`
- `navigator`
- `localStorage`
- `sessionStorage`
- Service Worker API
- Push API
- Notifications API
- `matchMedia`

SSR中にこれらのAPIへ無条件にアクセスしない。

### 10.6. クライアント側での再取得

初期表示済みのデータについて、不必要な重複リクエストを発生させない。

リアルタイム更新、再接続、ユーザー操作などによって追加取得が必要になった場合に、クライアント側通信を利用する。

---

## 11. Server ActionsとAPI設計（Server Actions and API Design）

### 11.1. Server Actionsを優先する処理

以下のようなページ固有のフォーム処理については、VoidのServer Actionsを第一候補とする。

- 投稿作成
- 投稿編集
- 投稿削除
- プロフィール編集
- PWA設定変更
- アカウント設定変更

既存スターターにおける `defineHandler.withValidator` の実装を参考にする。

### 11.2. API Routesを利用する処理

以下のような独立したHTTPエンドポイントが必要な処理では、API Routesを利用する。

- 通知購読の登録・解除
- リアルタイム通信
- Service Workerからの通信
- Dynamic Manifestの提供
- PWA関連リソースの配信
- ページ外からも利用されるデータ取得

Dynamic ManifestおよびService Workerの具体的なルーティング実装はVoidとの互換性を検証する。

### 11.3. Server ActionsとAPIの使い分け

| 処理 | 第一候補 |
|---|---|
| ページ初期表示 | Server Loader |
| ページ固有のフォーム送信 | Server Action |
| 独立したHTTPリソース | API Route |
| Service Workerとの通信 | API Route |
| 外部クライアントとの通信 | API Route |
| 共通ビジネスロジック | Application Module |

同じ処理をServer ActionとAPI Routeへ個別に重複実装しない。

必要に応じて共通のアプリケーションロジックを利用する。

### 11.4. 入力検証

ZodおよびVoidのバリデーション機能を優先する。

データベーススキーマと入力スキーマの共有が適切な場合は、`void/drizzle-zod` の利用を検討する。

ただし、データベースの全カラムをそのままユーザー入力として受け入れない。

作成日時、所有者ID、権限などのサーバー側で決定すべき情報を、クライアントから任意に変更できないようにする。

### 11.5. APIレスポンス

JSON APIについては、一貫性のあるレスポンス形式を採用する。

成功レスポンスの例：

```json
{
  "data": {
    "id": "post-example-001",
    "content": "Hello, self-sns-app."
  }
}
```

エラーレスポンスの例：

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "入力内容を確認してください。"
  }
}
```

Voidが提供する標準レスポンス形式との互換性を確認したうえで正式決定する。

### 11.6. HTTPステータス

| Status | 用途 |
|---|---|
| 200 | 正常な取得・更新 |
| 201 | リソース作成 |
| 204 | レスポンス本文を必要としない成功 |
| 400 | 不正なリクエスト |
| 401 | 認証が必要 |
| 403 | 権限不足 |
| 404 | リソースが存在しない |
| 409 | データの競合 |
| 422 | 入力検証エラーの候補 |
| 429 | レート制限 |
| 500 | サーバー内部エラー |
| 503 | 一時的なサービス利用不可 |

入力検証エラーなどの具体的なステータスについては、Voidの標準仕様との整合性を維持する。

### 11.7. APIバージョニング

初期段階では公開開発者向けAPIを提供することを前提としない。

外部APIのバージョニングは、必要性が確認された段階で検討する。

ただし、PWAのService Workerが古い状態で残る可能性があるため、ブラウザとの通信仕様の後方互換性には注意する。

---

## 12. 認証と認可（Authentication and Authorization）

### 12.1. 基本方針

認証と認可を区別する。

| 概念 | 役割 |
|---|---|
| Authentication | 利用者が誰であるかを確認する |
| Authorization | 利用者が何を実行できるかを確認する |

認証済みであることだけを理由に、すべてのリソースへのアクセスを許可しない。

### 12.2. 認証ライブラリ

Better Authを採用候補とする。

正式採用前に以下を確認する。

- Voidとの統合方法
- Cloudflare Workersとの互換性
- D1およびDrizzle ORMとの互換性
- セッション管理
- Cookie設定
- 認証方式
- アカウント削除
- セキュリティ
- 必要なデータベーススキーマ

OQ-001およびOQ-002は未解決とする。

### 12.3. 認証方式候補

| 方式 | 状態 |
|---|---|
| メールアドレス・パスワード | PROPOSED |
| Google OAuth | PROPOSED |
| GitHub OAuth | PROPOSED |
| Magic Link | TBD |
| Passkey | TBD |

初期開発で複数の認証方式を同時に実装することは前提としない。

### 12.4. セッション管理

以下の項目を考慮する。

- セッションIDの安全な生成
- セッションの有効期限
- セッションの無効化
- ログアウト
- Cookie属性
- CSRF対策
- セッション固定攻撃対策

Cookieを使用する場合は、認証フローとの互換性を確認したうえで、`HttpOnly`、`Secure`、`SameSite` などを適切に設定する。

### 12.5. 権限マトリクス

| 操作 | Guest | Subscriber | Publisher | Administrator |
|---|:---:|:---:|:---:|:---:|
| 公開投稿の閲覧 | ○ | ○ | ○ | ○ |
| PWAインストール | ○ | ○ | ○ | ○ |
| 通知購読開始 | ○ | ○ | ○ | ○ |
| 自身の通知購読解除 | — | ○ | ○ | ○ |
| 投稿作成 | — | — | ○ | 権限次第 |
| 自身の投稿編集 | — | — | ○ | 権限次第 |
| 自身の投稿削除 | — | — | ○ | 権限次第 |
| 自身のプロフィール編集 | — | — | ○ | 権限次第 |
| 他者の投稿編集 | — | — | — | 原則不可 |
| 不正投稿への運用対応 | — | — | — | ○ |

Subscriberは必ずしも認証アカウント上のロールではなく、通知購読状態を表す概念である。

管理者権限の具体的な実装範囲は未決定とする。

### 12.6. 所有者の検証

投稿の編集や削除を行う場合は、対象投稿の所有者と認証済みの発信者をサーバー側で照合する。

クライアントから送信されたPublisher IDやUser IDを、所有者の証明として使用しない。

### 12.7. 匿名通知購読の認可

読者アカウントを要求しない通知購読についても、更新・削除時の認可を実施する。

購読管理用のランダムトークンなど、PWA.mdで定義された候補を検討する。

購読IDを知っているだけで購読情報を変更できる構成は採用しない。

---

## 13. データアーキテクチャ（Data Architecture）

### 13.1. 基本方針

Cloudflare D1を主要なデータストアとして利用する。

Drizzle ORMおよびVoidのデータベース統合機能を通じてアクセスする。

### 13.2. データ分類

| 分類 | 内容 |
|---|---|
| Identity Data | ユーザー・認証関連情報 |
| Publisher Data | 発信者情報 |
| Profile Data | 公開プロフィール |
| Content Data | 投稿 |
| Media Data | 画像・メディア情報 |
| PWA Data | PWA設定 |
| Subscription Data | 通知購読情報 |
| Operational Data | 運用・配信管理情報 |

具体的なテーブル構造はDATABASE.mdで定義する。

### 13.3. マルチテナント構造

self-sns-appは、単一のアプリケーション基盤に複数の発信者が存在するマルチテナント型の構造とする。

初期案では、共通のD1データベース内でPublisher IDを利用して論理的にデータを分離する。

```mermaid
flowchart TD
    App["Shared Application"]
    DB["Shared Cloudflare D1"]

    App --> DB

    DB --> A["Publisher A Data"]
    DB --> B["Publisher B Data"]
    DB --> C["Publisher C Data"]
```

発信者ごとにD1データベースを作成する構成は、初期段階では採用しない。

### 13.4. 発信者間のデータ分離

発信者に関連するクエリでは、必要に応じてPublisher IDまたは所有者IDによる条件を明示する。

投稿IDなどが推測・取得された場合でも、他の発信者の非公開データや管理機能へ不正にアクセスできないことを保証する。

### 13.5. データの公開範囲

公開ページへ返却するデータと、内部処理で利用するデータを区別する。

公開データには以下を含めない。

- 認証情報
- セッション情報
- 非公開メールアドレス
- Web Pushの購読情報
- 管理者向け内部情報
- 必要のない内部識別情報

### 13.6. 識別子の設計

変更されない識別子を、投稿や発信者の関連付けに利用する。

以下を候補とする。

- UUID
- ULID
- その他の衝突耐性を持つ識別子

正式なID生成方式はDATABASE.mdで検討する。

### 13.7. データの永続性

投稿やプロフィールなどの主要データの正本はD1で管理する。

ブラウザキャッシュ、リアルタイム通信イベント、通知メッセージをデータの正本として扱わない。

### 13.8. マイグレーション

スキーマ変更は、マイグレーションファイルによって管理する。

Voidの公式CLIを利用し、変更履歴をGitで管理する。

本番データベースへ破壊的なマイグレーションを無断で適用してはならない。

---

## 14. 投稿処理アーキテクチャ（Publishing Architecture）

### 14.1. 投稿作成フロー

```mermaid
sequenceDiagram
    actor Publisher
    participant UI as Svelte Form
    participant Action as Void Server Action
    participant Auth as Authorization
    participant DB as Cloudflare D1
    participant Events as Publication Processing

    Publisher->>UI: 投稿内容を入力
    UI->>Action: 投稿作成
    Action->>Auth: 認証・認可
    Auth-->>Action: 権限確認
    Action->>Action: 入力検証
    Action->>DB: 投稿を保存
    DB-->>Action: 保存結果
    Action->>Events: 公開イベントの処理
    Action-->>UI: 投稿結果
    UI-->>Publisher: 投稿成功を表示
```

### 14.2. 投稿の所有者

投稿の所有者は、認証済みセッションからサーバー側で決定する。

クライアントから任意の所有者IDを指定できる構成にしない。

### 14.3. 投稿公開イベント

新規投稿が正常に保存された後、必要に応じて公開イベントを処理する。

イベントの用途：

- リアルタイム更新
- プッシュ通知
- 必要なキャッシュ無効化
- 運用ログ

### 14.4. イベント構造案

```typescript
type PostPublishedEvent = {
  version: 1;
  eventId: string;
  type: "post.published";
  publisherId: string;
  postId: string;
  occurredAt: string;
};
```

上記は概念的な型定義であり、イベント基盤の正式な採用を意味しない。

### 14.5. 投稿編集・削除

投稿編集・削除時には以下を考慮する。

- 所有者の検証
- 対象投稿の存在確認
- データ整合性
- リアルタイム表示への反映
- キャッシュの無効化
- メディア情報の取り扱い

投稿編集時にプッシュ通知を配信するかどうかは未決定とする。

### 14.6. 投稿と通知の整合性

通知配信が失敗した場合でも、正常に保存された投稿を削除しない。

投稿保存に失敗した場合は、公開通知を送信しない。

投稿の保存結果と通知処理の結果を区別して管理する。

---

## 15. PWA統合アーキテクチャ（PWA Integration）

### 15.1. 基本方針

PWAの詳細な技術仕様はPWA.mdを参照する。

本ドキュメントでは、アプリケーション全体との統合に必要な責務を定義する。

### 15.2. PWAの構成

```mermaid
flowchart TD
    Page["Publisher Page"]
    Profile["Public Profile Data"]
    Manifest["Dynamic Manifest"]
    Icons["Publisher Icons"]
    SW["Service Worker"]
    Install["Installation Module"]
    Subscription["Push Subscription Module"]

    Profile --> Page
    Profile --> Manifest
    Profile --> Icons

    Page --> Manifest
    Page --> Install
    Page --> SW
    SW --> Subscription

    Install --> Browser["Browser Installation APIs"]
    Subscription --> API["Subscription API"]
```

### 15.3. 発信者別PWA

発信者ごとに以下のリソースを提供する。

- 公開ページ
- Dynamic Manifest
- Manifest ID
- アプリケーション名称
- アプリケーションアイコン
- 起動URL
- ナビゲーションスコープ

Service Workerの登録方式については、発信者別登録を優先候補として検証する。

### 15.4. インストール支援モジュール

PWA.mdで定義した以下のレイヤー構造を尊重する。

- TypeScript Core Layer
- Svelte Adapter Layer
- UI Layer

インストール支援処理は、投稿や認証などのビジネスロジックから可能な限り分離する。

将来的なOSS化を考慮するが、初期段階から独立したパッケージやモノレポを構築することは必須としない。

### 15.5. ManifestとSSR

Dynamic Manifestへの参照は、可能な限り初期HTMLに含める。

クライアント側でのみManifestを差し替える構成に依存しない。

### 15.6. 技術検証

以下は本格的なアプリケーション実装前に検証する。

- 同一オリジン上の複数PWA
- Manifest IDによる識別
- 発信者別Service Worker登録
- 発信者別通知購読
- iOSおよびAndroidのインストール
- 通知クリック時の遷移
- VoidのSSRとの統合

詳細なPoC計画およびテスト項目はPWA.mdにて管理する。

---

## 16. リアルタイム通信アーキテクチャ（Real-time Architecture）

### 16.1. 基本方針

閲覧中の読者に対し、新規投稿をページの手動更新なしで反映する。

リアルタイム通信はプッシュ通知とは別の責務として設計する。

### 16.2. 通信方式の比較

| 方式 | 特徴 | 状態 |
|---|---|---|
| Polling | 定期的に最新データを取得 | PROPOSED |
| Server-Sent Events | サーバーからクライアントへの継続的なイベント送信 | PROPOSED |
| WebSocket | 双方向の継続的な通信 | PROPOSED |
| WebSocket + Durable Objects | 接続管理およびイベント配信を集約 | PROPOSED |

### 16.3. Polling

一定間隔で発信者の最新投稿を取得する。

メリット：

- 実装が比較的単純
- 特別な接続管理基盤を必要としない
- 再接続処理を簡素化できる

デメリット：

- 更新間隔による遅延
- 更新がない場合でもリクエストが発生する
- 利用者数によってデータベース負荷が増加する

### 16.4. Server-Sent Events

サーバーからクライアントへの一方向通信を利用する。

self-sns-appの読者は投稿を受信することが主な目的であるため、通信方向の観点では適合する可能性がある。

ただし、Cloudflare Workers上で複数の接続へイベントを配信する仕組みや、接続のライフサイクルについて検証が必要である。

### 16.5. WebSocketとDurable Objects

発信者ごとのリアルタイム通信を集約する方式を候補とする。

```mermaid
flowchart TD
    Publisher["Publisher"]
    App["Void Application"]
    DB["Cloudflare D1"]

    Publisher --> App
    App --> DB

    App --> DOA["Publisher A Durable Object"]
    App --> DOB["Publisher B Durable Object"]

    DOA --> RA1["Reader A1"]
    DOA --> RA2["Reader A2"]

    DOB --> RB1["Reader B1"]
    DOB --> RB2["Reader B2"]
```

### 16.6. 初期検証方針

本格的なリアルタイム基盤を導入する前に、以下を確認する。

- 要求される更新遅延
- 同時接続数の想定
- データベース負荷
- Cloudflareの実行環境との互換性
- モバイル端末での通信挙動
- 運用コスト
- 実装と保守の複雑性

簡易的なPollingを検証の起点とする案を推奨する。

ただし、最終的なリアルタイム通信方式をPollingに確定するものではない。

### 16.7. イベント分離

発信者Aの投稿イベントを、発信者Bの購読接続へ誤配信しない。

リアルタイム通信の接続先と対象Publisher IDを明示的に関連付ける。

### 16.8. 接続復旧

通信切断やバックグラウンド移行が発生した場合、必要に応じて再接続または再取得を行う。

受信できなかったイベントについては、D1を正本として最新データを再取得する。

### 16.9. 重複防止

通常のデータ取得とリアルタイムイベント受信によって、同一投稿が複数回表示されないようにする。

投稿IDなどの安定した識別子を利用する。

### 16.10. バックグラウンド通信

PWAのバックグラウンド状態において、WebSocketやSSE接続が常に維持されるとは仮定しない。

バックグラウンドでの通知にはWeb Pushを利用する。

---

## 17. 通知配信アーキテクチャ（Notification Architecture）

### 17.1. 基本方針

Web Pushを利用して、対象発信者の新規投稿を読者へ通知する。

通知購読、Service Worker、VAPID、通知クリック時の動作などの詳細はPWA.mdにて管理する。

### 17.2. 通知配信フロー

```mermaid
flowchart TD
    Post["Post Published"]
    Delivery["Notification Delivery"]
    Lookup["Subscription Lookup"]
    DB["Cloudflare D1"]
    Push["Browser Push Service"]
    SW["Service Worker"]
    Reader["Reader Device"]

    Post --> Delivery
    Delivery --> Lookup
    Lookup --> DB
    DB --> Lookup
    Lookup --> Push
    Push --> SW
    SW --> Reader
```

### 17.3. 同期処理と非同期処理

投稿保存処理は、通知購読者全員への配信完了を待つ構成に依存しない。

通知配信を独立した責務として扱う。

### 17.4. 非同期配信方式

| 方式 | 特徴 | 状態 |
|---|---|---|
| Workersの非同期処理 | 比較的単純なバックグラウンド処理 | PROPOSED |
| Cloudflare Queues | 配信タスクの管理・再試行 | PROPOSED |
| D1 Outbox | 投稿イベントの永続的管理 | PROPOSED |
| Outbox + Queues | 永続イベント管理と非同期処理の組み合わせ | PROPOSED |

具体的な方式は、通知配信規模と配送失敗時の要件を踏まえて決定する。

### 17.5. Transactional Outbox

投稿保存と通知イベント記録の整合性を確保するため、Transactional Outboxパターンを候補とする。

```mermaid
flowchart TD
    Action["Publish Action"]

    Action --> Write["Consistent Database Write"]

    Write --> Posts["Posts Table"]
    Write --> Outbox["Outbox Table"]

    Outbox --> Dispatcher["Event Dispatcher"]
    Dispatcher --> Queue["Queue / Delivery Processor"]
    Queue --> Push["Web Push Delivery"]
```

採用する場合は、D1とVoidの現在の実行環境で利用可能な一貫した書き込み方法を検証する。

一般的なデータベースのトランザクションAPIが、そのまま利用できるとは仮定しない。

### 17.6. Idempotency

非同期イベントの再処理によって、不要な重複通知が発生しないようにする。

以下の情報を候補として利用する。

- Event ID
- Post ID
- Subscription ID
- 配信状態
- 配信試行回数

完全なExactly Once配送は保証しない。

### 17.7. 失敗時の処理

通知配信エラーを以下の種類に分けて扱う。

- 無効な購読
- 一時的なネットワーク障害
- レート制限
- 設定・認証エラー
- 不正な通知データ

無制限の再試行は行わない。

### 17.8. 運用コスト

購読者数が増加すると、投稿ごとの通知配信処理量が増加する。

配信の分割、並行処理数、再試行回数、無効購読の整理などを適切に管理する。

---

## 18. フロントエンドアーキテクチャ（Frontend Architecture）

### 18.1. 基本方針

Svelte 5を利用する。

ReactやNext.js固有の設計パターンを無条件に適用しない。

Svelteの宣言的なテンプレート、リアクティビティおよびコンポーネント設計を尊重する。

### 18.2. Svelte 5 Runes

新規実装では、用途に応じて以下を利用する。

| Runes | 用途 |
|---|---|
| `$state` | リアクティブな状態 |
| `$derived` | 派生状態 |
| `$effect` | 外部システムとの同期など |
| `$props` | コンポーネントProps |
| `$bindable` | 必要な双方向バインディング |

単純な派生値を `$effect` によって同期するのではなく、適切な場合は `$derived` を利用する。

### 18.3. 状態管理

状態は必要な範囲で管理する。

| 状態の種類 | 管理場所 |
|---|---|
| コンポーネント固有のUI状態 | Svelteコンポーネント |
| フォーム入力 | 対象フォーム |
| 派生表示値 | `$derived` |
| ページ取得データ | Void Server Loader |
| ページ間の共有状態 | 必要に応じた共有モジュール |
| 認証状態 | サーバー側セッションを基準とする |
| 永続データ | D1 |
| PWA状態 | PWA専用モジュール |

初期段階では、汎用的なグローバル状態管理ライブラリの追加を必須としない。

### 18.4. コンポーネント分類

| 分類 | 用途 |
|---|---|
| UI Components | Button、Input、Dialogなど |
| Layout Components | Header、Navigation、Layoutなど |
| Feature Components | PostList、PostEditorなど |
| PWA Components | InstallButton、InstallGuideなど |
| Page Components | ページ全体の構成 |

### 18.5. コンポーネントの責務

再利用性を考慮するが、すべてのHTML要素を独立したコンポーネントに分割しない。

機能に固有のビジネスロジックを、汎用UIコンポーネントへ含めない。

### 18.6. Snippets

複数のUI構造を再利用する場合は、SvelteのSnippetsを適切に利用する。

単純な表示構造のために、過剰なコンポーネント分割を行わない。

### 18.7. スタイリング

以下の技術を候補とする。

- Svelte Scoped CSS
- Tailwind CSS
- CSS Custom Properties
- shadcn-svelte

正式な採用技術はUI_UX.mdおよび開発者の承認に基づいて決定する。

### 18.8. アニメーション

以下を候補とする。

- CSS Transitions
- CSS Animations
- Svelte Transitions
- GSAP

アニメーションを追加する場合は、操作性、パフォーマンスおよびアクセシビリティへの影響を確認する。

---

## 19. キャッシュとパフォーマンス（Caching and Performance）

### 19.1. キャッシュの目的

キャッシュを適切に利用し、以下を改善する。

- 初期表示速度
- サーバー負荷
- データベース負荷
- 静的アセットの取得
- PWA起動速度

ただし、投稿内容の最新性やデータ分離を損なわないことを優先する。

### 19.2. キャッシュレイヤー

```mermaid
flowchart TD
    Browser["Browser"]
    SW["Service Worker Cache"]
    Edge["Cloudflare Edge Cache"]
    Worker["Void / Worker"]
    DB["Cloudflare D1"]

    Browser --> SW
    SW --> Edge
    Edge --> Worker
    Worker --> DB
```

すべてのリクエストがすべてのキャッシュレイヤーを経由することを意味するものではない。

### 19.3. キャッシュ方針

| データ | 初期方針 |
|---|---|
| 公開投稿 | 最新性を優先 |
| 公開プロフィール | 再検証を検討 |
| Dynamic Manifest | 再検証を優先 |
| 認証情報 | キャッシュ禁止 |
| 管理画面 | 共有キャッシュ禁止 |
| 通知購読情報 | キャッシュ禁止 |
| バージョン付き静的アセット | 長期キャッシュ候補 |
| PWAアイコン | バージョン管理付きキャッシュ候補 |

詳細なService Workerキャッシュ戦略はPWA.mdを参照する。

### 19.4. 発信者別キャッシュキー

発信者固有のデータをキャッシュする場合は、対象Publisher IDおよび必要な取得条件をキャッシュキーに反映する。

認証状態に依存するレスポンスを、公開レスポンスと同じ共有キャッシュに保存しない。

### 19.5. 投稿一覧

投稿数の増加を考慮し、全件取得を前提としない。

以下を検討する。

- ページネーション
- カーソルベースページネーション
- 適切なデータベースインデックス
- 必要なカラムのみの取得
- 一度に取得する件数の制限

具体的な取得件数はDATABASE.mdおよびUI_UX.mdで検討する。

### 19.6. JavaScriptバンドル

以下を考慮する。

- 不要な依存ライブラリの削減
- サーバー専用処理の除外
- 必要に応じた遅延読み込み
- 大規模なアニメーションライブラリの利用範囲
- 共通コンポーネントの適切な再利用

### 19.7. パフォーマンス評価

以下の指標を評価候補とする。

- Largest Contentful Paint
- Interaction to Next Paint
- Cumulative Layout Shift
- Time to First Byte
- JavaScriptバンドルサイズ
- APIレスポンス時間
- D1クエリの実行状況

具体的な数値目標はOQ-027として管理する。

---

## 20. セキュリティアーキテクチャ（Security Architecture）

### 20.1. 信頼境界

```mermaid
flowchart TD
    subgraph Untrusted["Untrusted Client Environment"]
        Browser["Browser / PWA"]
        Input["User Input"]
    end

    subgraph Server["Application Server Boundary"]
        Entry["Void Entry Point"]
        Validation["Validation"]
        Auth["Authentication / Authorization"]
        Logic["Application Logic"]
    end

    subgraph Protected["Protected Resources"]
        DB["Cloudflare D1"]
        Secrets["Secrets"]
        Storage["Media Storage"]
    end

    Browser --> Entry
    Input --> Entry
    Entry --> Validation
    Validation --> Auth
    Auth --> Logic
    Logic --> DB
    Logic --> Secrets
    Logic --> Storage
```

クライアント環境から送信された情報は、信頼済みとして扱わない。

### 20.2. 入力検証

すべてのユーザー入力について、用途に応じて以下を確認する。

- データ型
- 文字列長
- 必須項目
- URL形式
- 数値範囲
- 識別子の形式
- ファイル形式
- ファイルサイズ

クライアント側の入力検証のみで処理を完結しない。

### 20.3. XSS対策

Svelteの標準エスケープ処理を利用する。

ユーザーが入力したコンテンツを、検証されていないHTMLとして直接描画しない。

`{@html}` を使用する場合は、必要性および適切なサニタイズ処理を確認する。

Markdownやリッチテキストを導入する場合も、HTML生成時のセキュリティを考慮する。

### 20.4. SQLインジェクション対策

Drizzle ORMなどが提供するパラメーター化されたクエリを利用する。

ユーザー入力をSQL文字列へ直接連結しない。

### 20.5. CSRF対策

Cookieを利用する認証方式を採用する場合は、状態変更リクエストについて適切なCSRF対策を行う。

Voidおよび認証ライブラリが提供する標準機能を確認する。

### 20.6. IDOR対策

URLやリクエスト本文に含まれるリソースIDのみを根拠として、編集・削除権限を付与しない。

対象リソースの所有者または管理権限をサーバー側で検証する。

### 20.7. SSRF対策

以下のような外部通信を行う機能について、SSRF対策を実施する。

- Web Pushのendpointへの通信
- 外部画像の取得
- 外部URLを利用したメディア処理

HTTPSの使用だけで安全性が保証されるとは仮定しない。

許可対象、リダイレクト、内部ネットワークへの通信などを考慮する。

### 20.8. セキュリティヘッダー

以下のヘッダーの採用を検討する。

- Content-Security-Policy
- Strict-Transport-Security
- X-Content-Type-Options
- Referrer-Policy
- Permissions-Policy

CSPについては、VoidのSSRおよびHydration、Service Worker、必要な外部リソースとの互換性を検証する。

### 20.9. レートリミット

以下の機能を優先的に検討する。

- ログイン
- ユーザー登録
- 投稿作成
- 通知購読
- メディアアップロード
- 高負荷な公開API

匿名利用者へのレートリミットによって、一般的な閲覧を過度に制限しないようにする。

### 20.10. 秘密情報の管理

以下の情報を公開リポジトリやクライアントコードへ含めない。

- Cloudflare API Token
- 認証用秘密鍵
- OAuth Client Secret
- VAPID秘密鍵
- セッション署名用秘密情報
- 外部サービスのAPIキー

秘密情報はCloudflare WorkersのSecretsなど、適切な実行環境の設定として管理する。

### 20.11. ログとプライバシー

以下の情報を不必要にログへ出力しない。

- パスワード
- セッションID
- 認証トークン
- Push Endpoint
- 通知購読の暗号化情報
- 非公開メールアドレス
- 秘密鍵

---

## 21. エラーハンドリング（Error Handling）

### 21.1. 基本方針

ユーザーに表示するエラー情報と、開発者が調査する内部エラー情報を区別する。

本番環境でスタックトレースや内部実装情報をそのまま表示しない。

### 21.2. エラー分類

| 分類 | 内容 |
|---|---|
| Validation Error | 入力内容の不備 |
| Authentication Error | 未認証・セッション無効 |
| Authorization Error | 権限不足 |
| Not Found Error | 対象リソースが存在しない |
| Conflict Error | データ競合 |
| Network Error | 通信障害 |
| Database Error | データベース処理失敗 |
| External Service Error | 外部サービス障害 |
| Internal Error | 想定外の内部エラー |

### 21.3. フロントエンドの状態管理

以下の状態を適切に区別する。

- Loading
- Success
- Empty
- Error
- Offline
- Unauthorized
- Unavailable

データ取得に失敗した状態を、データが存在しない状態として表示しない。

### 21.4. 再試行

一時的な通信障害については、必要に応じて再試行を行う。

再試行によって投稿の重複作成や通知の重複配信が発生しないようにする。

### 21.5. 部分的な障害

通知配信やリアルタイム通信が利用できない場合でも、基本的な投稿作成・閲覧機能を可能な限り維持する。

### 21.6. エラー追跡

必要に応じて、エラーとリクエストを関連付ける識別子を導入する。

利用者が個人情報や秘密情報を提供することなく、問題の調査に必要な情報を共有できるようにする。

---

## 22. 可観測性（Observability）

### 22.1. 基本方針

システムの正常性および障害発生状況を把握できるようにする。

利用者の行動を過剰に追跡することを目的としない。

### 22.2. ログ対象

必要に応じて以下を記録する。

- アプリケーションエラー
- 認証関連エラー
- データベースエラー
- 通知配信失敗
- リアルタイム通信エラー
- 不正アクセスの兆候
- マイグレーション結果
- デプロイ結果

### 22.3. Cloudflare Observability

Cloudflareが提供するログ、メトリクス、トレースなどの機能を優先的に検討する。

利用可能な機能および料金体系を確認してから有効化する。

### 22.4. 内部統計

システム運用に必要な以下の統計を検討する。

- リクエスト数
- エラー率
- レスポンス時間
- データベース使用量
- 通知配信成功率
- 無効な購読数
- リアルタイム接続数

これらの情報を、発信者間の人気ランキングや競争を促す機能へ転用しない。

---

## 23. 開発環境と環境分離（Environment Management）

### 23.1. 環境構成

| 環境 | 用途 |
|---|---|
| Local | 日常的な開発・学習 |
| Test | 自動テスト |
| Preview | 機能確認・PoC・実機検証 |
| Production | 一般公開環境 |

すべての環境を初期段階から構築することは必須としない。

### 23.2. Local Environment

以下を基本とする。

- Node.js
- pnpm
- Vite+
- Void
- ローカルCloudflare D1
- Cursor
- Git

主な開発コマンド：

```bash
pnpm install
pnpm dev
```

アプリケーションのビルド：

```bash
pnpm build
```

プレビュー：

```bash
pnpm preview
```

実際のスクリプト名はpackage.jsonを基準とする。

### 23.3. Void CLI

Void CLIのコマンドは、インストール済みバージョンの公式ドキュメントおよびCLIヘルプに従う。

Vite+が管理する実行環境との互換性が必要な場合は、適切なVite+経由の実行方法を使用する。

過去のバージョン向けのコマンドを無条件に使用しない。

### 23.4. Preview Environment

以下の検証に利用する。

- HTTPS環境でのPWA動作
- iOS・Android実機テスト
- Web Push
- Cloudflare Workers固有の挙動
- 本番に近いデプロイ確認

本番の認証情報や実ユーザーデータを、Preview環境へ無条件にコピーしない。

### 23.5. Production Environment

一般公開用の環境とする。

以下を満たしたうえで構築する。

- Cloudflare認証
- 必要なリソース設定
- 秘密情報管理
- セキュリティ確認
- データベースマイグレーション
- バックアップ・復旧方針
- 利用規約・プライバシーポリシー
- 開発者による公開承認

### 23.6. 環境別リソース

Local、Preview、Productionで利用するデータベース、通知購読、認証設定などを適切に分離する。

テスト通知が本番の読者へ配信されないようにする。

### 23.7. GitブランチとローカルDB

Gitブランチを切り替えたことだけで、ローカルデータベースが自動的に分離されるとは仮定しない。

スキーマ変更を伴う学習・実験では、必要に応じて独立したデータベース環境を利用する。

---

## 24. デプロイアーキテクチャ（Deployment Architecture）

### 24.1. 基本構成

```mermaid
flowchart LR
    Developer["Developer / Cursor"]
    Git["Git Repository"]
    GitHub["GitHub"]
    CI["GitHub Actions"]
    Cloudflare["Cloudflare Workers"]

    Developer --> Git
    Git --> GitHub
    GitHub --> CI
    CI --> Cloudflare
```

### 24.2. デプロイ先

Cloudflare Workersを利用する。

VoidのCloudflare向け公式デプロイ方法を優先する。

Voidの設定やCloudflareの構成を無視した独自デプロイ方式は、不必要に導入しない。

### 24.3. GitHub Actions

既存のVoidスターターで生成されたGitHub Actionsの構成を確認し、必要に応じて整備する。

自動化する処理の候補：

- 依存関係のインストール
- 型チェック
- Lint
- ユニットテスト
- ビルド
- 必要なマイグレーションの確認
- デプロイ

### 24.4. ブランチとデプロイ

アプリケーション本体のブランチを、本番デプロイ対象の候補とする。

現在GitHub上では `main` ブランチが利用されている。

過去に `master` を使用する方針も検討されていたため、最終的なGit運用方針は開発者の確認を経てAGENTS.mdに定義する。

学習ブランチや実験ブランチから本番環境へ自動デプロイしない。

### 24.5. デプロイの完了条件

以下を確認する。

- ビルドが成功している。
- 必要なテストが成功している。
- 環境変数およびSecretsが設定されている。
- データベースとの接続が正常である。
- 主要ページが正常に表示される。
- PWA関連リソースが正常に取得できる。
- 意図しない本番データの変更が発生していない。

### 24.6. マイグレーションとデプロイ

アプリケーションコードとデータベーススキーマの互換性を考慮する。

破壊的なスキーマ変更は自動的に適用することを前提としない。

必要に応じて、後方互換性を維持する段階的なマイグレーションを行う。

### 24.7. ロールバック

デプロイ失敗時には、必要に応じて以前の正常なアプリケーションバージョンへ戻す方法を検討する。

アプリケーションのロールバックだけで、データベースの変更も自動的に元へ戻るとは仮定しない。

---

## 25. テストアーキテクチャ（Testing Architecture）

### 25.1. 基本方針

機能の実装完了だけでなく、要件に対する動作確認を重視する。

実施していないテストを成功したと報告してはならない。

### 25.2. テスト分類

| テスト | 主な対象 |
|---|---|
| Unit Test | 個別の関数・ビジネスルール |
| Integration Test | データベース・API・認証 |
| Component Test | Svelteコンポーネント |
| E2E Test | ユーザー操作全体 |
| Security Test | 認可・入力検証 |
| Device Test | PWAの実機動作 |
| Performance Test | レスポンス・負荷 |
| Deployment Test | Cloudflare上での動作 |

### 25.3. ユニットテスト

主な対象：

- バリデーション
- URL生成
- 識別子処理
- Manifest生成
- 投稿関連ビジネスルール
- 通知ペイロード生成
- インストール支援モジュール
- 権限判定

### 25.4. 結合テスト

主な対象：

- VoidとD1の統合
- Server Loaders
- Server Actions
- 投稿の永続化
- 認証・セッション
- 所有者検証
- 通知購読登録
- 通知購読解除

### 25.5. E2Eテスト

主な対象：

- ユーザー登録
- ログイン
- プロフィール管理
- 投稿作成・編集・削除
- 公開ページの閲覧
- PWAインストール支援UI
- 通知購読UI
- エラー時の表示

### 25.6. セキュリティテスト

特に以下のケースを重視する。

- 未認証ユーザーによる投稿作成
- 発信者Aによる発信者Bの投稿編集
- 発信者Aによる発信者Bの投稿削除
- 非公開情報の公開APIへの混入
- 不正な通知購読の変更
- XSSにつながる投稿内容
- 不正なPush Endpoint
- レートリミットの動作

### 25.7. PWA実機テスト

PWA.mdに定義された `PWA-T001` から `PWA-T028` を参照する。

自動テストによって検証できないOS固有の機能については、実機による検証を行う。

### 25.8. テストフレームワーク

VitestおよびPlaywrightを第一候補とする。

Void、SvelteおよびVite+との互換性を確認したうえで正式採用を決定する。

---

## 26. スケーラビリティ（Scalability）

### 26.1. 基本方針

初期段階から大規模な利用者数を前提とした複雑な分散アーキテクチャを構築しない。

実際の利用状況に応じて、段階的にスケールできる構造を目指す。

### 26.2. 初期構成

基本構成：

- Cloudflare Workers
- Cloudflare D1
- Void
- Svelte

追加のCloudflareサービスについては、機能要件が明確になった段階で導入する。

### 26.3. 負荷増加時の検討項目

| 課題 | 対応候補 |
|---|---|
| 投稿取得数の増加 | インデックス・取得件数制限 |
| 公開ページへのアクセス増加 | 適切なキャッシュ |
| 画像配信量の増加 | R2・画像最適化 |
| 通知購読者数の増加 | Queues・配信分割 |
| リアルタイム接続数の増加 | Durable Objects |
| D1への負荷増加 | クエリ最適化・構成見直し |

### 26.4. 発信者単位の負荷

特定の発信者へのアクセスや通知購読が集中する可能性を考慮する。

システム全体の平均値だけでなく、発信者単位の負荷も確認する。

### 26.5. サービス制限

Cloudflareの各サービスには、プランやサービス仕様に応じた利用制限が存在する。

具体的な上限値は変更される可能性があるため、実装およびデプロイ時点の公式資料を確認する。

---

## 27. 運用コスト設計（Cost Management）

### 27.1. 基本方針

個人開発として継続可能な運用コストを重視する。

不要な有料サービスや常時稼働リソースを導入しない。

### 27.2. 主なコスト要因

| リソース | 主なコスト要因 |
|---|---|
| Workers | リクエスト・実行処理 |
| D1 | データ読み取り・書き込み・ストレージ |
| R2 | ストレージ・操作回数 |
| Durable Objects | 接続・実行・ストレージ |
| Queues | メッセージ処理 |
| Images | 画像処理・保存 |
| 外部認証・メール | 利用回数・契約プラン |

### 27.3. コスト抑制

以下を検討する。

- 不要なPollingの削減
- 適切なページネーション
- データベースクエリの最適化
- 無効な通知購読の削除
- 静的アセットのキャッシュ
- 不要なログの削減
- 画像サイズの最適化

### 27.4. 無料枠

無料枠での開発および初期運用を可能な限り検討する。

ただし、すべての機能を恒久的に無料で提供できることは保証しない。

### 27.5. 課金の承認

有料プランへの変更、課金を伴う外部サービスの導入、本番リソースの作成については開発者の承認を必要とする。

---

## 28. アーキテクチャ決定記録（Architectural Decision Records）

### 28.1. ADRの目的

重要な技術的判断について、採用した技術だけでなく、その理由、代替案、影響を記録する。

必要に応じて、将来的に `docs/adr/` ディレクトリへ個別のADRを分離する。

### ADR-001：Voidの採用

- Status: DECIDED

Decision：

Voidをフルスタックフレームワークとして採用する。

Rationale：

- Cloudflareとの親和性
- フルスタック開発
- サーバーレンダリング
- 型安全なルーティングおよびハンドラー
- Voidの学習目的

Consequences：

Voidの公式仕様を優先し、他のフレームワーク固有の実装方法を無条件に持ち込まない。

### ADR-002：Svelte 5の採用

- Status: DECIDED

Decision：

UIフレームワークとしてSvelte 5を採用する。

Rationale：

- Svelteの学習目的
- コンポーネントベースのUI開発
- Svelte 5のリアクティビティ
- VoidのSvelteアダプターの利用

### ADR-003：Cloudflareの採用

- Status: DECIDED

Decision：

Cloudflareを主要なインフラストラクチャとして採用する。

Rationale：

- プロジェクトの必須技術要件
- WorkersとD1の統合
- 将来的なリアルタイム通信・非同期処理への拡張

### ADR-004：D1の採用

- Status: DECIDED

Decision：

Cloudflare D1を主要なデータベースとして採用する。

Rationale：

- Voidによる標準的な統合
- 既存の利用経験
- SQLiteベースのデータ管理
- Cloudflare環境との統合

### ADR-005：モジュラーモノリス

- Status: PROPOSED

Decision：

初期アーキテクチャとしてモジュラーモノリスを採用する。

Alternatives：

- マイクロサービス
- 完全に独立した発信者別アプリケーション

Rationale：

開発・保守・運用の複雑性を抑えながら機能単位の責務分離を行う。

### ADR-006：同一オリジンのユーザー別PWA

- Status: PROPOSED
- Validation: UNVALIDATED

Decision：

同一オリジン上で発信者ごとのPWAを提供する方式を第一候補とする。

Alternative：

発信者別サブドメイン。

Consequences：

Manifest ID、Service Worker登録、通知購読およびストレージの挙動を実機検証する必要がある。

### ADR-007：発信者別Service Worker登録

- Status: PROPOSED
- Validation: UNVALIDATED

Decision：

発信者別Service Worker登録または共通実装による発信者別登録を優先検証する。

Rationale：

発信者単位での通知購読管理を実現するため。

詳細はPWA.mdを参照する。

### ADR-008：Server First

- Status: PROPOSED

Decision：

初期データ取得およびページ表示にVoidのServer LoaderとSSRを優先する。

Rationale：

- 初期表示
- 型安全性
- PWA Manifestとの整合性
- クライアント側処理の削減

### ADR-009：Void標準データアクセスの利用

- Status: PROPOSED

Decision：

Voidが提供する `void/db`、`void/schema-d1`、`void/drizzle-zod` などの標準統合機能を優先する。

Rationale：

現在のスターターコードで利用されている実装方式を尊重し、不要な独自初期化処理を削減する。

### ADR-010：投稿保存と通知配信の分離

- Status: PROPOSED

Decision：

投稿保存処理と通知配信処理を異なる責務として設計する。

Rationale：

通知配信失敗による投稿処理への影響を抑制する。

### ADR-011：追加Cloudflareサービスの段階的導入

- Status: PROPOSED

Decision：

Durable Objects、Queues、R2、KVなどは必要性が確認された段階で導入する。

Rationale：

初期開発の複雑性および運用コストを抑制する。

### ADR-012：PWAインストール支援機能の分離

- Status: PROPOSED

Decision：

PWAインストール支援機能をアプリケーション固有のビジネスロジックから分離する。

Rationale：

- テスト容易性
- 再利用性
- ブラウザ対応の保守性
- 将来的なOSS化

### ADR-013：技術検証の優先

- Status: PROPOSED

Decision：

本格的なアプリケーション実装に先立ち、ユーザー別PWAに関するPoCを実施する。

Rationale：

サービスの主要な差別化要素が技術的に成立することを早期に確認する。

---

## 29. 未決定事項（Open Questions）

| ID | 検討事項 | 関連要件 | 状態 |
|---|---|---|---|
| ARCH-OQ-001 | 認証ライブラリ | OQ-001 | TBD |
| ARCH-OQ-002 | 認証方式 | OQ-002 | TBD |
| ARCH-OQ-003 | 公開URL構造 | OQ-004 | TBD |
| ARCH-OQ-004 | ユーザー識別子の生成方式 | FR-031 | TBD |
| ARCH-OQ-005 | Service Worker登録方式 | OQ-013 | TBD |
| ARCH-OQ-006 | リアルタイム通信方式 | OQ-011 | TBD |
| ARCH-OQ-007 | Durable Objectsの採用 | OQ-011 | TBD |
| ARCH-OQ-008 | 通知配信処理方式 | OQ-012 | TBD |
| ARCH-OQ-009 | Cloudflare Queuesの採用 | OQ-012 | TBD |
| ARCH-OQ-010 | Outbox方式の採用 | OQ-012 | TBD |
| ARCH-OQ-011 | Web Pushライブラリ | OQ-012 | TBD |
| ARCH-OQ-012 | 匿名購読の認可方式 | FR-052 | TBD |
| ARCH-OQ-013 | Cloudflare R2の採用 | OQ-007 | TBD |
| ARCH-OQ-014 | Cloudflare Imagesの採用 | OQ-015 | TBD |
| ARCH-OQ-015 | 画像処理方式 | OQ-007 / OQ-015 | TBD |
| ARCH-OQ-016 | Tailwind CSSの採用 | OQ-017 | TBD |
| ARCH-OQ-017 | shadcn-svelteの採用 | OQ-018 | TBD |
| ARCH-OQ-018 | GSAPの採用 | OQ-019 | TBD |
| ARCH-OQ-019 | テストフレームワーク | NFR-013 | TBD |
| ARCH-OQ-020 | APIレスポンス形式 | NFR-007 | TBD |
| ARCH-OQ-021 | キャッシュ戦略 | OQ-010 / OQ-016 | TBD |
| ARCH-OQ-022 | 本番ドメイン | OQ-032 | TBD |
| ARCH-OQ-023 | バックアップ・復旧方式 | OQ-033 | TBD |
| ARCH-OQ-024 | 可観測性の構成 | NFR-014 | TBD |
| ARCH-OQ-025 | パフォーマンス目標 | OQ-027 | TBD |
| ARCH-OQ-026 | Gitの正式な運用方針 | AGENTS.md | TBD |
| ARCH-OQ-027 | CI/CDの実行条件 | AC-015 | TBD |
| ARCH-OQ-028 | 正式なディレクトリ構成 | NFR-007 | TBD |
| ARCH-OQ-029 | 管理者機能の構成 | OQ-021 | TBD |
| ARCH-OQ-030 | メール配信の必要性 | OQ-002 | TBD |

未決定事項をAIエージェントが独断で確定してはならない。

実装に必要となった段階で、選択肢、技術的根拠、メリット、デメリット、推奨案を提示する。

---

## 30. 要件との対応関係（Requirements Traceability）

| アーキテクチャ領域 | 関連要件 |
|---|---|
| 認証・認可 | FR-001〜004、NFR-001 |
| プロフィール | FR-010〜012 |
| 投稿処理 | FR-020〜028 |
| PWA統合 | FR-030〜037 |
| リアルタイム通信 | FR-040〜041 |
| 通知配信 | FR-050〜054 |
| サービス運用 | FR-060〜061 |
| セキュリティ | NFR-001〜002 |
| パフォーマンス | NFR-003 |
| フロントエンド | NFR-004〜006 |
| モジュール設計 | NFR-007〜008 |
| エラーハンドリング | NFR-009 |
| データアーキテクチャ | NFR-010 |
| コスト管理 | NFR-011 |
| SSR・公開ルート | NFR-012 |
| テスト | NFR-013 |
| 可観測性 | NFR-014 |
| 技術選定 | TC-001〜011 |
| 技術検証 | POC-001〜014 |

要件変更時には、関連するアーキテクチャへの影響を確認する。

---

## 31. 技術資料（References）

### Void

- [Void Official Website](https://void.cloud/)
- [Void Quickstart](https://void.cloud/guide/quickstart)
- インストール済み公式ドキュメント：`node_modules/void/docs/`

Void固有のAPIおよびCLIについては、導入済みバージョンに対応したローカル公式ドキュメントを優先する。

### Frontend

- [Svelte Documentation](https://svelte.dev/docs)
- [Hono Documentation](https://hono.dev/docs/)
- [Zod Documentation](https://zod.dev/)

### Database

- [Drizzle ORM](https://orm.drizzle.team/)
- [Cloudflare D1](https://developers.cloudflare.com/d1/)

### Authentication

- [Better Auth](https://www.better-auth.com/)

### Cloudflare Infrastructure

- [Cloudflare Workers](https://developers.cloudflare.com/workers/)
- [Cloudflare Durable Objects](https://developers.cloudflare.com/durable-objects/)
- [Cloudflare Queues](https://developers.cloudflare.com/queues/)
- [Cloudflare R2](https://developers.cloudflare.com/r2/)
- [Cloudflare KV](https://developers.cloudflare.com/kv/)
- [Cloudflare Images](https://developers.cloudflare.com/images/)

### Testing

- [Vitest](https://vitest.dev/)
- [Playwright](https://playwright.dev/)

### Security

- [OWASP](https://owasp.org/)
- [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/)

### PWA

PWA関連の公式技術資料は[PWA.md](./PWA.md)を参照する。

各技術の最新仕様、料金体系、利用制限、対応バージョンについては、実際の導入時に確認する。

---

## 32. 関連ドキュメント（Related Documents）

| ドキュメント | 役割 |
|---|---|
| [AGENTS.md](../AGENTS.md) | AIエージェント向け開発指示 |
| [README.md](../README.md) | プロジェクト概要 |
| [REQUIREMENTS.md](./REQUIREMENTS.md) | 要件定義書 |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | システム設計書 |
| [DATABASE.md](./DATABASE.md) | データベース設計書 |
| [UI_UX.md](./UI_UX.md) | UI・UX設計書 |
| [PWA.md](./PWA.md) | PWA技術仕様書 |
| [ROADMAP.md](./ROADMAP.md) | 開発計画書 |

---

## 33. アーキテクチャ変更管理（Architecture Change Management）

アーキテクチャの変更を行う場合は、以下を確認する。

1. 変更の目的
2. 関連する機能要件
3. 関連する非機能要件
4. 既存実装への影響
5. データベースへの影響
6. PWAへの影響
7. セキュリティへの影響
8. パフォーマンスへの影響
9. 開発・保守コストへの影響
10. インフラストラクチャへの影響
11. 運用コストへの影響
12. 代替案
13. ロールバックの可能性
14. 関連ドキュメントの更新

重要なアーキテクチャ変更についてはADRを追加または更新する。

過去の設計判断は、理由を記録せずに上書きしない。

本ドキュメントはLiving Documentationとして管理する。

---

## 34. 改訂履歴（Revision History）

| Version | Date | Description |
|---|---|---|
| 0.1.0 | 2026-12-13 | システムアーキテクチャ設計書の初版作成 |

---

**Framework First.**

**Cloudflare First.**

**Personal First.**

**Your words. Your space. Your app.**
