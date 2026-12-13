
# self sns app

**Your words. Your space. Your app.**

No likes. No replies. No noise.

> A quieter internet.

## Overview

self sns app は、ユーザー一人ひとりが自分専用の
Webアプリを持つことができる、PWAベースの日記プラットフォームです。

一般的なSNSとは異なり、リプライ、いいね、
リポスト、フォロワー数による評価や競争を排除し、
発信することと読むことに特化したサービスを目指します。

読者は、好きな発信者のページを独立したPWAとして
スマートフォンのホーム画面に追加できます。

プラットフォームではなく、発信者一人ひとりが主役です。

## Philosophy

- **Personal First** — プラットフォームよりも個人を中心にする。
- **Read Only** — 読者は読むことに集中する。
- **No Metrics** — 数字による評価や競争を排除する。
- **Install the Person** — サービスではなく、発信者をインストールする。
- **Quiet Internet** — 静かで心地よいインターネットを目指す。
- **Less is More** — 機能を増やすことより、本当に必要な機能を選ぶ。

## Features

### Core Features

- [ ] ユーザー登録・認証
- [ ] ユーザープロフィール
- [ ] ユーザー別の公開ページ
- [ ] テキスト投稿
- [ ] 画像投稿
- [ ] 投稿の編集・削除
- [ ] 過去の投稿の検索
- [ ] リアルタイム更新
- [ ] ユーザー別PWA
- [ ] Dynamic Web App Manifest
- [ ] ユーザー別アプリアイコン
- [ ] 環境別PWAインストールガイド
- [ ] Web Push通知
- [ ] ダークモード
- [ ] レスポンシブデザイン

### Non-Features

以下の機能は、サービスの設計思想に基づき、
原則として実装しません。

- リプライ
- いいね
- リポスト
- ダイレクトメッセージ
- フォロワー数の公開
- 閲覧数の公開
- おすすめアルゴリズム
- トレンド
- エンゲージメントランキング

## Technology Stack

### Core

| Technology | Version |
| --- | --- |
| Void | 1.13.1 |
| Svelte | 5.x |
| TypeScript | 7.x |
| Vite+ | 1.9.0 |
| Hono | 4.x |
| Zod | 4.x |
| Drizzle ORM | 0.45.4 |
| Node.js | 24.22.0 |
| pnpm | 11.0.9 |

### Infrastructure

| Technology | Purpose | Status |
| --- | --- | --- |
| Cloudflare Workers | Application Hosting | Planned |
| Cloudflare D1 | Database | Local development |
| Cloudflare R2 | Object Storage | Planned |
| Cloudflare KV | Cache | Under consideration |
| Durable Objects | Real-time Communication | Planned |
| Cloudflare Queues | Asynchronous Processing | Under consideration |

### UI / UX

- Svelte 5
- Tailwind CSS (Planned)
- shadcn-svelte (Planned)
- Lucide Icons (Planned)
- GSAP (Planned)

### PWA

- Web App Manifest
- Dynamic Manifest
- Service Worker
- Web Push API
- VAPID
- Environment-aware Installation UI

## Getting Started

### Prerequisites

- Node.js 24.22.0
- pnpm 11.0.9
- Git

### Installation

```bash
pnpm install
```

### Development

```bash
pnpm run dev
```

Open http://localhost:5173 in your browser.

### Database Migration

Generate migration files:

```bash
pnpm exec void db generate
```

Apply migrations:

```bash
pnpm exec void db migrate
```

### Seed Data

For local development databases only:

```bash
pnpm exec void db seed
```

Review the seed implementation before running it against
a database containing important data.

### Build

```bash
pnpm run build
```

### Preview

```bash
pnpm run preview
```

## Project Structure

```text
self-sns-app/
├── .agents/
├── .cursor/
├── .github/
├── db/
│   ├── migrations/
│   ├── schema.ts
│   └── seed.ts
├── pages/
│   ├── index.svelte
│   └── index.server.ts
├── routes/
│   └── api/
├── AGENTS.md
├── README.md
├── package.json
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
├── tsconfig.json
└── vite.config.ts
```

## Branch Strategy

| Branch | Purpose |
| --- | --- |
| master | Application development |
| learning/* | Technical learning |
| feature/* | Feature development |
| fix/* | Bug fixes |
| refactor/* | Code refactoring |
| experiment/* | Technical experiments |
| docs/* | Documentation |

Learning branches are created independently from the
application development branch.

Learning code is not automatically merged into master.
Useful implementations may be reviewed and incorporated
when appropriate.

## Roadmap

### Phase 1 — Environment Setup

- [x] Initialize Void
- [x] Setup Svelte
- [x] Setup Vite+
- [x] Setup pnpm
- [x] Setup local Cloudflare D1
- [x] Database migration
- [x] Local development server
- [ ] Cloudflare authentication

### Phase 2 — Learning

- [ ] Void fundamentals
- [ ] Svelte 5 fundamentals
- [ ] Pages Routing
- [ ] Server Loaders
- [ ] Server Actions
- [ ] SSR and Hydration
- [ ] Drizzle ORM
- [ ] CRUD operations

### Phase 3 — Application Foundation

- [ ] UI design
- [ ] Database design
- [ ] Authentication
- [ ] User management
- [ ] Profile management

### Phase 4 — Diary Application

- [ ] Create posts
- [ ] Read posts
- [ ] Update posts
- [ ] Delete posts
- [ ] Media uploads

### Phase 5 — PWA

- [ ] User-specific PWA
- [ ] Dynamic Manifest
- [ ] Service Worker
- [ ] Installation UI
- [ ] Cross-browser testing

### Phase 6 — Real-time and Notifications

- [ ] Real-time updates
- [ ] Push subscriptions
- [ ] Web Push notifications

### Phase 7 — Production

- [ ] Security review
- [ ] Performance optimization
- [ ] Automated testing
- [ ] CI/CD
- [ ] Cloudflare deployment

## Inspiration

This project is inspired by the simplicity of kyotter,
a personal publishing application for Kyohei Sakaguchi.

- https://www.0yenhouse.com/kyoheisakaguchi/kyotter/

This project is independently developed and is not
affiliated with kyotter, Twitter, or X.

## Documentation

- [Void](https://void.cloud/)
- [Void Quickstart](https://void.cloud/guide/quickstart)
- [Svelte](https://svelte.dev/)
- [Vite+](https://viteplus.dev/)
- [Cloudflare Developers](https://developers.cloudflare.com/)
- [Drizzle ORM](https://orm.drizzle.team/)
- [Hono](https://hono.dev/)
- [MDN Web Docs — PWA](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps)

## Project Status

Early development / Learning phase.

## License

To be determined.

---

**Follow people, not feeds.**
