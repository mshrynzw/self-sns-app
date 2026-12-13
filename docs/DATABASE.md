<!--
project: self-sns-app
document: Database Design
version: 0.1.0
status: draft
created_at: 2026-12-13
updated_at: 2026-12-13
-->

# self-sns-app — Database Design

`v0.1.0` · `DRAFT`

---

## 1. 概要（Overview）

### 1.1. 本ドキュメントの目的

本ドキュメントは、self-sns-appにおけるデータベースの論理設計、物理設計方針、テーブル構造、リレーション、制約、インデックス、データアクセス、マイグレーションおよびデータライフサイクルを定義する。

以下のドキュメントに基づいてデータベース設計を行う。

- [REQUIREMENTS.md](./REQUIREMENTS.md)
- [ARCHITECTURE.md](./ARCHITECTURE.md)
- [PWA.md](./PWA.md)

Cloudflare D1を主要なデータストアとし、Voidが提供するDrizzle ORMとの統合機能を利用する。

### 1.2. 設計目標

- 発信者間のデータ分離を確保する。
- データの整合性を維持する。
- 認証情報と公開情報を分離する。
- ユーザー別PWAの永続的な識別を実現する。
- 匿名読者による通知購読を実現する。
- 効率的な投稿取得を実現する。
- 通知配信における重複処理を抑制する。
- データベースの利用コストを抑制する。
- マイグレーションによる安全なスキーマ変更を実現する。
- 将来的な機能拡張に対応する。
- 過剰なデータ構造や抽象化を避ける。

### 1.3. 設計の位置づけ

Cloudflare D1の採用は確定事項である。

一方、本ドキュメントに記載するテーブル名、カラム名、データ型、識別子生成方式、認証スキーマ、通知購読モデルなどは、特に明記されていない限り設計提案とする。

認証方式やService Workerの登録方式など、技術検証の結果によって変化する部分については正式確定を行わない。

### 1.4. 参照した実装

初版作成時の参照コミット：

`7a1952eb2a208d35bcb1fb821076e6fcc8bb017d`

対象ブランチ：

`main`

主な参照ファイル：

- `db/schema.ts`
- `db/seed.ts`
- `package.json`
- `void.config.ts`
- `docs/REQUIREMENTS.md`
- `docs/PWA.md`
- `docs/ARCHITECTURE.md`

---

## 2. データベース技術（Database Technology）

### 2.1. 技術スタック

| 技術 | 用途 | 状態 |
|---|---|---|
| Cloudflare D1 | 主要データベース | DECIDED |
| SQLite | D1のデータベース基盤 | DECIDED |
| Drizzle ORM | ORM・型安全なクエリ | 導入済み |
| Drizzle Kit | マイグレーション生成 | 導入済み |
| Void DB Integration | データベース統合 | 導入済み |
| Zod | 入力バリデーション | 導入済み |
| Cloudflare R2 | メディア保存 | PROPOSED |
| Cloudflare KV | 補助的なキャッシュ | TBD |
| Durable Objects Storage | リアルタイム処理の補助 | PROPOSED |

### 2.2. 現在の依存関係

| 技術 | バージョン |
|---|---|
| Void | 1.13.1 |
| Drizzle ORM | 0.45.4 |
| Drizzle Kit | 0.31.11 |
| TypeScript | ^7.0.2 |
| Zod | ^4.6.7 |

Drizzle ORMおよびDrizzle Kitのバージョンは、初期環境構築時の依存関係確認結果に基づく。

実装時には、最新のロックファイルおよびインストール済みパッケージを確認する。

### 2.3. Void標準機能の利用

以下のVoid提供モジュールを優先的に利用する。

| モジュール | 用途 |
|---|---|
| `void/db` | データベースアクセス・クエリ |
| `void/schema-d1` | D1用スキーマ定義 |
| `void/drizzle-zod` | スキーマとバリデーションの統合 |
| `void/seed` | シードデータの定義 |
| `@schema` | アプリケーションのスキーマ参照 |

独自のDrizzle初期化処理やデータベース接続管理を不必要に追加しない。

### 2.4. Cloudflare D1の特性

D1の設計において、以下を考慮する。

- SQLiteを基盤とするSQLデータベースであること。
- 読み取り・書き込み処理量が運用コストに影響すること。
- 適切なインデックス設計が重要であること。
- データベースサイズやクエリにサービス上の制限が存在すること。
- 一般的なSQLite環境とD1の実行環境に差異が存在する可能性があること。
- トランザクションやバッチ処理の利用方法を確認する必要があること。

具体的なサービス制限および料金体系は、実装・運用時点のCloudflare公式資料を参照する。

---

## 3. 現在の実装状況（Current Implementation）

### 3.1. 現在のスキーマ

現在の `db/schema.ts` には、以下のスターターコードが存在する。

```typescript
import { sql } from "void/db";
import { integer, sqliteTable, text } from "void/schema-d1";

export const messages = sqliteTable("messages", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  text: text("text").notNull(),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(datetime('now'))`),
});
```

### 3.2. 現在のテーブル

| テーブル | 用途 | 状態 |
|---|---|---|
| `messages` | Voidスターターの動作確認 | 実装済み |

現在の `messages` テーブルには以下のカラムが存在する。

| カラム | 型 | 制約 |
|---|---|---|
| `id` | INTEGER | PRIMARY KEY / AUTOINCREMENT |
| `text` | TEXT | NOT NULL |
| `created_at` | TEXT | NOT NULL / DEFAULT |

### 3.3. 現在のシードデータ

現在の `db/seed.ts` では、Voidの `defineSeed` を利用してサンプルメッセージを登録する処理が定義されている。

```typescript
import { defineSeed } from "void/seed";
import type { messages } from "./schema";

const SAMPLE_MESSAGES = ["Hello from Void"];

export default defineSeed<{ messages: typeof messages }>(
  async ({ db, schema }) => {
    await db.insert(schema.messages).values(
      SAMPLE_MESSAGES.map((text) => ({
        text,
      })),
    );
  },
);
```

今後の開発用シードデータについても、Voidの標準機能を優先的に利用する。

### 3.4. スターターテーブルの取り扱い

`messages` テーブルは本番用の投稿テーブルではない。

本格的なアプリケーション開発では、新たに発信者情報と関連付けられた `posts` テーブルを設計する。

既存の `messages` テーブルについては、スターターコードが不要になった段階で適切なマイグレーションを作成し、削除することを検討する。

既存のマイグレーション履歴を無断で書き換えない。

---

## 4. データベース設計原則（Database Design Principles）

### 4.1. Single Source of Truth

Cloudflare D1を主要なアプリケーションデータの正本とする。

以下を永続データの正本として扱わない。

- クライアント側の状態
- localStorage
- Service Worker Cache
- Cloudflare KVのキャッシュデータ
- リアルタイム通信イベント
- Web Push通知
- Cloudflare Queuesのメッセージ

メディアのバイナリデータについては、採用するオブジェクトストレージを正本とする。

### 4.2. Data Integrity First

データ整合性を優先する。

以下を適切に利用する。

- Primary Key
- Foreign Key
- Unique Constraint
- Not Null Constraint
- Check Constraint
- 適切なデフォルト値
- アプリケーション側のバリデーション

アプリケーション側の入力検証のみを理由として、必要なデータベース制約を省略しない。

### 4.3. Tenant Isolation

複数の発信者が同一のデータベースを利用する。

発信者固有のデータは、Publisher IDなどの識別子を利用して論理的に分離する。

データベースを共有することと、各発信者が自由に他者のデータを操作できることは別の概念である。

所有権およびアクセス権限はサーバー側で検証する。

### 4.4. Privacy by Design

公開情報と非公開情報を適切に区別する。

サービス提供に必要のない個人情報を収集・保存しない。

特に、読者による公開投稿の閲覧やPWAの利用に、読者アカウントを要求しない。

### 4.5. Stable Identity

発信者や投稿の識別子は、原則として変更されないものとする。

ユーザー名、表示名、メールアドレスなどの変更可能な情報を、永続的な主キーとして利用しない。

### 4.6. Query-oriented Index Design

実際に利用するクエリに基づいてインデックスを設計する。

将来的に利用する可能性があるという理由だけで、大量のインデックスを追加しない。

### 4.7. Minimal Schema

現時点で必要なテーブルを優先する。

将来的な機能拡張を考慮するが、未採用の機能のためにテーブルを先行して作成しない。

### 4.8. Migration First

スキーマ変更をマイグレーションとして管理する。

ローカル、本番および検証環境のデータベース構造を、可能な限り再現可能な状態にする。

---

## 5. データベース構成（Database Topology）

### 5.1. 基本構成

初期設計では、共通のD1データベースに複数の発信者のデータを保存する方式を第一候補とする。

```mermaid
flowchart TD
    App["Void Application"]
    D1["Shared Cloudflare D1"]

    App --> D1

    D1 --> Auth["Authentication Data"]
    D1 --> Publishers["Publisher Data"]
    D1 --> Posts["Content Data"]
    D1 --> PWA["PWA Configuration"]
    D1 --> Subscriptions["Push Subscriptions"]
    D1 --> Operations["Operational Data"]
```

### 5.2. 発信者単位のデータベース分割

発信者ごとに独立したD1データベースを作成する方式は、初期設計では採用しない。

理由：

- データベース管理の複雑性
- マイグレーション管理の負担
- デプロイ構成の複雑化
- リソース管理の負担
- 初期開発における過剰設計の回避

利用規模やD1のサービス制限に応じて、将来的に構成を見直す可能性はある。

### 5.3. 環境別データベース

| 環境 | データベース |
|---|---|
| Local | ローカル開発用D1 |
| Test | 自動テスト用DB |
| PoC | 技術検証用DB |
| Preview | 動作確認用D1 |
| Production | 本番用D1 |

PoCおよびTestでは、ローカル開発用DBを再利用するのではなく、可能な限り独立した環境を利用する。

本番データを他の環境へ無断で複製しない。

---

## 6. 命名規則（Naming Conventions）

### 6.1. SQL命名規則

| 対象 | 規則 | 例 |
|---|---|---|
| テーブル名 | snake_case・原則複数形 | `posts` |
| カラム名 | snake_case | `publisher_id` |
| 主キー | `id` | `id` |
| 外部キー | 参照対象を明示した名称 | `publisher_id` |
| 作成日時 | `created_at` | `created_at` |
| 更新日時 | `updated_at` | `updated_at` |
| 削除日時 | `deleted_at` | `deleted_at` |
| インデックス | `idx_{table}_{columns}` | `idx_posts_publisher_created_at` |
| 一意制約 | `uq_{table}_{columns}` | `uq_publishers_username` |

認証ライブラリが管理するテーブルについては、ライブラリの公式スキーマを優先する。

### 6.2. TypeScript命名規則

| 対象 | 規則 | 例 |
|---|---|---|
| スキーマ変数 | camelCase | `pushSubscriptions` |
| カラムプロパティ | camelCase | `publisherId` |
| 型定義 | PascalCase | `Publisher` |
| データベース関数 | camelCase | `findPublisherById` |
| 定数 | UPPER_SNAKE_CASE | `DEFAULT_PAGE_SIZE` |

### 6.3. SQLとTypeScriptの対応

```typescript
publisherId: text("publisher_id")
```

TypeScript側ではcamelCase、SQL側ではsnake_caseを利用する方式を基本とする。

---

## 7. データ型と識別子（Data Types and Identifiers）

### 7.1. 基本データ型

| 用途 | SQLite型 |
|---|---|
| 文字列 | TEXT |
| 主キー・外部キー | TEXTを第一候補 |
| 整数 | INTEGER |
| 真偽値 | INTEGER |
| 日時 | INTEGERを第一候補 |
| 小数 | REAL |
| バイナリ | BLOB |
| JSON | TEXT |

SQLiteの型システムおよびDrizzle ORMのマッピング仕様を考慮する。

真偽値や列挙値については、必要に応じてデータベース制約を追加する。

### 7.2. 主キーの設計

アプリケーション固有の主要テーブルでは、文字列型の主キーを第一候補とする。

候補：

| 方式 | 状態 |
|---|---|
| UUID v4 | PROPOSED |
| UUID v7 | PROPOSED |
| ULID | PROPOSED |
| INTEGER AUTOINCREMENT | 比較候補 |

### 7.3. 識別子生成方式の比較

| 方式 | メリット | デメリット |
|---|---|---|
| INTEGER AUTOINCREMENT | 単純・サイズが小さい | 公開IDとして連番を推測しやすい |
| UUID v4 | 標準的・生成しやすい | 時系列順に並ばない |
| UUID v7 | 時系列順の性質を持つ | 実行環境や生成方法の確認が必要 |
| ULID | 時系列順の性質・可読性 | 生成ライブラリなどの検討が必要 |

IDの推測困難性を、認可処理の代替として利用してはならない。

### 7.4. 初期推奨案

アプリケーション固有の発信者ID、投稿ID、通知購読IDなどについては、UUID v4を初期候補とする。

利用可能な実行環境では、標準の `crypto.randomUUID()` を利用できる可能性があるため、追加ライブラリへの依存を抑えやすい。

ただし、認証ライブラリが生成するIDとの互換性や、Cloudflare Workersにおける実行環境を確認してから正式採用する。

### 7.5. 日時管理

アプリケーション内部の日時はUTCを基準とする。

保存方式として以下を比較する。

| 方式 | 特徴 |
|---|---|
| ISO 8601形式のTEXT | 可読性が高い |
| Unix Timestamp（秒） | 整数による比較が可能 |
| Unix Timestamp（ミリ秒） | 細かな時間単位で比較可能 |

新規のアプリケーション固有テーブルでは、Unix Timestampのミリ秒をINTEGERとして保存する方式を第一候補とする。

現在のスターターテーブルで利用されているTEXT形式の日時とは異なるため、正式採用前にVoidおよびDrizzle ORMとの互換性を確認する。

認証ライブラリ管理テーブルについては、公式スキーマの日時形式を優先する。

### 7.6. 日時カラム

| カラム | 用途 |
|---|---|
| `created_at` | レコード作成日時 |
| `updated_at` | レコード更新日時 |
| `published_at` | 投稿公開日時 |
| `deleted_at` | 論理削除日時 |
| `expires_at` | 有効期限 |
| `revoked_at` | 無効化・解除日時 |

すべてのテーブルに全日時カラムを機械的に追加する必要はない。

### 7.7. NULLと空文字列

未設定の状態と空文字列の状態を区別する。

任意入力項目においてNULLを利用するか、空文字列を利用するかは、各カラムの意味に応じて決定する。

---

## 8. データ分類（Data Classification）

| 分類 | 主なデータ | 公開範囲 |
|---|---|---|
| Identity Data | メールアドレス・アカウント情報 | 非公開 |
| Authentication Data | セッション・認証情報 | 非公開 |
| Publisher Data | 発信者識別子・公開状態 | 一部公開 |
| Profile Data | 表示名・自己紹介・画像 | 公開 |
| Content Data | 公開投稿 | 公開 |
| PWA Data | アプリ名・アイコン・テーマ | 公開 |
| Subscription Data | Push Endpoint・暗号化情報 | 非公開 |
| Delivery Data | 通知配信結果 | 非公開 |
| Operational Data | 運用ログ・内部管理情報 | 非公開 |

公開情報であっても、データベースレコードを無条件にそのままAPIレスポンスへ含めない。

必要なカラムを明示的に選択する。

---

## 9. テーブル構成（Table Overview）

### 9.1. 認証関連テーブル

以下は認証ライブラリの正式採用後に確定する論理的なテーブル構成である。

| ID | 論理テーブル | 用途 | 状態 |
|---|---|---|---|
| DB-T001 | `users` | 認証アカウント | PROPOSED |
| DB-T002 | `sessions` | セッション管理 | PROPOSED |
| DB-T003 | `accounts` | 認証プロバイダー情報 | PROPOSED |
| DB-T004 | `verifications` | 認証確認情報 | PROPOSED |

実際のテーブル名、カラム名および制約は、採用する認証ライブラリの公式仕様に従う。

### 9.2. アプリケーション固有テーブル

| ID | テーブル | 用途 | 状態 |
|---|---|---|---|
| DB-T010 | `publishers` | 発信者情報・公開プロフィール | PROPOSED |
| DB-T011 | `posts` | 投稿 | PROPOSED |
| DB-T012 | `pwa_settings` | 発信者別PWA設定 | PROPOSED |
| DB-T013 | `push_subscriptions` | Web Push購読情報 | PROPOSED |

### 9.3. 条件付き採用テーブル

| ID | テーブル | 用途 | 採用条件 |
|---|---|---|---|
| DB-T020 | `publisher_subscriptions` | 購読情報と発信者の関連 | 共通購読方式を採用する場合 |
| DB-T021 | `outbox_events` | 永続的なイベント管理 | Outbox方式を採用する場合 |
| DB-T022 | `notification_deliveries` | 通知配信状態 | 配信状態の永続管理が必要な場合 |

### 9.4. 将来的な拡張テーブル

| ID | テーブル | 用途 | 状態 |
|---|---|---|---|
| DB-T030 | `media_assets` | メディア情報 | PROPOSED |
| DB-T031 | `post_media` | 投稿とメディアの関連 | DEFERRED |
| DB-T032 | `notification_preferences` | 詳細な通知設定 | DEFERRED |
| DB-T033 | `moderation_reports` | 不正利用・通報管理 | TBD |
| DB-T034 | `audit_logs` | 重要操作の監査 | TBD |

プロフィール画像およびPWAアイコンをMVPに含める場合、`media_assets` の一部機能を早期に導入する可能性がある。

### 9.5. 作成しないテーブル

プロダクトの対象外要件に基づき、以下の機能を目的とするテーブルは原則として作成しない。

- `likes`
- `replies`
- `reposts`
- `quotes`
- `direct_messages`
- `followers`
- `engagement_rankings`
- `trending_posts`
- `recommendations`

通知購読情報を管理するテーブルは、一般的なSNSにおけるフォロー機能とは異なる責務を持つ。

購読者数を公開することを目的として利用しない。

---

## 10. ER図（Entity Relationship Diagram）

### 10.1. 基本データモデル

以下は、認証アカウント、発信者、投稿、PWA設定を中心とする論理ER図である。

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : has
    USERS ||--o{ ACCOUNTS : has
    USERS ||--o| PUBLISHERS : owns

    PUBLISHERS ||--o{ POSTS : publishes
    PUBLISHERS ||--o| PWA_SETTINGS : configures

    USERS {
        text id PK
        text email
    }

    SESSIONS {
        text id PK
        text user_id FK
    }

    ACCOUNTS {
        text id PK
        text user_id FK
    }

    PUBLISHERS {
        text id PK
        text user_id FK
        text username UK
        text display_name
        text bio
        text status
        integer created_at
        integer updated_at
    }

    POSTS {
        text id PK
        text publisher_id FK
        text content
        integer published_at
        integer created_at
        integer updated_at
    }

    PWA_SETTINGS {
        text publisher_id PK, FK
        text app_name
        text short_name
        text theme_color
        integer updated_at
    }
```

認証関連のエンティティは概念的に記載している。

### 10.2. 通知購読モデルA

発信者別Service Worker登録によって、発信者ごとに独立したPush Subscriptionを管理できる場合のモデル。

```mermaid
erDiagram
    PUBLISHERS ||--o{ PUSH_SUBSCRIPTIONS : receives_subscriptions

    PUSH_SUBSCRIPTIONS {
        text id PK
        text publisher_id FK
        text endpoint UK
        text p256dh
        text auth
        text management_token_hash
        integer created_at
        integer updated_at
        integer revoked_at
    }
```

### 10.3. 通知購読モデルB

同一のPush Subscriptionが複数の発信者と関連付けられる場合のモデル。

```mermaid
erDiagram
    PUSH_SUBSCRIPTIONS ||--o{ PUBLISHER_SUBSCRIPTIONS : contains
    PUBLISHERS ||--o{ PUBLISHER_SUBSCRIPTIONS : receives_subscriptions

    PUSH_SUBSCRIPTIONS {
        text id PK
        text endpoint UK
        text p256dh
        text auth
        text management_token_hash
        integer created_at
        integer updated_at
    }

    PUBLISHER_SUBSCRIPTIONS {
        text publisher_id PK, FK
        text subscription_id PK, FK
        integer created_at
        integer updated_at
    }
```

通知購読モデルAとモデルBを同時に採用することは前提としない。

Service WorkerおよびWeb PushのPoC結果に基づいて正式決定する。

### 10.4. メディア関連モデル

```mermaid
erDiagram
    PUBLISHERS ||--o{ MEDIA_ASSETS : owns
    POSTS ||--o{ POST_MEDIA : contains
    MEDIA_ASSETS ||--o{ POST_MEDIA : referenced_by

    MEDIA_ASSETS {
        text id PK
        text publisher_id FK
        text storage_key UK
        text mime_type
        integer byte_size
        integer created_at
    }

    POST_MEDIA {
        text post_id PK, FK
        text media_id PK, FK
        integer position
    }
```

### 10.5. 通知配信管理モデル

Outbox方式を採用する場合の概念モデル。

```mermaid
erDiagram
    PUBLISHERS ||--o{ OUTBOX_EVENTS : generates
    OUTBOX_EVENTS ||--o{ NOTIFICATION_DELIVERIES : dispatches
    PUSH_SUBSCRIPTIONS ||--o{ NOTIFICATION_DELIVERIES : receives

    OUTBOX_EVENTS {
        text id PK
        text publisher_id FK
        text event_type
        text aggregate_id
        text payload
        text status
        integer created_at
    }

    NOTIFICATION_DELIVERIES {
        text id PK
        text event_id FK
        text subscription_id FK
        text status
        integer attempt_count
        integer created_at
    }
```

Outboxおよび配信管理テーブルの正式採用は未決定とする。

---

## 11. 認証関連テーブル（Authentication Data）

### 11.1. 基本方針

認証関連データは、アプリケーション固有の公開情報から分離する。

Better Authを採用候補とするが、正式採用は未決定である。

認証ライブラリが公式のスキーマ生成機能を提供している場合は、その機能を優先的に利用する。

### 11.2. Users

認証アカウントの基本情報を管理する。

論理的な管理項目：

| 項目 | 用途 |
|---|---|
| User ID | アカウントの一意な識別 |
| Email | 認証・連絡用メールアドレス |
| Email Verified | メールアドレス確認状態 |
| Created At | アカウント作成日時 |
| Updated At | アカウント更新日時 |

認証ライブラリが必要とする名称、画像、追加属性などについては、公式仕様に従う。

### 11.3. Sessions

認証セッションを管理する。

論理的な管理項目：

| 項目 | 用途 |
|---|---|
| Session ID | セッション識別子 |
| User ID | 対象アカウント |
| Token | セッション認証情報 |
| Expires At | セッション有効期限 |
| Created At | 作成日時 |
| Updated At | 更新日時 |

セッショントークンの保存方法、失効処理、ハッシュ化などについては、認証ライブラリの安全な実装に従う。

### 11.4. Accounts

OAuthプロバイダーやメールアドレス・パスワード認証など、アカウントに紐づく認証手段を管理する。

認証プロバイダー固有の情報については、採用する認証方式に従う。

パスワードを平文で保存してはならない。

### 11.5. Verifications

メールアドレス確認、パスワードリセット、Magic Linkなどの認証確認情報を管理する。

必要なテーブルおよびカラムは認証方式に依存する。

### 11.6. 認証データへのアクセス

認証関連テーブルの更新については、認証ライブラリが提供する公式APIを優先する。

セッションの作成や認証情報の更新を、独自SQLによって直接実行することは原則として避ける。

---

## 12. 発信者テーブル（Publishers）

### 12.1. テーブル概要

| 項目 | 内容 |
|---|---|
| テーブルID | DB-T010 |
| テーブル名 | `publishers` |
| 用途 | 発信者情報・公開プロフィール |
| 状態 | PROPOSED |
| 関連要件 | FR-010〜012、FR-030〜034 |

### 12.2. 設計方針

認証アカウントと、公開される発信者情報を分離する。

認証アカウントを作成しただけで、必ず公開ページが作成されるとは限らない。

初期設計では、一つの認証アカウントにつき一つの発信者を所有できる方式を候補とする。

将来的に一つのアカウントから複数の発信者を管理する機能については、現時点では確定しない。

### 12.3. カラム定義案

| カラム | 型 | NULL | 制約・用途 |
|---|---|:---:|---|
| `id` | TEXT | No | PRIMARY KEY |
| `user_id` | TEXT | No | UNIQUE / FK |
| `username` | TEXT | No | UNIQUE / 公開ユーザー名 |
| `display_name` | TEXT | No | 表示名 |
| `bio` | TEXT | Yes | 自己紹介 |
| `avatar_media_id` | TEXT | Yes | メディア参照候補 |
| `status` | TEXT | No | 公開状態 |
| `created_at` | INTEGER | No | 作成日時 |
| `updated_at` | INTEGER | No | 更新日時 |

### 12.4. 発信者ID

`publishers.id` を変更されないPublisher IDとして利用する。

以下の情報と関連付ける。

- 投稿
- PWA設定
- Manifest ID
- PWAの起動URL
- Service Workerのスコープ
- 通知購読
- リアルタイム通信
- メディア

ユーザー名や表示名の変更によってPublisher IDを変更しない。

削除された発信者のPublisher IDを新規発信者へ再割り当てしない。

### 12.5. Username

公開URLや発信者の識別に利用する。

初期設計では、次のような規則を候補とする。

- 小文字の英数字
- 必要に応じたハイフンまたはアンダースコア
- 大文字・小文字の正規化
- 予約語の使用禁止
- 重複禁止

文字数制限、使用可能文字、変更後の旧URLの取り扱いはOQ-003およびOQ-004として管理する。

### 12.6. 発信者の状態

| 状態 | 意味 |
|---|---|
| `active` | 公開中 |
| `inactive` | 非公開または公開停止中 |
| `suspended` | 運用上の理由による停止 |

状態の詳細および遷移条件は提案段階とする。

一般的な限定公開機能や非公開SNS機能の採用を意味するものではない。

### 12.7. 公開データ

公開ページへ返却できる情報の候補：

- Publisher ID
- Username
- Display Name
- Bio
- 公開プロフィール画像

以下は公開しない。

- 認証用メールアドレス
- セッション情報
- 認証プロバイダー情報
- 内部管理情報
- 通知購読情報

### 12.8. プロフィールテーブルの分離

初期設計では、公開プロフィールを `publishers` テーブルに含める。

プロフィール情報の複雑化、多言語対応、公開範囲の細分化などが必要になった場合は、独立した `profiles` テーブルへの分離を検討する。

現段階で不要な1対1テーブルを増やさないことを優先する。

---

## 13. 投稿テーブル（Posts）

### 13.1. テーブル概要

| 項目 | 内容 |
|---|---|
| テーブルID | DB-T011 |
| テーブル名 | `posts` |
| 用途 | 発信者による投稿の永続化 |
| 状態 | PROPOSED |
| 関連要件 | FR-020〜028 |

### 13.2. カラム定義案

| カラム | 型 | NULL | 制約・用途 |
|---|---|:---:|---|
| `id` | TEXT | No | PRIMARY KEY |
| `publisher_id` | TEXT | No | FK |
| `content` | TEXT | No | 投稿本文 |
| `published_at` | INTEGER | No | 公開日時 |
| `created_at` | INTEGER | No | 作成日時 |
| `updated_at` | INTEGER | No | 更新日時 |

### 13.3. 投稿の所有者

投稿は必ず発信者に所属する。

`publisher_id` は認証済みセッションと発信者情報をサーバー側で照合した結果に基づいて設定する。

クライアントから受け取った任意のPublisher IDを、そのまま投稿の所有者として利用しない。

### 13.4. 投稿本文

初期段階ではプレーンテキストによる投稿を第一候補とする。

以下は未決定とする。

- 最大文字数
- Markdown対応
- リッチテキスト対応
- URLの自動リンク化
- 改行・空白の取り扱い
- 絵文字の制限
- メディアのみの投稿

Voidスターターにおける1000文字制限を、本アプリケーションの正式仕様として引き継がない。

### 13.5. 投稿の並び順

公開投稿は原則として公開日時の降順で取得する。

公開日時が同じ場合に備え、投稿IDを補助的なソート条件とする。

```sql
ORDER BY published_at DESC, id DESC
```

投稿編集によって公開日時を変更しないことを初期推奨案とする。

更新日時と公開日時を区別する。

### 13.6. 投稿状態

MVPでは、新規投稿を即時公開する方式を第一候補とする。

以下は将来的な検討事項とする。

- 下書き
- 予約投稿
- 限定公開
- 投稿アーカイブ
- 公開範囲の個別設定

これらのための `status` や `visibility` カラムを初期段階から必須としない。

### 13.7. 投稿編集履歴

投稿の過去バージョンを保存する機能は、MVPの必須要件としない。

編集履歴が必要になった場合は、以下を考慮して設計する。

- 保存期間
- 公開範囲
- ストレージコスト
- 削除要求
- プライバシー

### 13.8. 投稿削除

初期段階では物理削除と論理削除の両方式を比較する。

| 方式 | 特徴 |
|---|---|
| Hard Delete | レコードを物理的に削除する |
| Soft Delete | `deleted_at` などを利用して論理削除する |

どちらの方式を採用する場合でも、削除済み投稿が公開ページや公開APIへ返却されないことを必須とする。

---

## 14. PWA設定テーブル（PWA Settings）

### 14.1. テーブル概要

| 項目 | 内容 |
|---|---|
| テーブルID | DB-T012 |
| テーブル名 | `pwa_settings` |
| 用途 | 発信者別PWAの設定 |
| 状態 | PROPOSED |
| 関連要件 | FR-030〜034 |

### 14.2. 基本方針

PWAの識別情報と、変更可能なPWA設定を区別する。

Manifest IDはPublisher IDに基づいて生成する方式を第一候補とする。

Manifest全体をJSON文字列として保存する方式は、初期設計では優先しない。

### 14.3. カラム定義案

| カラム | 型 | NULL | 制約・用途 |
|---|---|:---:|---|
| `publisher_id` | TEXT | No | PRIMARY KEY / FK |
| `app_name` | TEXT | Yes | 独自アプリ名 |
| `short_name` | TEXT | Yes | 短縮アプリ名 |
| `icon_media_id` | TEXT | Yes | 専用アイコン参照 |
| `theme_color` | TEXT | Yes | テーマカラー |
| `background_color` | TEXT | Yes | 背景色 |
| `updated_at` | INTEGER | No | 更新日時 |

### 14.4. 設定のフォールバック

PWA設定レコードが存在しない場合も、発信者別PWAを提供できる設計を検討する。

| 項目 | フォールバック |
|---|---|
| Application Name | 発信者の表示名 |
| Short Name | 表示名から生成 |
| Icon | プロフィール画像または既定アイコン |
| Theme Color | システム既定色 |
| Background Color | システム既定色 |
| Manifest ID | Publisher IDから生成 |
| Start URL | Publisher IDから生成 |
| Scope | Publisher IDから生成 |

### 14.5. Manifest ID

以下の情報を変更してもManifest IDを変更しない。

- Username
- Display Name
- App Name
- Short Name
- Avatar
- Icon
- Theme Color

ドメインやManifest IDの生成規則を変更する場合は、既存のPWAへの影響を確認する。

### 14.6. Manifest生成

Dynamic Manifestは、原則として以下の情報を組み合わせて生成する。

```mermaid
flowchart LR
    Publisher["publishers"]
    Settings["pwa_settings"]
    Media["media_assets"]
    Defaults["System Defaults"]

    Publisher --> Generator["Manifest Generator"]
    Settings --> Generator
    Media --> Generator
    Defaults --> Generator

    Generator --> Manifest["manifest.webmanifest"]
```

Manifest ID、Start URL、Scopeなどの派生値を不要に重複保存しない。

ただし、将来的なURL構造の変更に対して既存の識別子を維持する必要がある場合は、永続的なManifest IDの保存も検討する。

---

## 15. 通知購読テーブル（Push Subscriptions）

### 15.1. テーブル概要

| 項目 | 内容 |
|---|---|
| テーブルID | DB-T013 |
| テーブル名 | `push_subscriptions` |
| 用途 | Web Pushの購読情報 |
| 状態 | PROPOSED |
| 関連要件 | FR-050〜054 |
| 技術検証 | UNVALIDATED |

### 15.2. 基本方針

読者アカウントの作成を、通知購読の前提条件としない。

Push Subscriptionおよび発信者との関連付けを利用して管理する。

読者の実名、メールアドレス、電話番号などを通知購読のためだけに取得しない。

### 15.3. 購読モデルAのカラム定義案

発信者ごとに独立したPush Subscriptionを利用できる場合のモデル。

| カラム | 型 | NULL | 制約・用途 |
|---|---|:---:|---|
| `id` | TEXT | No | PRIMARY KEY |
| `publisher_id` | TEXT | No | FK |
| `endpoint` | TEXT | No | UNIQUE / 配信先 |
| `p256dh` | TEXT | No | Web Push公開鍵 |
| `auth` | TEXT | No | Web Push認証情報 |
| `management_token_hash` | TEXT | No | 購読管理用トークンのハッシュ |
| `expiration_at` | INTEGER | Yes | 購読有効期限 |
| `created_at` | INTEGER | No | 登録日時 |
| `updated_at` | INTEGER | No | 更新日時 |
| `last_success_at` | INTEGER | Yes | 最終配信成功日時 |
| `revoked_at` | INTEGER | Yes | 無効化日時 |

### 15.4. 購読モデルB

同一のPush Subscriptionが複数の発信者に関連付けられる場合、`push_subscriptions` から `publisher_id` を分離する。

この場合、`publisher_subscriptions` によって購読対象の発信者を管理する。

### 15.5. Endpoint

Push Endpointは、通知配信先となるURLである。

以下を行う。

- URL形式の検証
- HTTPSの要求
- 適切な長さの制限
- 不正な配信先の検証
- SSRF対策
- 公開APIからの除外
- ログへの不用意な出力の防止

Endpointは大文字・小文字、パス、クエリなどを含めた実際の値を適切に保持する。

独自のURL正規化によって配信先の意味を変更しない。

### 15.6. 暗号化関連情報

`p256dh` および `auth` はWeb Pushの配信処理に必要な情報である。

公開情報として扱わない。

サーバー側で復元可能な形式で安全に保存する。

認証情報として使用される `auth` を、復元できないハッシュ値のみに置き換えてはならない。

### 15.7. 購読管理用トークン

匿名読者が自身の購読情報を更新・解除できるように、購読管理用トークンを利用する方式を候補とする。

基本方針案：

- 暗号学的に安全な乱数を使用する。
- 十分なエントロピーを持つトークンを生成する。
- データベースにはトークンのハッシュ値を保存する。
- トークンの平文をログへ出力しない。
- 購読IDのみを根拠として更新・削除を許可しない。
- クライアント側の保存方法を検討する。
- トークン紛失時の再登録・復旧方法を検討する。

トークンによる方式は正式確定していない。

### 15.8. 購読の再登録

同一Endpointが再登録された場合、不必要な重複レコードを作成しない。

登録済みEndpointを知っていることだけを理由として、第三者による購読管理情報の上書きを許可しない。

購読鍵の更新、購読管理用トークン、発信者との関連、ブラウザ側の状態を確認したうえで安全な再登録方式を設計する。

### 15.9. 購読状態

購読が無効になった場合の取り扱いとして、以下を比較する。

- レコードを物理削除する。
- `revoked_at` を設定して論理的に無効化する。
- 一定期間保持した後に削除する。

正式な保持期間は未決定とする。

### 15.10. インストール情報との関係

Push Subscriptionは、必ずしもPWAのインストールそのものを表す情報ではない。

以下を区別する。

- PWAがインストールされていること。
- 通知権限が許可されていること。
- Push Subscriptionが存在すること。
- サーバー側に購読情報が登録されていること。
- 特定の発信者を購読していること。

通知購読数をPWAのインストール数として扱わない。

---

## 16. 発信者と購読情報の関連（Publisher Subscriptions）

### 16.1. テーブル概要

| 項目 | 内容 |
|---|---|
| テーブルID | DB-T020 |
| テーブル名 | `publisher_subscriptions` |
| 用途 | 発信者とPush Subscriptionの関連付け |
| 状態 | 条件付き採用 |

### 16.2. 採用条件

以下の場合に採用を検討する。

- 同一のService Worker登録が複数の発信者に利用される場合。
- 同一のPush Subscriptionが複数の発信者と関連付けられる場合。
- 通知購読先の追加・解除を個別に管理する必要がある場合。

### 16.3. カラム定義案

| カラム | 型 | NULL | 制約・用途 |
|---|---|:---:|---|
| `publisher_id` | TEXT | No | FK / 複合主キー |
| `subscription_id` | TEXT | No | FK / 複合主キー |
| `created_at` | INTEGER | No | 購読開始日時 |
| `updated_at` | INTEGER | No | 更新日時 |

複合主キー：

```text
(publisher_id, subscription_id)
```

同一のPush Subscriptionが、同一発信者へ重複登録されることを防止する。

### 16.4. 購読解除

特定の発信者の購読解除時には、対象の関連レコードのみを削除する方式を検討する。

同一Push Subscriptionに他の発信者との関連が存在する場合、Push Subscription本体を無条件に削除しない。

ブラウザ側の `unsubscribe()` の実行も、他の購読対象に与える影響を確認してから行う。

### 16.5. 孤立購読情報

発信者との関連が存在しなくなったPush Subscriptionについては、削除または一定期間後のクリーンアップを検討する。

---

## 17. メディアテーブル（Media Assets）

### 17.1. テーブル概要

| 項目 | 内容 |
|---|---|
| テーブルID | DB-T030 |
| テーブル名 | `media_assets` |
| 用途 | 画像・音声などのメディア管理 |
| 状態 | PROPOSED |
| 関連要件 | FR-025、FR-026、FR-033 |

### 17.2. 保存方式

メディアのバイナリデータは、Cloudflare R2などのオブジェクトストレージへ保存する方式を第一候補とする。

D1にはメディアのメタデータおよび関連情報を保存する。

大容量画像や音声データを、D1へBase64文字列として保存することは原則として避ける。

### 17.3. カラム定義案

| カラム | 型 | NULL | 制約・用途 |
|---|---|:---:|---|
| `id` | TEXT | No | PRIMARY KEY |
| `publisher_id` | TEXT | No | FK / 所有者 |
| `storage_key` | TEXT | No | UNIQUE / 保存先識別子 |
| `mime_type` | TEXT | No | メディア形式 |
| `byte_size` | INTEGER | No | ファイルサイズ |
| `width` | INTEGER | Yes | 画像幅 |
| `height` | INTEGER | Yes | 画像高さ |
| `duration_ms` | INTEGER | Yes | 音声などの再生時間 |
| `status` | TEXT | No | 保存状態 |
| `created_at` | INTEGER | No | 作成日時 |
| `updated_at` | INTEGER | No | 更新日時 |

音声関連カラムなど、初期段階で使用しないものは正式実装時に除外できる。

### 17.4. Storage Key

オブジェクトストレージ上のキーを保持する。

例：

```text
publishers/{publisherId}/media/{mediaId}/original
```

```text
publishers/{publisherId}/icons/{mediaId}/512.png
```

上記は保存構造の例であり、正式なR2キー構造ではない。

利用者がアップロードしたファイル名を、そのまま信頼済みのStorage Keyとして利用しない。

### 17.5. メディア状態

| 状態 | 意味 |
|---|---|
| `pending` | アップロードまたは処理中 |
| `ready` | 利用可能 |
| `failed` | 処理失敗 |
| `deleting` | 削除処理中 |

詳細な状態遷移はメディア保存方式の正式採用後に定義する。

### 17.6. メディアの所有権

メディア参照時にPublisher IDを確認する。

発信者Aが発信者Bの非公開メディアや管理用メディアを不正に参照・変更できないようにする。

### 17.7. オブジェクトストレージとの整合性

D1とオブジェクトストレージは異なるシステムである。

両者への変更が常に単一のトランザクションとして実行できるとは仮定しない。

以下を考慮する。

- アップロード成功後のDB登録失敗
- DB登録成功後のアップロード失敗
- 削除処理の部分的失敗
- 孤立したオブジェクト
- 孤立したデータベースレコード

必要に応じて状態管理やクリーンアップ処理を導入する。

---

## 18. 投稿メディアテーブル（Post Media）

### 18.1. テーブル概要

| 項目 | 内容 |
|---|---|
| テーブルID | DB-T031 |
| テーブル名 | `post_media` |
| 用途 | 投稿とメディアの関連付け |
| 状態 | DEFERRED |

### 18.2. カラム定義案

| カラム | 型 | NULL | 制約・用途 |
|---|---|:---:|---|
| `post_id` | TEXT | No | FK / 複合主キー |
| `media_id` | TEXT | No | FK / 複合主キー |
| `position` | INTEGER | No | 表示順序 |
| `alt_text` | TEXT | Yes | 画像の代替テキスト候補 |
| `created_at` | INTEGER | No | 関連作成日時 |

### 18.3. 制約

複合主キーの候補：

```text
(post_id, media_id)
```

同一投稿内の表示順序について、必要に応じて以下の一意制約を追加する。

```text
(post_id, position)
```

### 18.4. 発信者間の分離

投稿とメディアの所有者が一致することを検証する。

`post_id` と `media_id` の外部キーが有効であることだけでは、両者の所有者が一致しているとは限らない。

サーバー側での所有権検証を必須とし、必要に応じて複合外部キーなどによる追加制約を検討する。

### 18.5. メディアの削除

投稿とメディアの関連が削除された場合でも、他の投稿やプロフィールなどから同じメディアが参照されている可能性を考慮する。

参照状況を確認せずに、メディア本体を無条件に削除しない。

---

## 19. Outboxイベントテーブル（Outbox Events）

### 19.1. テーブル概要

| 項目 | 内容 |
|---|---|
| テーブルID | DB-T021 |
| テーブル名 | `outbox_events` |
| 用途 | 投稿公開イベントなどの永続管理 |
| 状態 | PROPOSED |
| 採用条件 | Transactional Outbox方式を採用する場合 |

### 19.2. 基本方針

投稿保存と通知配信の間に障害が発生した場合でも、必要なイベントを再処理できる構造を検討する。

投稿の永続化とイベントの永続化を、可能な限り整合した状態で実行する。

### 19.3. カラム定義案

| カラム | 型 | NULL | 制約・用途 |
|---|---|:---:|---|
| `id` | TEXT | No | PRIMARY KEY / Event ID |
| `publisher_id` | TEXT | No | FK |
| `event_type` | TEXT | No | イベント種別 |
| `aggregate_id` | TEXT | No | 対象リソースID |
| `payload` | TEXT | No | JSON形式のイベント情報 |
| `status` | TEXT | No | 処理状態 |
| `attempt_count` | INTEGER | No | 処理試行回数 |
| `available_at` | INTEGER | No | 次回処理可能日時 |
| `lease_until` | INTEGER | Yes | 処理占有期限 |
| `lease_token` | TEXT | Yes | 処理占有識別子 |
| `created_at` | INTEGER | No | 作成日時 |
| `processed_at` | INTEGER | Yes | 処理完了日時 |

### 19.4. イベント種別

初期候補：

```text
post.published
```

投稿編集、削除、プロフィール変更などについて、必要性が確認されていないイベントを無条件に追加しない。

### 19.5. ペイロード例

```json
{
  "version": 1,
  "eventId": "event-example-001",
  "type": "post.published",
  "publisherId": "publisher-example-001",
  "postId": "post-example-001",
  "occurredAt": "2026-12-13T06:00:00Z"
}
```

通知配信のために必要のない認証情報、個人情報、投稿本文全体などを含めない。

### 19.6. イベント状態

| 状態 | 意味 |
|---|---|
| `pending` | 未処理 |
| `processing` | 処理中 |
| `processed` | 所定の処理が完了 |
| `failed` | 再試行可能な失敗 |
| `dead` | 自動再試行を終了 |

`processed` は、すべての読者の端末に通知が到達したことを意味しない。

### 19.7. イベント取得と競合

複数の処理実行環境が同じイベントを同時に処理する可能性を考慮する。

必要に応じて以下を利用する。

- 原子的な状態更新
- 処理占有期限
- 処理占有トークン
- 再試行可能日時
- イベントIDによる冪等性管理

条件付き更新など、D1で安全に実行可能な方式を検証する。

### 19.8. 投稿削除との関係

投稿が通知配信前に削除された場合、古い公開イベントによって削除済み投稿の通知が送信されないようにする。

配信時に発信者の公開状態および投稿の存在を確認する方式を検討する。

既にPush Serviceへ受理された通知を、サーバー側から取り消せるとは仮定しない。

### 19.9. 正式採用の判断

Outbox方式はMVPの開始時点で必須としない。

ただし、一般公開時に通知配信の障害復旧や再処理が必要な場合は、永続的なイベント管理方式を正式に決定する。

---

## 20. 通知配信管理テーブル（Notification Deliveries）

### 20.1. テーブル概要

| 項目 | 内容 |
|---|---|
| テーブルID | DB-T022 |
| テーブル名 | `notification_deliveries` |
| 用途 | 通知の配信状態管理 |
| 状態 | PROPOSED |

### 20.2. カラム定義案

| カラム | 型 | NULL | 制約・用途 |
|---|---|:---:|---|
| `id` | TEXT | No | PRIMARY KEY |
| `event_id` | TEXT | No | 対象イベントID |
| `subscription_id` | TEXT | No | 対象購読ID |
| `status` | TEXT | No | 配信状態 |
| `attempt_count` | INTEGER | No | 試行回数 |
| `last_attempt_at` | INTEGER | Yes | 最終試行日時 |
| `next_attempt_at` | INTEGER | Yes | 次回試行日時 |
| `accepted_at` | INTEGER | Yes | Push Service受理日時 |
| `last_error_code` | TEXT | Yes | 内部用エラーコード |
| `created_at` | INTEGER | No | 作成日時 |
| `updated_at` | INTEGER | No | 更新日時 |

### 20.3. 重複防止

同一イベントと同一購読先の組み合わせに対して、一意制約を設ける方式を検討する。

```text
UNIQUE(event_id, subscription_id)
```

この制約のみで、外部Push Serviceを含めた完全なExactly Once配送が保証されるわけではない。

### 20.4. 配信状態

| 状態 | 意味 |
|---|---|
| `pending` | 配信待ち |
| `processing` | 配信処理中 |
| `accepted` | Push Serviceがリクエストを受理 |
| `retrying` | 再試行待ち |
| `failed` | 配信失敗 |
| `invalid_subscription` | 購読情報が無効 |
| `cancelled` | 配信を中止 |

Push Serviceが通知を受理したことと、端末への表示、読者による閲覧は区別する。

### 20.5. データ増加への対応

購読者数と投稿数の増加に伴い、配信管理レコードが急速に増加する可能性がある。

すべての配信結果を無期限に保存しない。

必要な冪等性管理期間、障害調査期間、再試行期間を考慮して保持期間を決定する。

---

## 21. リレーションと参照整合性（Relationships）

### 21.1. 基本リレーション

| 親テーブル | 子テーブル | 関係 |
|---|---|---|
| 認証ユーザー | `publishers` | 1対0または1 |
| `publishers` | `posts` | 1対多 |
| `publishers` | `pwa_settings` | 1対0または1 |
| `publishers` | `push_subscriptions` | モデルAでは1対多 |
| `publishers` | `publisher_subscriptions` | モデルBでは1対多 |
| `push_subscriptions` | `publisher_subscriptions` | モデルBでは1対多 |
| `publishers` | `media_assets` | 1対多 |
| `posts` | `post_media` | 1対多 |
| `media_assets` | `post_media` | 1対多 |
| `publishers` | `outbox_events` | 条件付き1対多 |

### 21.2. 外部キー

参照整合性が必要なデータには、適切な外部キー制約を設定する。

外部キー制約の有効性およびマイグレーション時の取り扱いについて、D1の公式仕様を確認する。

### 21.3. 削除時の参照整合性

以下の削除動作を用途に応じて検討する。

| 動作 | 用途 |
|---|---|
| CASCADE | 親データに完全に依存する子データ |
| RESTRICT | 意図しない親データ削除の防止 |
| SET NULL | 関連が任意であるデータ |
| 明示的な削除処理 | 複数システムをまたぐ削除 |

### 21.4. 初期推奨案

| 関係 | 削除方針案 |
|---|---|
| 発信者 → PWA設定 | CASCADE候補 |
| 発信者 → 投稿 | アカウント削除方針確定まで保留 |
| 発信者 → 通知購読 | 明示的な無効化後に削除 |
| 投稿 → 投稿メディア関連 | CASCADE候補 |
| メディア → 投稿メディア関連 | RESTRICT候補 |
| 発信者 → メディア | 明示的な削除処理 |
| Outboxイベント → 配信記録 | 保持期間に応じて決定 |

すべての外部キーへ無条件にCASCADEを設定しない。

認証アカウント削除時の外部キー動作は、認証ライブラリの仕様およびデータ削除方針を踏まえて決定する。

---

## 22. インデックス設計（Index Design）

### 22.1. 基本方針

実際のクエリパターンに基づいてインデックスを設計する。

D1における読み取りコストの削減を考慮する。

ただし、インデックスの追加によって書き込み処理およびストレージ使用量が増加する可能性も考慮する。

### 22.2. 発信者テーブル

| インデックス候補 | 対象 | 用途 |
|---|---|---|
| PRIMARY KEY | `id` | Publisher IDによる取得 |
| UNIQUE | `user_id` | 認証ユーザーから発信者を取得 |
| UNIQUE | `username` | Usernameによる取得 |

一意制約によって必要なインデックスが作成される場合、同一カラムへの重複インデックスを追加しない。

### 22.3. 投稿テーブル

主要なクエリ：

```sql
SELECT id, content, published_at, updated_at
FROM posts
WHERE publisher_id = ?
ORDER BY published_at DESC, id DESC
LIMIT ?;
```

インデックス候補：

```sql
CREATE INDEX idx_posts_publisher_published_id
ON posts (
  publisher_id,
  published_at DESC,
  id DESC
);
```

発信者単位で公開日時順に投稿を取得する、主要なアクセスパターンを対象とする。

### 22.4. 通知購読テーブル

モデルAのインデックス候補：

| 対象 | 用途 |
|---|---|
| `endpoint` UNIQUE | 重複登録防止 |
| `publisher_id` | 発信者単位の購読情報取得 |
| `publisher_id, revoked_at` | 有効な購読情報取得 |
| `revoked_at` | 無効購読のクリーンアップ候補 |

モデルBでは、関連テーブルの複合主キーと逆方向の検索用インデックスを検討する。

### 22.5. Outboxイベント

インデックス候補：

```text
(status, available_at, id)
```

未処理イベントおよび再試行可能なイベントの取得に利用する。

### 22.6. 通知配信管理

インデックス候補：

```text
UNIQUE(event_id, subscription_id)
```

```text
(status, next_attempt_at, id)
```

配信状態管理および再試行対象の検索に利用する。

### 22.7. クエリプランの確認

重要なクエリについては、必要に応じて以下を利用する。

```sql
EXPLAIN QUERY PLAN
```

以下を確認する。

- 適切なインデックスが利用されているか。
- 不要な全件走査が発生していないか。
- 不要なソート処理が発生していないか。
- 複合インデックスのカラム順序が適切か。

---

## 23. データ制約（Constraints）

### 23.1. Primary Key

永続化する主要なレコードには、適切な主キーを設定する。

関連テーブルについては、必要に応じて複合主キーを使用する。

### 23.2. Unique Constraint

以下を一意制約の候補とする。

- Username
- User IDと発信者の対応
- Push Endpoint
- 発信者と購読情報の組み合わせ
- Event IDとSubscription IDの組み合わせ
- Media Storage Key

アプリケーション側の事前確認のみで、一意性を保証しようとしない。

### 23.3. Not Null Constraint

必須情報にはNOT NULL制約を設定する。

将来的に使用する可能性があるという理由だけで、すべてのカラムをNULL許容としない。

### 23.4. Check Constraint

以下の制約を必要に応じて検討する。

- 状態値の許容範囲
- ファイルサイズの非負性
- 表示順序の非負性
- 試行回数の非負性
- 日時の整合性

例：

```sql
CHECK (attempt_count >= 0)
```

Drizzle ORMのスキーマ定義とD1での実際の制約生成方法を確認する。

### 23.5. アプリケーション側のバリデーション

データベース制約とアプリケーション側のバリデーションは異なる責務を持つ。

- データベース制約：永続データの整合性を維持する。
- アプリケーション側のバリデーション：入力内容やビジネスルールを検証する。

両方を適切に利用する。

---

## 24. クエリとデータアクセス（Data Access Patterns）

### 24.1. 発信者取得

主要な取得パターン：

- Publisher IDによる取得
- Usernameによる取得
- 認証User IDによる取得

公開ページでは公開可能な発信者のみ取得する。

### 24.2. 投稿一覧

発信者単位で投稿を取得する。

全発信者の投稿を取得した後に、クライアント側でフィルタリングする方式は採用しない。

### 24.3. カーソルベースページネーション

投稿履歴の取得には、カーソルベースページネーションを第一候補とする。

カーソルには以下の組み合わせを利用する方式を検討する。

```text
published_at + post_id
```

取得クエリの概念例：

```sql
SELECT id, content, published_at, updated_at
FROM posts
WHERE publisher_id = ?
  AND (
    published_at < ?
    OR (
      published_at = ?
      AND id < ?
    )
  )
ORDER BY published_at DESC, id DESC
LIMIT ?;
```

初回取得時はカーソル条件を付与しない。

### 24.4. OFFSET方式との比較

| 方式 | 特徴 |
|---|---|
| OFFSET | 実装が単純だが、大きなOFFSETや投稿追加時の整合性に注意が必要 |
| Cursor | 継続的な履歴取得に適するが、カーソル管理が必要 |

投稿の時系列表示、リアルタイム更新およびD1の読み取りコストを考慮し、カーソル方式を優先候補とする。

### 24.5. 取得件数

一度に取得する件数に上限を設定する。

初期検証値：

| 項目 | 候補値 |
|---|---:|
| デフォルト取得件数 | 20 |
| 最大取得件数 | 100 |

上記は技術検証用の提案値であり、正式なUI仕様ではない。

UI_UX.mdおよびパフォーマンステスト結果に基づいて確定する。

### 24.6. 所有者付き更新

投稿の更新時には、投稿IDとPublisher IDの両方を条件として利用する方式を推奨する。

```sql
UPDATE posts
SET content = ?, updated_at = ?
WHERE id = ?
  AND publisher_id = ?;
```

Publisher IDは認証済みセッションからサーバー側で確定する。

更新件数を確認し、対象が存在しない場合や更新権限がない場合を適切に処理する。

### 24.7. 公開用データの取得

公開ページおよび公開APIでは必要なカラムのみを取得する。

認証情報や内部運用情報を含むレコードの全件取得を、不必要に行わない。

### 24.8. N+1問題

投稿一覧を取得する際に、各投稿について同じ発信者情報を個別取得するなどの不要なクエリを避ける。

必要に応じてJOIN、一括取得、関連情報の共有を利用する。

---

## 25. Drizzle ORMによるスキーマ設計（ORM Schema）

### 25.1. 基本方針

現在の `db/schema.ts` におけるVoid標準の実装方式を尊重する。

新規スキーマの実装前には、以下を確認する。

```text
node_modules/void/docs/
```

特に以下の仕様を確認する。

- D1 Schema
- Drizzle ORM Integration
- Database Queries
- Migration Generation
- Schema Export
- Seed
- Validation

### 25.2. スキーマ定義例

以下はデータ型および関連付けを示す概念的なコード例である。

```typescript
import {
  integer,
  sqliteTable,
  text,
} from "void/schema-d1";

export const publishers = sqliteTable("publishers", {
  id: text("id").primaryKey(),

  userId: text("user_id")
    .notNull()
    .unique(),

  username: text("username")
    .notNull()
    .unique(),

  displayName: text("display_name").notNull(),

  bio: text("bio"),

  status: text("status").notNull(),

  createdAt: integer("created_at").notNull(),

  updatedAt: integer("updated_at").notNull(),
});
```

上記では、認証ライブラリのスキーマが未確定であるため、`user_id` の外部キー定義を省略している。

本番用スキーマでは、認証テーブル確定後に適切な参照整合性を設定する。

### 25.3. 投稿スキーマ例

```typescript
export const posts = sqliteTable("posts", {
  id: text("id").primaryKey(),

  publisherId: text("publisher_id")
    .notNull()
    .references(() => publishers.id),

  content: text("content").notNull(),

  publishedAt: integer("published_at").notNull(),

  createdAt: integer("created_at").notNull(),

  updatedAt: integer("updated_at").notNull(),
});
```

インデックス、削除時の外部キー動作、デフォルト値、追加制約などは正式実装時に定義する。

### 25.4. 型推論

Drizzle ORMが提供する型推論を活用する。

概念例：

```typescript
export type Publisher = typeof publishers.$inferSelect;

export type NewPublisher = typeof publishers.$inferInsert;

export type Post = typeof posts.$inferSelect;

export type NewPost = typeof posts.$inferInsert;
```

データベーススキーマと重複する型定義を、不必要に手動管理しない。

### 25.5. 公開データ型

データベースレコード型と公開API型を区別する。

公開データ型の概念例：

```typescript
export type PublicPublisher = {
  id: string;
  username: string;
  displayName: string;
  bio: string | null;
};
```

内部の認証情報、管理情報などを含む型を、そのまま公開レスポンスへ使用しない。

### 25.6. 入力スキーマ

Voidの `void/drizzle-zod` を必要に応じて利用する。

投稿作成用バリデーションでは、投稿本文など必要なカラムのみを入力として受け付ける。

以下は原則としてサーバー側で決定する。

- ID
- Publisher ID
- 所有者ID
- 作成日時
- 更新日時
- 公開日時
- 管理用状態

### 25.7. スキーマファイルの分離

初期段階では既存の `db/schema.ts` を利用する。

スキーマの規模が増加した段階で、以下の構造を検討する。

```text
db/
├── schema.ts
├── schema/
│   ├── auth.ts
│   ├── publishers.ts
│   ├── posts.ts
│   ├── pwa.ts
│   ├── subscriptions.ts
│   ├── media.ts
│   └── events.ts
├── migrations/
└── seed.ts
```

Voidのスキーマ検出、型生成およびマイグレーション生成との互換性を確認する。

---

## 26. トランザクションと整合性（Transactions and Consistency）

### 26.1. 基本方針

複数のデータ変更を必要とする処理では、部分的な成功による不整合を防止する。

一般的なNode.js用SQLiteライブラリや他のSQLデータベースにおけるトランザクションAPIが、D1でもそのまま利用できるとは仮定しない。

### 26.2. 対象処理

整合性が特に重要な処理：

- アカウントと発信者の関連付け
- 投稿とメディアの関連付け
- 投稿とOutboxイベントの作成
- 通知購読の登録
- 通知購読対象の解除
- 発信者の公開停止
- アカウント削除

### 26.3. バッチ処理

D1が提供するバッチ処理とVoidの統合方法を確認する。

投稿とOutboxイベントを一括して永続化できるかについては、実際の失敗時挙動を含めて検証する。

### 26.4. 外部システムとの整合性

以下のシステムとの処理は、D1内のデータベーストランザクションとは区別する。

- Cloudflare R2
- Cloudflare Queues
- Durable Objects
- Browser Push Service
- 外部認証プロバイダー

外部通信を含む処理では、状態管理、冪等性、再試行、補償処理などを必要に応じて検討する。

### 26.5. 冪等性

同じ処理が複数回実行されても、不要な重複データが生成されない構造を検討する。

対象：

- 投稿作成リクエストの再送
- 通知購読の再登録
- Outboxイベントの再処理
- キューメッセージの再配信
- メディア登録の再試行

---

## 27. データライフサイクル（Data Lifecycle）

### 27.1. 基本方針

データの作成、更新、公開、停止、削除および保持期間を管理する。

必要性がなくなったデータを無期限に保持しない。

### 27.2. 発信者のライフサイクル

```mermaid
stateDiagram-v2
    [*] --> Active
    Active --> Inactive
    Active --> Suspended
    Inactive --> Active
    Suspended --> Active
    Active --> DeletionRequested
    Inactive --> DeletionRequested
    Suspended --> DeletionRequested
    DeletionRequested --> Deleted
    Deleted --> [*]
```

上記は論理的なライフサイクル案である。

すべての状態を直接データベースの `status` カラムとして保存することを意味しない。

### 27.3. 投稿のライフサイクル

```mermaid
stateDiagram-v2
    [*] --> Published
    Published --> Edited
    Edited --> Edited
    Published --> Deleted
    Edited --> Deleted
    Deleted --> [*]
```

MVPでは下書きや予約投稿を必須としない。

### 27.4. 通知購読のライフサイクル

```mermaid
stateDiagram-v2
    [*] --> Active
    Active --> Updated
    Updated --> Active
    Active --> Revoked
    Active --> Invalid
    Revoked --> Removed
    Invalid --> Removed
    Removed --> [*]
```

再購読については、ブラウザ側のPush Subscriptionの状態を確認して適切に処理する。

### 27.5. データ保持方針

| データ | 保持方針案 |
|---|---|
| 認証アカウント | アカウント利用期間 |
| セッション | 有効期限および失効方針に従う |
| 投稿 | 発信者が保持を希望する期間 |
| プロフィール | 発信者の利用期間 |
| PWA設定 | 発信者の利用期間 |
| 有効な通知購読 | 購読期間 |
| 無効な通知購読 | 必要な処理後に削除 |
| 通知配信履歴 | 障害調査に必要な期間 |
| 処理済みOutboxイベント | 再処理防止に必要な期間 |
| 孤立メディア | 確認後に削除 |
| 運用ログ | 運用・セキュリティ上必要な期間 |

具体的な保持期間は未決定とする。

### 27.6. アカウント削除

アカウント削除時に以下を考慮する。

1. 発信者の公開停止。
2. 新規投稿および設定変更の停止。
3. 認証セッションの無効化。
4. 新規通知配信の停止。
5. 通知購読の解除または削除。
6. 投稿およびプロフィール情報の削除。
7. PWA設定の削除。
8. メディアの削除。
9. 不要な運用データの削除。
10. キャッシュの無効化。

削除処理が複数のシステムにまたがる場合は、部分的な失敗への対応を設計する。

### 27.7. 削除済みPWA

発信者のデータを削除しても、読者の端末からインストール済みPWAが自動的に削除されるとは限らない。

古いPWAの起動先へ別の発信者のデータを表示しない。

削除済み発信者のPublisher IDを再利用しない。

### 27.8. バックアップ内の削除済みデータ

本番データベースから削除された情報が、バックアップや復旧履歴から即時に消去されるとは限らない。

バックアップの保持期間および復旧時の削除済みデータの取り扱いを、プライバシーポリシーと整合させる。

---

## 28. マイグレーション戦略（Migration Strategy）

### 28.1. 基本方針

データベーススキーマの変更は、Voidの公式CLIによるマイグレーションとして管理する。

生成されたマイグレーションファイルをGitで管理する。

### 28.2. 現在の構成

```text
db/
├── migrations/
├── schema.ts
└── seed.ts
```

### 28.3. マイグレーション生成

現在の開発環境では、以下のコマンドによる生成成功が確認されている。

```powershell
.\node_modules\.bin\void.cmd db generate
```

通常の実行方法として以下も候補とする。

```powershell
pnpm exec void db generate
```

実装時にはインストール済みVoidの公式ドキュメントおよびCLIヘルプを確認する。

### 28.4. ローカルマイグレーション

現在の環境では、開発サーバー起動時にマイグレーションが適用されたことが確認されている。

```powershell
pnpm dev
```

手動適用方法については、現在のVoidおよびVite+の仕様を確認する。

本番データベースへの適用と、ローカルデータベースへの適用を混同しない。

### 28.5. スキーマ変更手順

```mermaid
flowchart TD
    A["設計変更"]
    B["関連ドキュメントの確認"]
    C["Drizzle Schemaの変更"]
    D["Migrationの生成"]
    E["SQLのレビュー"]
    F["ローカル適用"]
    G["テスト"]
    H["Git Commit"]

    A --> B --> C --> D --> E --> F --> G --> H
```

### 28.6. マイグレーションレビュー

生成されたSQLについて、以下を確認する。

- 意図しないテーブル削除がないか。
- 意図しないカラム削除がないか。
- 既存データが失われないか。
- 外部キー制約が維持されるか。
- インデックスが適切か。
- 新しいNOT NULL制約が既存データと矛盾しないか。
- 一意制約が既存データと矛盾しないか。

### 28.7. 適用済みマイグレーション

適用済みのマイグレーションファイルを原則として変更しない。

修正が必要な場合は、新しいマイグレーションを追加する。

開発初期の履歴整理については、対象環境に保持すべきデータが存在しないことを確認し、開発者の承認を得た場合に限り検討する。

### 28.8. 破壊的変更

以下の変更は特に慎重に取り扱う。

- DROP TABLE
- DROP COLUMN
- データ型の変更
- NOT NULL制約の追加
- UNIQUE制約の追加
- 外部キー制約の変更
- 大規模なデータ移行

本番環境への適用前に、バックアップ、復旧方法および既存アプリケーションとの互換性を確認する。

### 28.9. 段階的マイグレーション

必要に応じてExpand and Contractパターンを採用する。

1. 新しいカラムまたはテーブルを追加する。
2. 新旧両方の構造に対応する。
3. 既存データを移行する。
4. 新しい構造への切り替えを確認する。
5. 不要になった旧構造を削除する。

### 28.10. ブランチとデータベース

Gitブランチを切り替えても、ローカルDBのマイグレーション状態が自動的に巻き戻るとは限らない。

以下の作業では特に注意する。

- `learning/*`
- `experiment/*`
- `feature/*`

スキーマが異なるブランチを利用する場合は、必要に応じてデータベース環境を分離する。

---

## 29. シード戦略（Seed Strategy）

### 29.1. 基本方針

Voidが提供する `defineSeed` を優先的に利用する。

シードデータは開発およびテストを目的として利用する。

### 29.2. データ分類

| 種類 | 用途 |
|---|---|
| Development Seed | 開発中の画面確認 |
| Test Fixture | 自動テスト |
| PoC Seed | PWA技術検証 |
| Production Initialization | 本番に必要な初期設定 |

開発用シードデータと本番初期化処理を区別する。

### 29.3. 開発用発信者

初期検証用の仮想発信者を用意する。

| 項目 | Publisher A | Publisher B |
|---|---|---|
| ID | `publisher-a` | `publisher-b` |
| Username | `publisher-a` | `publisher-b` |
| Display Name | Publisher A | Publisher B |
| Bio | テスト用プロフィールA | テスト用プロフィールB |
| Status | active | active |

本番でUUIDなどを採用する場合は、PoC用の固定文字列IDとの互換性を考慮する。

### 29.4. 開発用投稿

以下のパターンを用意する。

- 短い投稿
- 長い投稿
- 複数行の投稿
- 日本語の投稿
- 英語の投稿
- 絵文字を含む投稿
- URLを含む投稿
- 同一時刻に作成された投稿
- 発信者Aの投稿
- 発信者Bの投稿

### 29.5. 通知購読のテストデータ

実際の第三者のPush Endpointや認証情報をテストデータとして使用しない。

自動テストではモックデータを利用する。

実際のWeb Push配信テストでは、開発者が管理する検証端末の購読情報のみを利用する。

### 29.6. 冪等性

シード処理を複数回実行した際に、不必要な重複データが作成されない方式を検討する。

必要に応じて以下を利用する。

- 固定ID
- 一意制約
- Upsert
- テスト環境専用の初期化処理

### 29.7. 本番環境での実行

開発用シードを本番環境に適用してはならない。

データ削除や全件初期化を伴う処理については、対象環境を明示的に確認する。

---

## 30. バックアップと復旧（Backup and Recovery）

### 30.1. 基本方針

Cloudflare D1が提供するバックアップ、エクスポート、復旧機能を優先的に検討する。

利用可能な機能、保持期間、プランによる制約については、運用開始時点の公式資料を確認する。

### 30.2. バックアップ対象

| 対象 | 方針 |
|---|---|
| D1データ | バックアップ・復旧対象 |
| R2メディア | 採用時にバックアップ方針を定義 |
| データベーススキーマ | Gitで管理 |
| マイグレーション | Gitで管理 |
| アプリケーションコード | GitHubで管理 |
| 秘密情報 | 専用の安全な管理・復旧方法を定義 |

GitHubにマイグレーションを保存することは、実際のデータベースデータをバックアップすることと同義ではない。

### 30.3. D1 Time Travel

Cloudflare D1が提供するTime Travelなどの復旧機能を検討する。

復旧可能期間および復旧手順については、実際のサービス仕様を確認する。

### 30.4. 復旧目標

以下の目標を将来的に定義する。

| 指標 | 意味 | 状態 |
|---|---|---|
| RPO | 許容できるデータ損失の範囲 | TBD |
| RTO | 許容できる復旧時間 | TBD |

### 30.5. 復旧時の注意

データベースを過去の状態へ復旧する際には、以下を確認する。

- アプリケーションコードとのスキーマ互換性
- 復旧後に失われる投稿
- 復旧によって再出現する削除済みデータ
- セッションの有効性
- 通知購読の有効性
- 通知配信済みイベント
- オブジェクトストレージとの整合性

復旧したOutboxイベントによって、過去の通知が意図せず再配信されることを防止する。

### 30.6. 復旧テスト

バックアップ機能が存在することだけで復旧可能と判断しない。

検証環境において、実際の復旧手順を確認する。

---

## 31. セキュリティとプライバシー（Security and Privacy）

### 31.1. 基本方針

データベースへのアクセスは、サーバー側の認証・認可・入力検証を経由する。

クライアント側から直接D1へアクセスする構成は採用しない。

### 31.2. 発信者間のアクセス制御

以下を防止する。

- 他の発信者の投稿編集
- 他の発信者の投稿削除
- 他の発信者のPWA設定変更
- 他の発信者のメディア操作
- 他の発信者の通知購読情報取得
- 任意の発信者へのなりすまし投稿

### 31.3. SQLインジェクション

Drizzle ORMによるパラメーター化されたクエリを利用する。

ユーザー入力をSQL文字列へ直接連結しない。

### 31.4. Mass Assignment対策

データベーススキーマのすべてのカラムを、ユーザーからの入力として受け付けない。

更新可能なカラムを明示的に定義する。

### 31.5. 秘密情報

以下を平文の公開設定やGitリポジトリへ保存しない。

- Cloudflare API Token
- OAuth Client Secret
- VAPID秘密鍵
- セッション署名用秘密情報
- 外部サービスAPIキー

Cloudflare WorkersのSecretsなど、安全な設定領域を利用する。

### 31.6. 購読情報の保護

Push Endpoint、`p256dh`、`auth`、購読管理用トークンなどを適切に保護する。

通知購読情報を公開API、クライアント側の一覧データ、公開ログなどへ含めない。

### 31.7. 公開データと内部データの分離

公開プロフィールや投稿の取得処理では、返却するカラムを明示する。

認証テーブルとのJOINを行う場合も、非公開データが公開レスポンスに混入しないようにする。

### 31.8. 個人情報の最小化

読者の端末情報や閲覧履歴を不必要に収集しない。

通知購読管理に必要な場合を除き、読者の永続的な識別情報を生成・保持しない。

### 31.9. ログ

以下を不用意にログへ含めない。

- パスワード
- メールアドレス
- セッショントークン
- Push Endpoint
- Web Push認証情報
- 購読管理用トークン
- VAPID秘密鍵

エラー調査に必要な場合も、マスキングや内部識別子の利用を優先する。

---

## 32. パフォーマンスと運用コスト（Performance and Cost）

### 32.1. 基本方針

データベースの読み取り・書き込み回数および処理対象の行数を抑制する。

Cloudflare D1の実際の使用量を観測しながら改善する。

### 32.2. 投稿一覧取得

以下を実施する。

- 発信者IDによる絞り込み
- 適切な複合インデックス
- 取得件数の制限
- カーソルベースページネーション
- 必要なカラムのみの取得

### 32.3. リアルタイム更新

Pollingを採用する場合、毎回すべての投稿を取得する方式を避ける。

最後に取得した投稿情報などを基準として、必要な差分を取得する方式を検討する。

投稿の編集・削除についても、差分取得によって取りこぼさない仕組みを検討する。

### 32.4. Pollingの負荷

Polling間隔を短くすると、利用者数に応じてリクエストおよびD1読み取り負荷が増加する。

以下を考慮する。

- ページ表示状態
- バックグラウンド状態
- 更新頻度
- 通信切断
- 再試行間隔
- 利用者数

具体的な通信間隔はリアルタイム通信方式の決定後に確定する。

### 32.5. Notification Fan-out

発信者の購読者数が増加した場合、投稿一件に対して多数の購読レコードを取得する必要がある。

以下を検討する。

- 発信者単位のインデックス
- 有効購読のみの取得
- バッチ単位の取得
- カーソルベースの配信分割
- 無効購読の整理
- 非同期処理

### 32.6. 不要な集計

以下を目的とした集計を実施しない。

- いいね数
- フォロワーランキング
- 閲覧数ランキング
- エンゲージメントランキング

システム運用のための内部統計については、必要性を確認したうえで利用する。

### 32.7. データベースの監視

必要に応じて以下を確認する。

- 読み取り行数
- 書き込み行数
- クエリ実行時間
- ストレージ使用量
- エラー発生数
- インデックスの利用状況
- 通知購読数の増加
- 配信管理データの増加

内部統計を一般公開することは前提としない。

---

## 33. データベーステスト（Database Testing）

### 33.1. 基本方針

スキーマが定義できたことだけで、データベース設計が正しいと判断しない。

以下を実際のデータベース環境で確認する。

- 制約
- リレーション
- クエリ
- 認可
- マイグレーション
- データ削除
- 障害時の整合性

### 33.2. テスト項目

| ID | 検証内容 |
|---|---|
| DB-TEST-001 | 発信者を登録できる |
| DB-TEST-002 | 重複Usernameを登録できない |
| DB-TEST-003 | 重複Publisher IDを登録できない |
| DB-TEST-004 | 存在しない発信者に投稿を関連付けられない |
| DB-TEST-005 | 投稿を作成できる |
| DB-TEST-006 | 投稿を更新できる |
| DB-TEST-007 | 投稿を削除できる |
| DB-TEST-008 | 発信者単位で投稿を取得できる |
| DB-TEST-009 | 公開日時順に投稿を取得できる |
| DB-TEST-010 | カーソルによる履歴取得が正常に動作する |
| DB-TEST-011 | 同一時刻の投稿が欠落・重複しない |
| DB-TEST-012 | 他の発信者の投稿を更新できない |
| DB-TEST-013 | 他の発信者の投稿を削除できない |
| DB-TEST-014 | 非公開情報が公開データに混入しない |
| DB-TEST-015 | PWA設定を取得・更新できる |
| DB-TEST-016 | PWA設定未登録時のフォールバックが動作する |
| DB-TEST-017 | Username変更後もPublisher IDが維持される |
| DB-TEST-018 | 通知購読を登録できる |
| DB-TEST-019 | 不要な重複購読が生成されない |
| DB-TEST-020 | 通知購読を安全に解除できる |
| DB-TEST-021 | 他者の通知購読を不正に変更できない |
| DB-TEST-022 | 無効な購読を適切に処理できる |
| DB-TEST-023 | 通知購読情報が公開されない |
| DB-TEST-024 | 発信者ごとの通知配信対象を分離できる |
| DB-TEST-025 | 共通購読方式で個別購読解除が動作する |
| DB-TEST-026 | 投稿保存とイベント記録の整合性を確認する |
| DB-TEST-027 | イベントの重複処理を抑制できる |
| DB-TEST-028 | 通知配信の再試行を管理できる |
| DB-TEST-029 | メディアの所有者を検証できる |
| DB-TEST-030 | 異なる発信者のメディアを不正に関連付けられない |
| DB-TEST-031 | マイグレーションを新規DBへ適用できる |
| DB-TEST-032 | 既存データを維持したマイグレーションが可能である |
| DB-TEST-033 | シードの再実行による不要な重複を防止できる |
| DB-TEST-034 | アカウント削除時の関連データを適切に処理できる |
| DB-TEST-035 | 本番と検証環境のデータが分離されている |
| DB-TEST-036 | バックアップから復旧できる |
| DB-TEST-037 | 主要クエリで適切なインデックスが利用される |
| DB-TEST-038 | 復旧時に過去の通知が意図せず再配信されない |

条件付き採用テーブルに関するテストは、該当方式を採用した場合に実施する。

### 33.3. テスト結果

| 状態 | 意味 |
|---|---|
| PASS | 検証成功 |
| FAIL | 検証失敗 |
| BLOCKED | 前提条件が不足 |
| NOT TESTED | 未実施 |

未実施のテストをPASSとして報告してはならない。

---

## 34. 段階的なスキーマ導入（Implementation Phases）

### 34.1. Phase A：PWA技術検証

対象：

- 固定された仮想発信者A・B
- Dynamic Manifest
- 発信者別Service Worker
- インストール検証

この段階では、本番用の認証テーブルや投稿テーブルを完成させる必要はない。

固定データまたはPoC専用の一時的なスキーマを利用する。

### 34.2. Phase B：認証・発信者

対象：

- 認証ライブラリ管理テーブル
- `publishers`

前提条件：

- 認証方式の正式決定
- ID生成方式の決定
- Username規則の決定

### 34.3. Phase C：投稿

対象：

- `posts`
- 投稿取得用インデックス

前提条件：

- 発信者と認証アカウントの関連付け
- 投稿本文のバリデーション
- 投稿の所有権管理

### 34.4. Phase D：PWA設定

対象：

- `pwa_settings`
- 必要に応じたアイコン関連データ

前提条件：

- ユーザー別PWAのPoC
- Manifest IDの生成規則
- 起動URLの決定
- アイコンの提供方式

### 34.5. Phase E：通知購読

対象：

- `push_subscriptions`
- 必要に応じて `publisher_subscriptions`

前提条件：

- Service Workerの登録方式
- Push Subscriptionの分離方式
- 匿名購読の認可方式

### 34.6. Phase F：通知配信

必要に応じて以下を導入する。

- `outbox_events`
- `notification_deliveries`

前提条件：

- 通知配信アーキテクチャの決定
- 再試行方針
- 冪等性管理
- D1の整合した書き込み方法の検証

### 34.7. Phase G：メディア

対象：

- `media_assets`
- `post_media`

プロフィール画像およびPWAアイコンの要件によっては、`media_assets` の導入を前倒しする。

### 34.8. Phase H：運用管理

必要に応じて以下を導入する。

- `moderation_reports`
- `audit_logs`
- その他の運用関連テーブル

不正利用対策および管理機能の仕様確定後に設計する。

### 34.9. 開発ロードマップとの関係

本章はデータベーススキーマの依存関係および導入順序を示す。

プロジェクト全体の正式な開発順序およびマイルストーンはROADMAP.mdにて管理する。

---

## 35. データベース設計決定記録（Database Decision Records）

### DB-ADR-001：Cloudflare D1

- Status: DECIDED

Decision：

Cloudflare D1を主要なデータベースとして利用する。

Rationale：

- 必須技術スタックとの整合性
- Voidの標準統合
- Cloudflare Workersとの統合
- 既存の利用経験

### DB-ADR-002：共通データベース

- Status: PROPOSED

Decision：

複数の発信者のデータを共通のD1データベースに保存する。

Rationale：

個人開発におけるインフラストラクチャおよびマイグレーション管理の負担を軽減する。

### DB-ADR-003：認証と発信者の分離

- Status: PROPOSED

Decision：

認証ライブラリ管理のユーザー情報と、アプリケーション固有の `publishers` を分離する。

Rationale：

- 公開情報と認証情報の分離
- 認証ライブラリへの依存範囲の限定
- 永続的なPublisher IDの管理
- PWAとの関連付け

### DB-ADR-004：永続的なPublisher ID

- Status: PROPOSED

Decision：

変更されないPublisher IDを、PWA識別、投稿、通知購読などの関連付けに利用する。

Rationale：

Usernameや表示名の変更がPWAの識別へ与える影響を抑制する。

### DB-ADR-005：文字列型主キー

- Status: PROPOSED

Decision：

アプリケーション固有の主要テーブルに文字列型の識別子を利用する。

UUID v4を初期候補とする。

### DB-ADR-006：UTCによる日時管理

- Status: PROPOSED

Decision：

新規のアプリケーション固有テーブルの日時について、UTC基準のUnix Timestampを利用する方式を第一候補とする。

正式な単位およびDrizzle ORMによる型変換方式は検証後に確定する。

### DB-ADR-007：匿名通知購読

- Status: PROPOSED

Decision：

読者アカウントを要求せず、Push Subscriptionと発信者との関連付けによって通知購読を管理する。

### DB-ADR-008：通知購読モデルの条件付き採用

- Status: PROPOSED
- Validation: UNVALIDATED

Decision：

発信者別購読モデルと多対多の関連モデルを比較する。

Service WorkerおよびWeb PushのPoC完了後に正式決定する。

### DB-ADR-009：カーソルベースページネーション

- Status: PROPOSED

Decision：

発信者の投稿履歴取得に、公開日時と投稿IDを組み合わせたカーソルを利用する方式を第一候補とする。

### DB-ADR-010：メディアとD1の分離

- Status: PROPOSED

Decision：

メディアのバイナリデータはオブジェクトストレージへ保存し、D1ではメタデータと関連情報を管理する。

### DB-ADR-011：Outbox方式

- Status: PROPOSED
- Validation: UNVALIDATED

Decision：

投稿と通知イベントの整合性を確保する方式としてTransactional Outboxを検討する。

D1上での整合した書き込み方法と障害復旧方式を検証する。

### DB-ADR-012：段階的なテーブル導入

- Status: PROPOSED

Decision：

必要な機能に応じて段階的にテーブルを導入する。

未採用の機能を理由として、初期段階からすべての候補テーブルを作成しない。

---

## 36. 未決定事項（Open Questions）

| ID | 検討事項 | 関連要件 | 状態 |
|---|---|---|---|
| DB-OQ-001 | 認証ライブラリの正式採用 | OQ-001 | TBD |
| DB-OQ-002 | 認証関連スキーマ | OQ-002 | TBD |
| DB-OQ-003 | 主キー生成方式 | ARCH-OQ-004 | TBD |
| DB-OQ-004 | 日時の保存形式・単位 | NFR-010 | TBD |
| DB-OQ-005 | Usernameの制約 | OQ-003 | TBD |
| DB-OQ-006 | 一つのアカウントが所有する発信者数 | FR-010 | TBD |
| DB-OQ-007 | 発信者の公開状態 | OQ-026 | TBD |
| DB-OQ-008 | 投稿文字数制限 | OQ-005 | TBD |
| DB-OQ-009 | 投稿本文の形式 | OQ-006 | TBD |
| DB-OQ-010 | 投稿の物理削除・論理削除 | FR-023 | TBD |
| DB-OQ-011 | カーソル形式 | FR-028 | TBD |
| DB-OQ-012 | 投稿の取得件数 | NFR-003 | TBD |
| DB-OQ-013 | Manifest IDの保存または動的生成 | OQ-014 | TBD |
| DB-OQ-014 | PWA設定のカスタマイズ範囲 | FR-034 | TBD |
| DB-OQ-015 | 通知購読データモデル | PWA-OQ-007 | TBD |
| DB-OQ-016 | 匿名購読の認可方式 | PWA-OQ-008 | TBD |
| DB-OQ-017 | 購読管理用トークンの復旧方式 | FR-052 | TBD |
| DB-OQ-018 | 無効な通知購読の保持期間 | FR-053 | TBD |
| DB-OQ-019 | 通知配信履歴の保存期間 | NFR-002 | TBD |
| DB-OQ-020 | Outbox方式の採用 | ARCH-OQ-010 | TBD |
| DB-OQ-021 | 通知配信管理テーブルの採用 | OQ-012 | TBD |
| DB-OQ-022 | D1における一貫した書き込み方式 | NFR-010 | TBD |
| DB-OQ-023 | メディア保存方式 | ARCH-OQ-013 | TBD |
| DB-OQ-024 | メディアの削除・クリーンアップ | OQ-007 | TBD |
| DB-OQ-025 | アカウント削除時のデータ保持 | OQ-023 | TBD |
| DB-OQ-026 | 外部キーの削除時動作 | NFR-010 | TBD |
| DB-OQ-027 | バックアップ・復旧方式 | OQ-033 | TBD |
| DB-OQ-028 | RPO・RTO | OQ-033 | TBD |
| DB-OQ-029 | データベースの環境分離 | NFR-013 | TBD |
| DB-OQ-030 | スキーマファイルの分割方法 | ARCH-OQ-028 | TBD |
| DB-OQ-031 | 不正利用・通報管理スキーマ | OQ-022 | TBD |
| DB-OQ-032 | 監査ログの必要性 | NFR-014 | TBD |
| DB-OQ-033 | 投稿検索方式 | FR-027 | TBD |
| DB-OQ-034 | Username変更時の旧URLの扱い | OQ-004 | TBD |

未決定事項はAIエージェントが独断で確定してはならない。

必要となった段階で、選択肢、設計上の影響、技術的根拠、推奨案を提示する。

---

## 37. 要件との対応関係（Requirements Traceability）

| データベース設計領域 | 関連要件 |
|---|---|
| 認証関連テーブル | FR-001〜004 |
| 発信者情報 | FR-010〜012 |
| 投稿管理 | FR-020〜028 |
| PWA設定 | FR-030〜034 |
| 通知購読 | FR-050〜054 |
| メディア管理 | FR-025〜026、FR-033 |
| 運用データ | FR-060〜061 |
| セキュリティ | NFR-001 |
| プライバシー | NFR-002 |
| インデックス・クエリ | NFR-003 |
| スキーマの保守性 | NFR-007 |
| 段階的な拡張 | NFR-008 |
| 障害時の整合性 | NFR-009〜010 |
| データベースコスト | NFR-011 |
| テスト | NFR-013 |
| 運用監視 | NFR-014 |
| D1の採用 | TC-005 |
| 通知購読モデル検証 | POC-009 |
| 通知配信検証 | POC-014 |

---

## 38. 技術資料（References）

### Void

- [Void Official Website](https://void.cloud/)
- [Void Quickstart](https://void.cloud/guide/quickstart)
- インストール済み公式ドキュメント：`node_modules/void/docs/`

### Cloudflare D1

- [Cloudflare D1 Documentation](https://developers.cloudflare.com/d1/)
- [D1 Worker API](https://developers.cloudflare.com/d1/worker-api/)
- [D1 Pricing](https://developers.cloudflare.com/d1/platform/pricing/)
- [D1 Limits](https://developers.cloudflare.com/d1/platform/limits/)

### Drizzle ORM

- [Drizzle ORM](https://orm.drizzle.team/)
- [Drizzle ORM Documentation](https://orm.drizzle.team/docs/overview)
- [Drizzle Kit](https://orm.drizzle.team/docs/kit-overview)

### SQLite

- [SQLite Documentation](https://www.sqlite.org/docs.html)
- [SQLite Datatypes](https://www.sqlite.org/datatype3.html)
- [SQLite Foreign Key Support](https://www.sqlite.org/foreignkeys.html)
- [SQLite Query Planning](https://www.sqlite.org/queryplanner.html)

### Authentication

- [Better Auth](https://www.better-auth.com/)

### Media Storage

- [Cloudflare R2](https://developers.cloudflare.com/r2/)

### Security

- [OWASP](https://owasp.org/)
- [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/)

各技術の具体的なAPI、サービス制限、料金体系、互換性については実装時点の公式資料を確認する。

---

## 39. 関連ドキュメント（Related Documents）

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

## 40. データベース設計変更管理（Change Management）

データベース設計を変更する場合は、以下を確認する。

1. 変更の目的
2. 関連する機能要件
3. 関連する非機能要件
4. 既存データへの影響
5. データ整合性への影響
6. 認証・認可への影響
7. 発信者間のデータ分離への影響
8. PWA識別情報への影響
9. 通知購読への影響
10. 通知配信への影響
11. クエリパフォーマンスへの影響
12. データベース利用コストへの影響
13. マイグレーション方法
14. バックアップ・復旧方法
15. テスト項目
16. 関連ドキュメントの更新

重要なデータベース設計変更については、DB-ADRを追加または更新する。

実装と設計書の間に矛盾が発生した場合は、独断で仕様を変更せず、開発者に報告する。

本ドキュメントはLiving Documentationとして管理する。

---

## 41. 改訂履歴（Revision History）

| Version | Date | Description |
|---|---|---|
| 0.1.0 | 2026-12-13 | データベース設計書の初版作成 |

---

**Data Integrity First.**

**Privacy by Design.**

**Personal First.**

**Your words. Your space. Your app.**
