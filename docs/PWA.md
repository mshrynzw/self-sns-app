<!--
project: self-sns-app
document: PWA Technical Specification
version: 0.1.0
status: draft
created_at: 2026-12-13
updated_at: 2026-12-13
-->

# self-sns-app — PWA Technical Specification

`v0.1.0` · `DRAFT`

---

## 1. 概要（Overview）

### 1.1. 本ドキュメントの目的

本ドキュメントは、self-sns-appにおけるProgressive Web Application（以下、PWA）の技術仕様、設計方針、実装方針および技術検証項目を定義する。

self-sns-appでは、一般的なWebサービスとは異なり、プラットフォーム全体を単一のPWAとして提供するのではなく、発信者ごとに独立したPWAを提供することを目指す。

また、OSやブラウザによって異なるPWAのインストール方法を可能な限り吸収し、ユーザーが直感的に利用できるインストール体験を提供する。

### 1.2. 関連要件

本ドキュメントは、[REQUIREMENTS.md](./REQUIREMENTS.md) に記載された以下の要件を技術的に具体化する。

| 要件ID | 要件 |
|---|---|
| OBJ-002 | ユーザー別PWAの実現 |
| OBJ-004 | 通知による情報伝達 |
| OBJ-005 | 直感的なPWAインストール体験 |
| FR-012 | ユーザー別公開ページ |
| FR-030 | ユーザー別PWA |
| FR-031 | ユーザー別アプリケーション識別 |
| FR-032 | ユーザー別アプリケーション名称 |
| FR-033 | ユーザー別アプリケーションアイコン |
| FR-034 | PWA設定 |
| FR-035 | PWAインストール支援 |
| FR-036 | オフライン閲覧 |
| FR-037 | PWAアップデート |
| FR-040 | リアルタイム投稿更新 |
| FR-041 | リアルタイム接続の復旧 |
| FR-050〜054 | プッシュ通知関連機能 |
| NFR-001 | セキュリティ |
| NFR-002 | プライバシー |
| NFR-003 | パフォーマンス |
| NFR-004 | アクセシビリティ |
| NFR-006 | ブラウザ互換性 |
| NFR-013 | テスト |
| TC-011 | PWAの仕様上の制約 |

本ドキュメントとREQUIREMENTS.mdの間に矛盾が発生した場合は、独断で要件を変更せず、開発者に報告する。

### 1.3. 仕様の位置づけ

本ドキュメントに記載される技術構成には、以下の3種類が含まれる。

- Web標準およびブラウザの公式仕様に基づく技術情報
- self-sns-appで採用する技術設計の提案
- 実機による検証が必要な技術的仮説

公式仕様によって提供されている機能であっても、self-sns-appにおける実装が検証済みであるとは限らない。

本ドキュメントの初版作成時点では、ユーザー別PWAに関する実機検証は未実施である。

---

## 2. PWA設計思想（PWA Design Philosophy）

### 2.1. Install the Person

一般的なSNSでは、SNSプラットフォームそのものをアプリケーションとしてインストールする。

self-sns-appでは、発信者個人をインストールするという体験を提供する。

読者は、自身が閲覧したい発信者のPWAを選択し、端末のホーム画面またはアプリケーションランチャーに追加できる。

### 2.2. Independent Application Experience

各発信者のPWAは、対応環境において以下の情報を独立して持つ。

- アプリケーション識別子
- アプリケーション名
- 短縮アプリケーション名
- アプリケーションアイコン
- 起動URL
- ナビゲーションスコープ
- 通知購読対象

ただし、ブラウザが提供するアプリケーション体験の独立性と、セキュリティ上のオリジン分離は異なる概念である。

同一オリジン上のPWAが、すべてのストレージ、権限、実行環境を完全に分離できるとは仮定しない。

### 2.3. Browser First

PWAをインストールしていないユーザーも、通常のWebブラウザから公開コンテンツを閲覧できる。

PWAのインストールはサービス利用の前提条件としない。

### 2.4. Progressive Enhancement

ブラウザが提供する機能に応じて、段階的にユーザー体験を向上させる。

PWA関連機能が利用できない環境でも、基本的な投稿閲覧機能を維持する。

### 2.5. User Autonomy

以下の操作をユーザーに強制しない。

- PWAのインストール
- 通知権限の許可
- プッシュ通知の購読
- アカウント登録
- バックグラウンド通信への参加

### 2.6. Quiet Installation Experience

PWAのインストール案内は、ユーザーの閲覧体験を妨げない形で提供する。

過剰なモーダル表示、繰り返しのインストール要求、通知許可の強制などは行わない。

---

## 3. 技術採用状況（Technology Decisions）

| 技術 | 採用状態 |
|---|---|
| Progressive Web Application | DECIDED |
| Web App Manifest | DECIDED |
| 発信者別Dynamic Manifest | PROPOSED |
| Service Worker API | DECIDED |
| Push API | DECIDED |
| Notifications API | DECIDED |
| Web Push Protocol | PROPOSED |
| VAPID | PROPOSED |
| Cache API | PROPOSED |
| beforeinstallprompt | 対応環境で利用する方針 |
| Web Install API | PROPOSED |
| HTML install要素 | PROPOSED |
| 発信者別Service Worker登録 | PROPOSED |
| Workbox | TBD |
| vite-plugin-pwa | TBD |
| 既存PWAインストールライブラリ | TBD |

既存ライブラリを採用する場合は、以下を確認する。

- Voidとの互換性
- Svelte 5との互換性
- Vite+との互換性
- Cloudflare Workersとの互換性
- Dynamic Manifestへの対応
- 複数PWAへの対応
- Service Workerのスコープ管理
- ライセンス
- メンテナンス状況
- バンドルサイズ

単一PWAを前提とするライブラリが、本プロジェクトのユーザー別PWA構成に対応できるとは限らない。

---

## 4. ユーザー別PWA（User-specific PWA）

### 4.1. 基本構造

self-sns-appでは、単一のアプリケーション基盤から複数の発信者向けPWAを提供する。

```mermaid
flowchart TD
    Platform["self-sns-app<br/>Cloudflare Workers / Void"]

    Platform --> PublisherA["Publisher A"]
    Platform --> PublisherB["Publisher B"]
    Platform --> PublisherC["Publisher C"]

    PublisherA --> ManifestA["Manifest A"]
    PublisherB --> ManifestB["Manifest B"]
    PublisherC --> ManifestC["Manifest C"]

    ManifestA --> PWAA["Publisher A PWA"]
    ManifestB --> PWAB["Publisher B PWA"]
    ManifestC --> PWAC["Publisher C PWA"]

    PWAA --> Device["Reader Device"]
    PWAB --> Device
    PWAC --> Device
```

各PWAは、同一のアプリケーションコードを共有する。

発信者ごとにアプリケーションを個別にビルド・デプロイする構成は、初期設計では採用しない。

### 4.2. 発信者別リソース

以下の情報を発信者単位で管理する。

| 項目 | 説明 |
|---|---|
| Publisher ID | 変更されない内部識別子 |
| Username | 公開用ユーザー名 |
| Display Name | 表示名 |
| Manifest ID | PWAの識別子 |
| Manifest URL | Manifest取得先 |
| Start URL | PWAの起動URL |
| Scope | PWAのナビゲーション範囲 |
| Application Name | アプリケーション名 |
| Short Name | 短縮アプリケーション名 |
| Application Icon | PWAアイコン |
| Theme Color | テーマカラー |
| Push Subscriptions | 通知購読情報 |

### 4.3. 読者アカウントとの関係

ユーザー別PWAのインストールに読者アカウントを要求しない。

PWAのインストール情報や通知購読情報は、ブラウザ、端末、Service Worker登録などに関連する情報として管理する。

読者の実名、メールアドレスなどの取得を、PWAのインストール条件としない。

---

## 5. アプリケーション識別（Application Identity）

### 5.1. Manifest ID

発信者ごとに異なるManifest IDを提供する。

Manifest IDには、変更可能なユーザー名ではなく、変更されない内部Publisher IDを利用する方式を推奨する。

例：

```text
/pwa/publisher/01JEXAMPLEA
/pwa/publisher/01JEXAMPLEB
```

上記は識別子の例であり、実際のID生成方式およびURL構造は未決定とする。

Manifest IDは必ずしも実際にアクセス可能なページを示す必要はない。

### 5.2. 識別子の安定性

以下の変更によってManifest IDを変更しない設計を目指す。

- 表示名の変更
- ユーザー名の変更
- プロフィール画像の変更
- PWAアイコンの変更
- アプリケーション名の変更
- テーマカラーの変更
- 投稿内容の変更

Manifest IDを変更すると、ブラウザによっては別のアプリケーションとして扱われる可能性がある。

### 5.3. オリジンとの関係

Manifest IDはオリジンと関連する識別子である。

本番ドメインの変更、サブドメインへの移行などによって、既存PWAの識別やインストール状態が維持されるとは限らない。

独自ドメインの決定は、一般公開前に行うことを推奨する。

### 5.4. iOS・iPadOSにおける識別

WebKitでは、iOS・iPadOS 16.4からManifest IDを利用したホーム画面Webアプリの識別に対応している。

また、インストール時にユーザーが指定するアプリケーション名も識別に関係する場合がある。

Manifest IDのみで、すべてのOSにおけるアプリケーションの識別、重複防止、インストール状態を完全に制御できるとは仮定しない。

---

## 6. URL設計（URL Design）

### 6.1. URL構成案

以下の構成を初期案とする。

| URL | 用途 |
|---|---|
| `/` | プラットフォームのトップページ |
| `/login` | ログイン |
| `/register` | ユーザー登録 |
| `/dashboard/` | 発信者向け管理画面 |
| `/u/{publisherId}/` | 発信者別公開ページ |
| `/u/{publisherId}/posts/{postId}` | 投稿詳細ページ |
| `/u/{publisherId}/manifest.webmanifest` | 発信者別Manifest |
| `/u/{publisherId}/sw.js` | 発信者別Service Worker |
| `/u/{publisherId}/icons/192.png` | アプリアイコン |
| `/u/{publisherId}/icons/512.png` | アプリアイコン |

### 6.2. URLに使用する識別子

公開ページのURLには、以下の選択肢が存在する。

| 方式 | メリット | デメリット |
|---|---|---|
| Username | 人間にとって分かりやすい | ユーザー名変更への対応が必要 |
| Publisher ID | URLの永続性を確保しやすい | URLの可読性が低い |
| UsernameとPublisher IDの組み合わせ | 識別性と可読性を両立できる | URLが複雑になる |

特にPWAでは、起動URLやService Workerのスコープを長期間維持する必要がある。

そのため、PWAの起動URLには変更されないPublisher IDを利用する方式を技術検証の第一候補とする。

公開用の短いユーザー名URLを別途提供する方式についても検討する。

最終的なURL構造はARCHITECTURE.mdで定義し、OQ-004の解決としてREQUIREMENTS.mdにも反映する。

### 6.3. スコープの重複防止

発信者ごとのスコープが意図せず重複しないようにする。

例：

```text
/u/publisher-a/
/u/publisher-b/
```

スコープの末尾には原則として `/` を付与する。

文字列の前方一致による意図しないスコープの重複を防止する。

### 6.4. サブドメイン方式

以下の構成も技術的な代替案として存在する。

```text
publisher-a.example.com
publisher-b.example.com
```

サブドメイン方式では、オリジン単位の分離を実現しやすい。

一方、以下の管理が複雑になる可能性がある。

- DNS
- TLS証明書
- Cloudflareのルーティング
- 認証
- Cookie
- デプロイ
- カスタムドメイン
- 通知購読
- 運用コスト

初期設計では同一オリジン方式を優先的に検証する。

同一オリジン方式が必須要件を満たせない場合は、サブドメイン方式を代替案として検討する。

---

## 7. Dynamic Web App Manifest

### 7.1. 基本方針

発信者のプロフィール情報およびPWA設定に基づき、発信者ごとのWeb App Manifestを提供する。

Manifestをユーザーごとに手動で作成・管理する方式は採用しない。

Cloudflare WorkersおよびVoidのサーバールーティングを利用して、動的に生成する方式を第一候補とする。

### 7.2. Manifestの取得

例：

```http
GET /u/{publisherId}/manifest.webmanifest
```

レスポンス：

```http
HTTP/1.1 200 OK
Content-Type: application/manifest+json; charset=utf-8
```

Manifestは認証されていない読者からも取得できる必要がある。

存在しない発信者や公開停止中の発信者については、適切なHTTPステータスを返す。

### 7.3. Manifestの構造例

```json
{
  "id": "/pwa/publisher/01JEXAMPLEA",
  "name": "Publisher A",
  "short_name": "Publisher A",
  "description": "Publisher Aの日記",
  "start_url": "/u/01JEXAMPLEA/",
  "scope": "/u/01JEXAMPLEA/",
  "display": "standalone",
  "background_color": "#ffffff",
  "theme_color": "#ffffff",
  "lang": "ja",
  "icons": [
    {
      "src": "/u/01JEXAMPLEA/icons/192.png",
      "sizes": "192x192",
      "type": "image/png",
      "purpose": "any"
    },
    {
      "src": "/u/01JEXAMPLEA/icons/512.png",
      "sizes": "512x512",
      "type": "image/png",
      "purpose": "any"
    },
    {
      "src": "/u/01JEXAMPLEA/icons/maskable-512.png",
      "sizes": "512x512",
      "type": "image/png",
      "purpose": "maskable"
    }
  ]
}
```

上記は設計例であり、現時点の実装コードではない。

### 7.4. Manifestの各項目

| 項目 | 方針 |
|---|---|
| `id` | 発信者ごとに異なる永続的な識別子 |
| `name` | 発信者ごとのアプリケーション名 |
| `short_name` | ホーム画面などで利用する短縮名 |
| `description` | 発信者またはアプリの説明 |
| `start_url` | 発信者別公開ページ |
| `scope` | 発信者別のナビゲーション範囲 |
| `display` | standalone |
| `background_color` | 起動時の背景色 |
| `theme_color` | アプリケーションのテーマカラー |
| `lang` | コンテンツの主要言語 |
| `icons` | 発信者別アイコン |

### 7.5. HTMLとの関連付け

発信者別公開ページのHTMLに、対象のManifestを関連付ける。

```html
<link
  rel="manifest"
  href="/u/01JEXAMPLEA/manifest.webmanifest"
/>
```

必要に応じて、以下の情報も発信者単位で生成する。

- ページタイトル
- Theme Color
- Apple Touch Icon
- OGP
- ページ説明

### 7.6. SSRとの統合

発信者別Manifestへの参照は、可能な限りサーバーレンダリング時に生成する。

クライアント側のJavaScriptの実行後にのみManifestを差し替える構成には依存しない。

理由：

- 初期HTMLと対象発信者のManifestの整合性を維持する。
- ブラウザが正しいManifestを取得できるようにする。
- クライアント側のページ遷移によるManifestの不整合を防止する。
- JavaScriptの実行失敗による影響を抑制する。

Voidにおける具体的なHTML Headの生成方法は、インストール済みバージョンの公式ドキュメントを参照して決定する。

### 7.7. 発信者間のページ遷移

発信者Aから発信者Bへページ遷移する場合、以下の情報が正しく更新される必要がある。

- Manifest
- ページタイトル
- アプリアイコン
- インストール支援状態
- Service Worker登録の参照
- 通知購読対象

SPA形式のページ遷移だけではManifestやインストールプロンプトの状態を正しく切り替えられない場合がある。

技術検証の結果によっては、異なる発信者間の遷移に通常のドキュメントナビゲーションを使用する。

### 7.8. Manifestのキャッシュ

Manifestには発信者固有の情報が含まれる。

キャッシュする場合は以下を考慮する。

- 発信者単位のキャッシュキー
- プロフィール変更
- アイコン変更
- アプリケーション名変更
- 発信者の公開停止
- 発信者のアカウント削除

PoCではキャッシュによる影響を最小限にするため、再検証を要求するキャッシュ設定またはキャッシュを使用しない構成を推奨する。

本番環境のキャッシュ期間は技術検証後に確定する。

---

## 8. アプリケーションアイコン（Application Icons）

### 8.1. 基本方針

発信者ごとに異なるアプリアイコンを提供する。

### 8.2. アイコンの提供方式

以下の方式を検討する。

| 方式 | 優先度 |
|---|---|
| プロフィール画像から生成 | 第一候補 |
| 専用アイコンのアップロード | 将来的に検討 |
| デフォルトアイコンの自動生成 | フォールバック |
| イニシャルによるアイコン生成 | フォールバック候補 |

### 8.3. 画像サイズ

初期設計では以下のサイズを用意する。

| サイズ | 用途 |
|---|---|
| 180 × 180 | Apple Touch Icon候補 |
| 192 × 192 | 標準PWAアイコン |
| 512 × 512 | 高解像度PWAアイコン |
| 512 × 512 | Maskable Icon |

### 8.4. Maskable Icon

OSによるアイコン形状の変更に対応するため、Maskable Iconを提供する方式を検討する。

重要な画像要素がアイコンの安全領域からはみ出さないようにする。

通常のプロフィール画像をそのままMaskable Iconとして使用するのではなく、必要に応じて余白や背景を追加する。

### 8.5. アイコン生成方式

以下の技術を候補とする。

- Cloudflare R2
- Cloudflare Images
- Cloudflare Workersで利用可能な画像処理ライブラリ
- クライアント側での画像リサイズ
- 事前生成されたアイコン画像

初期段階では、必要なサイズの画像を事前に生成・保存する方式を優先的に検討する。

特定の画像処理ライブラリがCloudflare Workersで動作するとは限らないため、Node.js向けネイティブモジュールへの依存には注意する。

### 8.6. アイコン更新

発信者がアイコンを変更した場合、Manifestおよび関連画像の更新を行う。

ただし、インストール済みPWAのホーム画面アイコンが即時に更新されることは保証しない。

更新タイミングはOSおよびブラウザの仕様に依存する。

---

## 9. Service Worker

### 9.1. 基本方針

Service Workerは、以下の機能を担当する。

- プッシュ通知の受信
- 通知選択時の遷移処理
- アプリケーション更新管理
- 必要に応じたキャッシュ処理
- オフライン時のフォールバック

初期段階では、複雑なキャッシュ戦略よりも、発信者の識別と通知の正確性を優先する。

### 9.2. Manifest ScopeとService Worker Scope

Manifestの `scope` とService Workerの `scope` は異なる概念である。

| 項目 | 役割 |
|---|---|
| Manifest Scope | PWAとして扱われるナビゲーション範囲 |
| Service Worker Scope | Service Workerが制御対象とするクライアントのURL範囲 |

Manifest IDが異なることだけでは、Service Worker登録やプッシュ通知購読が自動的に分離されるとは限らない。

### 9.3. Service Workerの構成方式

#### 方式A：プラットフォーム共通Service Worker

```text
/sw.js
```

スコープ：

```text
/
```

メリット：

- 実装が比較的シンプル
- Service Workerの更新管理を統一できる
- コードの共有が容易

デメリット：

- 同一のService Worker登録で通知購読が共有される可能性がある
- 発信者別通知購読の関連付けが複雑になる
- キャッシュや通知クリック処理の分離に注意が必要

#### 方式B：発信者別Service Worker登録

```text
/u/publisher-a/sw.js
/u/publisher-b/sw.js
```

スコープ：

```text
/u/publisher-a/
/u/publisher-b/
```

メリット：

- 発信者ごとに登録を区別できる
- 発信者単位のPushManager管理が容易になる可能性がある
- 通知選択時の遷移先を限定しやすい

デメリット：

- Service Worker登録数が増加する
- ブラウザによる登録数やストレージ管理の影響を受ける
- アップデートや登録解除の管理が複雑になる可能性がある

#### 方式C：共通実装と発信者別登録の組み合わせ

Service Workerの実装コードを共有しつつ、発信者ごとに異なるスコープで登録する方式。

コードの重複を防ぎながら、登録単位を分離することを目指す。

### 9.4. 初期検証方針

方式Bまたは方式Cを第一候補とする。

ただし、実機検証前に正式採用を確定しない。

本プロジェクトでは、発信者ごとに独立した通知購読を提供することが重要であるため、実装の簡潔さだけで方式Aを選択しない。

### 9.5. Service Worker登録例

```typescript
const scope = `/u/${publisherId}/`;

const registration = await navigator.serviceWorker.register(
  `${scope}sw.js`,
  {
    scope,
  },
);
```

上記はブラウザ標準APIを使用した概念的な実装例である。

実際のスクリプトURL、登録タイミング、エラーハンドリングなどはPoCで確定する。

### 9.6. Service Workerの取得

Service Worker登録の取得には、対象発信者のスコープを明示する。

プラットフォーム全体を対象とする登録や、別の発信者の登録を誤って使用しない。

### 9.7. セキュアコンテキスト

Service Workerおよび関連するPWA機能には、原則としてHTTPSによる提供が必要となる。

ローカル開発では、ブラウザがセキュアコンテキストとして扱うlocalhostを利用できる。

スマートフォンから開発用PCのプライベートIPアドレスへHTTPでアクセスするだけでは、必要なPWA機能が利用できない可能性がある。

実機検証にはHTTPSでアクセスできる開発環境を使用する。

### 9.8. セキュリティ上の注意

Service Workerのスコープは、完全なセキュリティ境界ではない。

同一オリジンのCookie、ストレージ、ネットワーク通信などが、発信者ごとに自動的に隔離されるとは仮定しない。

認可およびデータアクセス制御は、必ずサーバー側でも実施する。

---

## 10. キャッシュ戦略（Cache Strategy）

### 10.1. 基本方針

self-sns-appでは、最新の投稿を正確に閲覧できることを優先する。

キャッシュによって削除済み投稿や古いプロフィール情報が不必要に表示されることを避ける。

### 10.2. リソース別キャッシュ方針案

| リソース | 初期方針 |
|---|---|
| HTML | Network Onlyまたは再検証 |
| 投稿データ | Network Only |
| プロフィールデータ | Network Onlyまたは再検証 |
| Manifest | 再検証 |
| Service Workerスクリプト | 更新を確認できる設定 |
| バージョン付きJS | Cache First候補 |
| バージョン付きCSS | Cache First候補 |
| 公開アイコン | バージョン付きキャッシュ候補 |
| 投稿画像 | 必要に応じて検討 |
| 認証関連レスポンス | キャッシュ禁止 |
| 管理画面 | キャッシュ禁止 |
| 通知購読関連API | キャッシュ禁止 |

### 10.3. キャッシュの名前空間

Cache APIを利用する場合は、キャッシュの用途、バージョンおよび必要に応じてPublisher IDを識別できる名称を使用する。

例：

```text
self-sns-app-static-v1
self-sns-app-publisher-01JEXAMPLEA-v1
```

異なる発信者のデータを混在させない。

共通の静的リソースについては、発信者ごとに重複保存する必要性を検討する。

### 10.4. キャッシュ削除

Service Workerの更新時に、アプリケーションが管理する不要なキャッシュを削除する。

同一オリジンに存在するすべてのキャッシュを無条件に削除してはならない。

### 10.5. オフライン閲覧との関係

投稿内容の永続的なオフラインキャッシュは、MVPの必須要件としない。

削除済み投稿との整合性、ストレージ使用量、データ保持期間などを定義したうえで導入する。

---

## 11. オフライン時の動作（Offline Behavior）

### 11.1. MVPにおける動作

ネットワーク接続が利用できない場合、可能な範囲で以下を提供する。

- オフライン状態の表示
- 通信エラーの説明
- 再試行用の操作
- ネットワーク復旧後の再取得

オフライン状態で取得できない投稿を、存在しない投稿として扱わない。

### 11.2. 将来的な拡張

以下は将来的な検討事項とする。

- 閲覧済み投稿のオフライン閲覧
- 画像のオフライン閲覧
- 発信者プロフィールのオフライン表示
- 投稿の下書き保存
- オフライン投稿の同期

バックグラウンド同期などのブラウザ依存機能を利用する場合は、対応状況を検証する。

---

## 12. インストール状態の判定（Installation Detection）

### 12.1. 判定対象

以下の状態を区別して管理する。

- 通常のブラウザから閲覧している
- PWAとして起動している
- ネイティブインストール処理を利用できる
- 手動インストールガイドが必要
- インストール機能が利用できない
- インストール状態を確定できない

### 12.2. Standalone Mode

PWAとして起動しているかどうかを判定するため、以下のAPIを利用する方式を検討する。

```typescript
const isStandalone =
  window.matchMedia("(display-mode: standalone)").matches ||
  (
    navigator as Navigator & {
      standalone?: boolean;
    }
  ).standalone === true;
```

この判定は、現在の起動モードを確認するためのものである。

端末上に同一PWAがすでにインストールされているかどうかを、通常のブラウザから完全に判定するものではない。

### 12.3. beforeinstallprompt

対応ブラウザでは、`beforeinstallprompt` イベントを利用してネイティブインストール画面を表示する。

基本的な処理：

1. `beforeinstallprompt` イベントを受信する。
2. 必要に応じてイベントを保持する。
3. ユーザーがインストールボタンを操作する。
4. 保持したイベントのインストール処理を呼び出す。
5. ユーザーの選択結果を取得する。
6. 使用済みイベントを破棄する。

以下の点に注意する。

- すべてのブラウザが対応しているわけではない。
- 対応ブラウザでもイベントの発火が保証されるわけではない。
- イベントを繰り返し利用できるとは限らない。
- 異なる発信者へのページ遷移後に、以前の発信者のイベントを使用しない。

### 12.4. Web Install API

新しいWeb Install APIおよび関連するHTMLのインストール機能についても検討する。

APIの利用可否は、実装時のブラウザ対応状況と公式仕様に基づいて判断する。

実験的または限定的な機能のみに依存する設計は採用しない。

### 12.5. インストール状態の限界

以下を完全に検出できるとは仮定しない。

- 端末上の全インストール済みPWA
- 他のブラウザからのインストール状態
- ホーム画面から削除されたタイミング
- 手動インストールの成功
- インストール済みPWAのホーム画面上の配置

ローカルストレージに保存された値のみを根拠として、PWAがインストール済みであると断定しない。

---

## 13. PWAインストール支援UI（Installation Experience）

### 13.1. 基本コンセプト

ユーザーにPWAの技術的な仕組みを理解させることを前提としない。

ユーザーから見た操作を、可能な限り以下に統一する。

**アプリに追加**

### 13.2. インストール支援フロー

```mermaid
flowchart TD
    A["発信者の公開ページ"] --> B{"PWAとして起動中？"}

    B -- Yes --> C["インストール案内を非表示"]
    B -- No --> D["アプリに追加ボタン"]

    D --> E{"ネイティブインストール処理が利用可能？"}

    E -- Yes --> F["ネイティブインストールUI"]
    E -- No --> G{"環境別ガイドを提供可能？"}

    G -- Yes --> H["OS・ブラウザ別操作ガイド"]
    G -- No --> I["一般的な案内・ブラウザ閲覧の継続"]

    F --> J["ユーザーによる選択"]
    H --> K["ユーザーによる手動操作"]

    J --> L["取得可能な結果を反映"]
    K --> M["完了を断定せずガイドを終了"]
```

### 13.3. 環境判定の優先順位

以下の順序で判断する。

1. 現在のPWA起動モード
2. 実際に利用可能なブラウザAPI
3. 保持しているインストールイベント
4. OSの推定
5. ブラウザの推定
6. 一般的なフォールバック

User-AgentによるOS・ブラウザ判定のみで、インストール可能性を決定しない。

### 13.4. UIコンポーネント案

| コンポーネント | 役割 |
|---|---|
| PWAInstallButton | インストール操作 |
| PWAInstallBanner | 閲覧を妨げないインストール案内 |
| PWAInstallDialog | 環境に応じた操作案内 |
| PWAInstallGuideIOS | iOS向け操作ガイド |
| PWAInstallGuideAndroid | Android向け操作ガイド |
| PWAInstallGuideDesktop | デスクトップ向け操作ガイド |
| PWAInstallGuideFallback | 判定不能時の案内 |
| PWAInstallStatus | インストール支援状態の表示 |

コンポーネント名は設計案であり、実装時にSvelteの設計規則に合わせて確定する。

### 13.5. インストールボタンの表示

発信者の公開ページ上に、インストール操作への分かりやすい導線を提供する。

インストールボタンの表示例：

- アプリに追加
- ホーム画面に追加
- この人のアプリを追加

最終的な文言はUI_UX.mdにて定義する。

### 13.6. インストールガイド

ネイティブインストールAPIが利用できない場合、OSやブラウザに応じた操作方法を案内する。

ガイドには必要に応じて以下を含める。

- 操作手順
- 操作対象のアイコン
- ブラウザメニューの位置
- スクリーンショット
- 図解
- アニメーション

実際のブラウザUIと異なる案内を表示しないように、ブラウザのバージョン変更に対応できる構造とする。

### 13.7. インストール案内のタイミング

以下を候補とする。

- ユーザーが明示的にインストールボタンを選択した場合
- 発信者ページへの再訪問時
- 一定数の投稿を閲覧した場合

初回アクセス直後の強制的なモーダル表示は採用しない。

自動的な案内の表示条件、再表示間隔などはUI_UX.mdで検討する。

### 13.8. インストール案内の拒否

ユーザーがインストール案内を閉じた場合は、その選択を尊重する。

一定期間内に同じ案内を繰り返し表示することを避ける。

ただし、ユーザーが自らインストールボタンを操作することは妨げない。

### 13.9. アクセシビリティ

インストール支援UIでは以下に配慮する。

- キーボード操作
- スクリーンリーダー
- 適切なフォーカス管理
- タッチ操作
- コントラスト
- 文字による代替説明
- prefers-reduced-motion

アニメーションのみで操作方法を伝えてはならない。

---

## 14. OS・ブラウザ別インストールガイド（Platform-specific Guides）

### 14.1. iOS / iPadOS — Safari

基本的な案内：

1. 対象の発信者の公開ページを開く。
2. Safariの共有メニューを開く。
3. 「ホーム画面に追加」を選択する。
4. 「Webアプリとして開く」などの設定が表示される場合は、必要に応じて有効にする。
5. 「追加」を選択する。
6. ホーム画面からアプリを起動する。

共有メニューの構成や設定項目の名称は、OSのバージョンによって異なる。

対象の操作項目が見つからない場合の案内も用意する。

### 14.2. iOS / iPadOS — Chrome

Chromeの対応バージョンでは、共有メニューを経由してホーム画面に追加できる場合がある。

基本的な案内：

1. 対象の発信者の公開ページを開く。
2. アドレスバー付近の共有ボタンを選択する。
3. 「ホーム画面に追加」を選択する。
4. 表示された案内に従って追加する。

Chromeから追加された項目が、対象環境で期待どおりのStandalone PWAとして起動し、Web Pushを利用できるかについては実機検証を行う。

該当項目が存在しない場合は、Safariを利用する方法をフォールバックとして案内する。

### 14.3. Android — Chrome

ネイティブインストールAPIが利用可能な場合は、その機能を優先する。

利用できない場合は、Chromeのメニューから「アプリをインストール」「ホーム画面に追加」などを選択する方法を案内する。

ホーム画面へのショートカット作成と、PWAとしてのインストールを区別する必要がある。

### 14.4. Windows — Chrome / Edge

以下の方法を案内候補とする。

- アプリ内インストールボタン
- アドレスバーのインストールアイコン
- ブラウザメニュー内のアプリインストール項目

対応環境では、アプリケーションランチャーやスタートメニューから起動できる。

### 14.5. macOS — Safari

対応するSafariでは、「Dockに追加」機能を案内する。

ネイティブのインストール処理をWebアプリ側から直接呼び出せるとは仮定しない。

### 14.6. macOS — Chrome

対応ブラウザAPIまたはChromeのインストールメニューを利用する。

### 14.7. アプリ内ブラウザ

SNSアプリなどに組み込まれたアプリ内ブラウザでは、PWAのインストール機能が制限される場合がある。

必要に応じて以下を案内する。

- 外部ブラウザで開く
- URLをコピーする
- 対応するブラウザからアクセスする

### 14.8. 判定不能時のフォールバック

OSやブラウザの判定に失敗した場合、特定の環境向け手順を断定して表示しない。

一般的な案内を提供し、通常のWebブラウザでの閲覧を継続できるようにする。

---

## 15. インストール支援モジュールの設計（Installation Module Architecture）

### 15.1. 基本方針

PWAインストール支援機能を、self-sns-app固有のビジネスロジックから可能な限り分離する。

将来的に他のWebアプリケーションでも再利用できる構造を目指す。

### 15.2. レイヤー構成

```mermaid
flowchart TD
    UI["UI Layer<br/>Svelte Components"]
    Adapter["Svelte Adapter Layer<br/>Reactive State / Lifecycle"]
    Core["Core Layer<br/>TypeScript"]
    Browser["Browser APIs"]

    UI --> Adapter
    Adapter --> Core
    Core --> Browser
```

| レイヤー | 責務 |
|---|---|
| Core Layer | 環境判定、イベント管理、インストール処理 |
| Svelte Adapter Layer | リアクティブ状態、ライフサイクル管理 |
| UI Layer | ボタン、バナー、操作ガイド |

### 15.3. Core Layer

可能な限りSvelte固有の実装に依存しないTypeScriptモジュールとする。

主な責務：

- OSの推定
- ブラウザの推定
- ブラウザAPIの機能検出
- Standalone Modeの判定
- インストールイベントの保持
- インストール処理
- インストール結果の管理

### 15.4. Svelte Adapter Layer

Svelte 5のリアクティビティおよびライフサイクルとCore Layerを統合する。

主な責務：

- インストール状態のリアクティブ管理
- イベントリスナーの登録・解除
- コンポーネント間の状態共有
- 発信者変更時の状態初期化
- SSRとクライアント環境の差異への対応

SSR中に `window` や `navigator` へ直接アクセスしない。

### 15.5. ディレクトリ構成案

```text
src/
└── lib/
    └── pwa/
        ├── core/
        │   ├── capabilities.ts
        │   ├── platform.ts
        │   ├── browser.ts
        │   ├── installation.ts
        │   └── types.ts
        │
        ├── adapters/
        │   └── svelte/
        │       └── installation.svelte.ts
        │
        └── components/
            ├── PWAInstallButton.svelte
            ├── PWAInstallBanner.svelte
            ├── PWAInstallDialog.svelte
            └── guides/
                ├── IOSGuide.svelte
                ├── AndroidGuide.svelte
                ├── DesktopGuide.svelte
                └── FallbackGuide.svelte
```

上記は設計案であり、Voidの実際のディレクトリ規則に従って調整する。

### 15.6. 既存OSSの参考利用

以下のライブラリを参考候補とする。

- pwa-install
- react-ios-pwa-prompt

React専用ライブラリについては、そのままSvelteへ導入することを前提とせず、UI設計や環境判定の参考とする。

コードを再利用する場合は、ライセンスおよび著作権表示の要件を確認する。

### 15.7. 将来的なOSS化

インストール支援機能が安定した段階で、独立したライブラリとして公開することを検討する。

想定される提供形式：

- TypeScript Core
- Svelte Adapter
- Svelte Components
- npmパッケージ
- コンポーネントの直接導入方式
- shadcn形式のRegistry

将来的にはReact、Vue、Vanilla JavaScriptへの展開も検討可能とする。

ただし、OSS化のための過剰な抽象化は初期開発では行わない。

---

## 16. Web Push通知（Web Push Notifications）

### 16.1. 基本方針

読者は、特定の発信者による新規投稿の通知を購読できる。

通知は発信者単位で管理する。

プラットフォーム全体の投稿をまとめて通知する機能は、初期設計では提供しない。

### 16.2. 通知関連技術

| 技術 | 役割 |
|---|---|
| Push API | ブラウザ側の通知購読 |
| Notifications API | 通知権限と通知表示 |
| Service Worker | バックグラウンドでの通知受信 |
| Web Push Protocol | プッシュメッセージの配送 |
| VAPID | アプリケーションサーバーの識別 |
| Cloudflare Workers | 通知配信処理 |
| Cloudflare D1 | 通知購読情報の保存 |
| Cloudflare Queues | 非同期通知配信の候補 |

### 16.3. 通知購読フロー

```mermaid
sequenceDiagram
    actor Reader
    participant App as Publisher PWA
    participant SW as Service Worker
    participant Push as Browser Push Service
    participant API as Void API
    participant DB as Cloudflare D1

    Reader->>App: 更新通知を有効にする
    App->>App: 通知機能の対応確認
    App->>Reader: 通知権限の要求
    Reader-->>App: 許可
    App->>SW: 対象の登録を取得
    SW->>Push: Push Subscriptionを作成
    Push-->>SW: Subscription情報
    SW-->>App: Subscription情報
    App->>API: Publisher IDと購読情報
    API->>API: 入力検証・登録処理
    API->>DB: 購読情報を保存
    API-->>App: 登録結果
```

### 16.4. 通知権限

通知権限は、ユーザーの明示的な操作を起点として要求する。

初回アクセス時に自動的な通知権限要求を行わない。

通知権限が拒否された場合、繰り返し許可を要求しない。

### 16.5. インストールと通知購読の分離

以下は異なる状態として管理する。

- PWAのインストール状態
- 通知権限
- Push Subscriptionの有無
- サーバー側の購読登録状態
- 購読対象の発信者

PWAがインストールされているだけで通知が購読されているとは判断しない。

### 16.6. iOS・iPadOSの制約

iOS・iPadOSでは、16.4からホーム画面に追加されたWebアプリに対するWeb Pushが提供されている。

通知権限の要求にはユーザーによる操作が必要となる。

通常のブラウザ閲覧状態と、ホーム画面から起動したWebアプリの状態を区別する。

対応していない状態では、必要に応じてPWAの追加方法を案内する。

### 16.7. 通知内容

通知には必要最小限の情報を含める。

例：

```json
{
  "version": 1,
  "eventId": "event-example-001",
  "type": "post.published",
  "publisherId": "01JEXAMPLEA",
  "postId": "post-example-001",
  "title": "Publisher A",
  "body": "新しい投稿が公開されました。",
  "url": "/u/01JEXAMPLEA/"
}
```

通知本文に投稿内容の一部を含めるかどうかは未決定とする。

ロック画面への表示やプライバシー上の影響を考慮する。

### 16.8. 通知対象イベント

| イベント | 初期方針 |
|---|---|
| 新規投稿 | 通知対象 |
| 投稿編集 | TBD |
| 投稿削除 | 原則通知しない案 |
| プロフィール変更 | 原則通知しない案 |
| アイコン変更 | 原則通知しない案 |
| サービスのお知らせ | TBD |
| おすすめ投稿 | 対象外 |
| エンゲージメント関連通知 | 対象外 |

新規投稿以外の通知については、プロダクト設計思想との整合性を確認する。

### 16.9. 通知の到達保証

Web Pushの配信は、以下の要因に影響される。

- OS
- ブラウザ
- 通知権限
- ネットワーク
- 省電力設定
- 外部Push Service
- 端末の状態

すべての通知の即時到達や完全な配送を保証しない。

---

## 17. 通知購読情報の管理（Push Subscription Management）

### 17.1. 基本方針

通知購読情報をCloudflare D1に保存する。

読者アカウントを要求せず、通知購読情報と発信者の関連付けによって管理する方式を検討する。

### 17.2. データ構造案

| フィールド | 用途 |
|---|---|
| id | 購読レコードの内部ID |
| publisher_id | 購読対象の発信者 |
| endpoint | Push Serviceの配信先 |
| p256dh | 暗号化用公開鍵 |
| auth | 暗号化用認証情報 |
| installation_id | 必要に応じたインストール識別子 |
| created_at | 登録日時 |
| updated_at | 更新日時 |
| last_success_at | 最終配信成功日時の候補 |
| revoked_at | 購読解除日時の候補 |

実際のテーブル構造、制約、インデックスはDATABASE.mdにて定義する。

### 17.3. 購読情報の一意性

同一の購読情報が複数の発信者に関連付けられる可能性を考慮する。

Service Worker登録方式によって、以下のデータモデルを比較する。

#### 方式A：発信者別購読レコード

発信者とPush Subscriptionを一つのレコードで管理する。

#### 方式B：購読情報と発信者の関連を分離

Push Subscription自体と、購読対象の発信者を別テーブルで管理する。

```mermaid
erDiagram
    PUSH_SUBSCRIPTIONS ||--o{ PUBLISHER_SUBSCRIPTIONS : subscribes
    PUBLISHERS ||--o{ PUBLISHER_SUBSCRIPTIONS : publishes
```

同一endpointが複数の発信者に関連付けられる場合、購読対象の関連のみを削除できる方式が必要になる。

最終的な採用方式はService WorkerのPoC結果に基づいて決定する。

### 17.4. 購読情報の重複防止

同一端末、同一ブラウザ、同一Service Worker登録、同一発信者などからの再登録によって、不要な重複レコードを生成しない。

実際の一意制約は採用するデータモデルに基づいて決定する。

### 17.5. 購読解除

読者が任意のタイミングで通知購読を解除できること。

購読解除時には以下を考慮する。

- サーバー側の購読情報または発信者との関連の解除
- ブラウザ側のPush Subscriptionの解除
- 他の発信者の購読状態への影響
- 複数インストールへの影響

同じPush Subscriptionを複数の発信者が利用している場合、一つの発信者の購読解除によって他の発信者の購読まで解除しない。

### 17.6. 匿名購読の管理権限

読者アカウントを要求しない場合でも、他者の購読情報を任意に変更・削除できてはならない。

購読解除や更新に必要な認可方式を設計する。

候補：

- 購読管理用のランダムトークン
- 端末に保存された管理情報
- サーバー側で検証可能な購読管理セッション

具体的な方式はARCHITECTURE.mdおよびDATABASE.mdにて定義する。

### 17.7. 無効な購読情報

Push Serviceから購読情報の無効化を示すレスポンスが返された場合、該当する購読情報を適切に無効化または削除する。

一時的な通信障害と、永続的に無効化された購読を区別する。

### 17.8. アプリケーションのアンインストール

PWAのアンインストールをWebアプリ側から常に検出できるとは限らない。

無効な購読情報のクリーンアップ処理を別途設ける。

---

## 18. 通知配信アーキテクチャ（Notification Delivery Architecture）

### 18.1. 基本構成案

```mermaid
flowchart TD
    Publisher["Publisher"] --> Action["Void Server Action"]

    Action --> Validation["Validation / Authorization"]
    Validation --> DB["Cloudflare D1"]

    DB --> Event["Post Published Event"]
    Event --> Realtime["Real-time Update"]
    Event --> Delivery["Notification Delivery"]

    Delivery --> Subscriptions["Subscription Lookup"]
    Subscriptions --> WebPush["Web Push Protocol"]
    WebPush --> PushService["Browser Push Service"]
    PushService --> SW["Service Worker"]
    SW --> Notification["OS Notification"]
```

### 18.2. 投稿保存と通知配信の分離

投稿の永続化と通知配信を異なる責務として扱う。

通知配信が失敗したことによって、正常に保存された投稿を誤って削除しない。

投稿が正常に保存されていない状態で、投稿公開通知を送信しない。

### 18.3. 非同期配信

通知購読者が増加した場合に備え、通知配信処理を非同期化できる構造を検討する。

候補：

- Cloudflare Queues
- Workers上の非同期処理
- D1を利用したOutbox方式

Cloudflare Queuesの正式採用については、配信規模、再試行、永続性、コストなどを考慮して決定する。

単純なバックグラウンド処理だけでは、永続的な配信キューと同等の配送保証を得られない場合がある。

### 18.4. 配信失敗への対応

| エラーの種類 | 対応方針 |
|---|---|
| 無効な購読 | 無効化または削除 |
| 一時的な通信障害 | 再試行を検討 |
| レート制限 | 待機後の再試行を検討 |
| 認証エラー | 設定確認・運用者への通知 |
| 不正なペイロード | 再試行せず原因調査 |

具体的なHTTPステータスの扱いはWeb Push Protocolおよび各Push Serviceの仕様に従う。

### 18.5. 重複通知の防止

投稿公開イベントごとに一意なイベントIDを付与する方式を検討する。

再試行やキューの再配信による重複通知を可能な限り防止する。

ただし、外部Push Serviceを含む分散システムにおいて、完全なExactly Once配送を保証しない。

### 18.6. VAPID

VAPIDを利用してアプリケーションサーバーを識別する方式を第一候補とする。

初期段階では、プラットフォーム全体で共通のVAPID鍵を管理する方式を検討する。

VAPID鍵を発信者単位に分離する必要性は、PoCの結果を踏まえて判断する。

### 18.7. 秘密鍵の管理

VAPID秘密鍵はCloudflare WorkersのSecretsなど、安全なサーバー側の設定領域で管理する。

以下の場所に秘密鍵を保存しない。

- Gitリポジトリ
- クライアント側JavaScript
- Manifest
- Service Workerの公開スクリプト
- README.md
- 公開ログ

VAPID公開鍵と秘密鍵を明確に区別する。

鍵の変更によって既存の通知購読に影響が発生する可能性があるため、鍵の更新手順を別途定義する。

### 18.8. Workersとの互換性

Web Pushライブラリを採用する場合は、Cloudflare Workers上で動作することを確認する。

Node.js向けライブラリが利用する暗号化API、HTTPクライアント、ネイティブモジュールなどに注意する。

必要に応じて以下を検討する。

- Web Crypto API
- Fetch API
- Workers対応のWeb Pushライブラリ
- CloudflareのNode.js互換機能

暗号化処理やWeb Push Protocolを独自仕様で実装しない。

---

## 19. 通知選択時の遷移（Notification Routing）

### 19.1. 基本方針

通知を選択した場合、通知対象となった発信者の公開ページまたは投稿詳細ページを表示する。

別の発信者のPWAを意図せず起動しないようにする。

### 19.2. 遷移先の例

```text
/u/{publisherId}/
```

または：

```text
/u/{publisherId}/posts/{postId}
```

投稿詳細ページが未実装の場合は、発信者の公開ページを利用する。

### 19.3. 既存ウィンドウの利用

Service Workerの `notificationclick` イベントにおいて、以下の処理を検討する。

1. 通知を閉じる。
2. 通知対象の発信者を確認する。
3. 遷移先URLを検証する。
4. 対象発信者の既存クライアントを検索する。
5. 適切なクライアントが存在する場合はフォーカスする。
6. 必要に応じて対象ページへ遷移する。
7. 存在しない場合は新規ウィンドウを開く。

`clients.matchAll()` や `clients.openWindow()` などの標準APIを利用する方式を検討する。

### 19.4. OSによる挙動の違い

通知選択時に必ず特定のインストール済みPWAウィンドウが起動されるとは限らない。

OSやブラウザが制御するウィンドウ選択の挙動について、実機による検証を行う。

最低限、対象の発信者の正しいページへ遷移できることを確認する。

### 19.5. URLの安全性

通知ペイロードに含まれるURLを無条件に使用しない。

以下を検証する。

- 同一オリジンであること
- 許可されたURL構造であること
- 通知対象のPublisher IDと一致すること
- 不正なスキームや外部URLではないこと

通知クリック処理をオープンリダイレクトの原因としない。

---

## 20. リアルタイム通信との連携（Real-time Integration）

### 20.1. 責務の分離

リアルタイム更新とWeb Push通知は、異なる役割を持つ。

| 機能 | 用途 |
|---|---|
| リアルタイム更新 | 閲覧中のページに新規投稿を反映 |
| Web Push | アプリを閲覧していない場合などに更新を通知 |

Web Pushをリアルタイムデータ同期の唯一の仕組みとして利用しない。

### 20.2. リアルタイム通信方式

以下を候補とする。

- WebSocket
- Cloudflare Durable Objects
- Server-Sent Events
- Polling

具体的な方式はARCHITECTURE.mdにて検討する。

### 20.3. アプリケーションの復帰

PWAがバックグラウンドから復帰した際は、必要に応じて最新の投稿情報を再取得する。

通知の受信有無だけを根拠として、投稿の最新性を判断しない。

### 20.4. 重複表示の防止

リアルタイム通信と通常のデータ取得によって同じ投稿が取得された場合、投稿IDを基準として重複表示を防止する。

---

## 21. PWAアップデート（Application Update Strategy）

### 21.1. 基本方針

アプリケーションの更新後、インストール済みPWAが可能な限り最新の状態で動作するようにする。

### 21.2. 更新対象

- JavaScript
- CSS
- Service Worker
- Manifest
- アプリケーションアイコン
- UIコンポーネント
- 通知処理
- キャッシュ設定

### 21.3. Service Workerのライフサイクル

以下の状態を考慮する。

- Installing
- Installed
- Waiting
- Activating
- Activated
- Redundant

古いService Workerと新しいアプリケーションコードの互換性を考慮する。

### 21.4. 更新の適用

Service Workerの更新を即時適用するか、次回起動時に適用するかについて検討する。

`skipWaiting()` や `clients.claim()` を無条件に使用せず、実行中のページとの整合性を確認する。

### 21.5. 更新通知

アプリケーションの更新によってユーザー操作が必要となる場合は、必要最小限の更新案内を表示する。

過剰な更新通知は行わない。

### 21.6. Manifestの更新に関する制約

インストール済みPWAの名称、アイコン、起動URLなどの更新タイミングは、OSおよびブラウザの仕様に依存する。

即時反映を保証しない。

Manifest IDは原則として維持する。

---

## 22. セキュリティとプライバシー（Security and Privacy）

### 22.1. ユーザー間の分離

以下の情報が異なる発信者間で意図せず混在しないようにする。

- 投稿
- プロフィール
- Manifest
- アイコン
- 通知購読
- 通知配信対象
- キャッシュ
- 通知クリック時の遷移先

### 22.2. サーバー側の入力検証

以下のデータをサーバー側で検証する。

- Publisher ID
- Post ID
- Manifest設定
- アプリケーション名
- アイコンURL
- Push Subscription
- 通知購読管理情報

ブラウザから送信されたデータを信頼済みとして扱わない。

### 22.3. Push Endpointの安全性

通知購読時に受け取るendpointは、外部HTTPリクエストの送信先として使用される。

悪意あるendpointによって、サーバーが意図しないURLへアクセスする問題を防止する。

以下を考慮する。

- HTTPSの要求
- URLの形式検証
- 許可するPush Serviceの管理
- リダイレクトの制限
- 内部ネットワークや不正な宛先へのアクセス防止
- SSRF対策
- リクエストのタイムアウト

特定のPush Serviceのみを許可する方式を採用する場合は、主要ブラウザの互換性やサービス側の変更も考慮する。

### 22.4. 購読情報の保護

Push Endpointや関連する暗号化情報を公開APIのレスポンスに含めない。

ログへの不用意な出力を防止する。

購読情報を、通知配信以外の目的で利用しない。

### 22.5. レートリミット

以下の操作に対して、必要に応じたレートリミットを設ける。

- Manifest取得
- アイコン生成
- 通知購読登録
- 通知購読解除
- 投稿作成
- 通知配信

一般的な閲覧を不必要に制限しないようにする。

### 22.6. 発信者による設定の制限

発信者が任意のService WorkerコードやJavaScriptを登録できる機能は提供しない。

Manifestの各項目についても、必要な範囲のみカスタマイズを許可する。

### 22.7. アカウント削除・公開停止

発信者のアカウント削除または公開停止時には、以下を考慮する。

- 公開ページへのアクセス停止
- Manifestへのアクセス
- アイコンへのアクセス
- 通知配信停止
- 通知購読情報の削除または無効化
- サーバー側キャッシュの無効化
- 保存済みメディアの取り扱い

端末にインストール済みのPWAを、サーバー側から強制的にアンインストールできるとは仮定しない。

また、オフライン状態の端末に保存されたコンテンツを、サーバー側から即時削除できるとは限らない。

---

## 23. ブラウザ互換性（Browser Compatibility）

### 23.1. 主要検証対象

以下の表は検証計画であり、self-sns-appにおける動作保証を示すものではない。

| OS | ブラウザ | インストール方式の候補 | 検証状態 |
|---|---|---|---|
| iOS | Safari | 共有メニュー | UNVALIDATED |
| iOS | Chrome | 共有メニュー | UNVALIDATED |
| iPadOS | Safari | 共有メニュー | UNVALIDATED |
| iPadOS | Chrome | 共有メニュー | UNVALIDATED |
| Android | Chrome | ネイティブAPI・メニュー | UNVALIDATED |
| Windows | Chrome | ネイティブAPI・メニュー | UNVALIDATED |
| Windows | Edge | ネイティブAPI・メニュー | UNVALIDATED |
| macOS | Safari | Dockに追加 | UNVALIDATED |
| macOS | Chrome | ネイティブAPI・メニュー | UNVALIDATED |

### 23.2. 主要機能の対応方針

| 機能 | Chromium系 | iOS / iPadOS | macOS Safari |
|---|---|---|---|
| Web App Manifest | 対応環境で利用 | 対応環境で利用 | 対応環境で利用 |
| Service Worker | 対応環境で利用 | 対応環境で利用 | 対応環境で利用 |
| beforeinstallprompt | 利用可能な場合に使用 | 依存しない | 依存しない |
| 手動インストールガイド | 提供 | 提供 | 提供 |
| Web Push | 対応環境で利用 | ホーム画面Webアプリを前提に検証 | 対応環境で利用 |
| 複数の発信者別PWA | 実機検証 | 実機検証 | 実機検証 |

### 23.3. 最低対応バージョン

正式な最低対応バージョンは未決定とする。

iOS・iPadOSについては、ホーム画面Webアプリ向けWeb Pushが導入された16.4以降を技術的な検討範囲とする。

ただし、一般公開時にどのバージョンまでサポートするかは、セキュリティ、検証可能な端末、利用状況などを考慮して決定する。

### 23.4. 対応していない環境

PWA関連機能が利用できない場合でも、可能な限り以下を提供する。

- 発信者プロフィールの閲覧
- 投稿の閲覧
- 過去の投稿の閲覧
- URLによるページ共有

対応していない機能を利用可能であるかのように表示しない。

---

## 24. Voidとの統合（Void Integration）

### 24.1. 基本方針

PWA関連機能をVoidのアーキテクチャに統合する。

別のフルスタックフレームワークへの置き換えは行わない。

### 24.2. 実装時の参照資料

実装前に、以下の資料を参照する。

```text
node_modules/void/docs/
```

特に以下の領域を確認する。

- Pages Routing
- Server Routing
- HTML Headの管理
- Server Loaders
- Server Actions
- Static Assets
- Cloudflare Workers
- Environment Variables
- Secrets
- Cloudflareリソースの設定

実際のファイル名およびAPIについては、インストール済みバージョンのドキュメントを確認する。

### 24.3. サーバー側の責務

- 発信者情報の取得
- Dynamic Manifestの生成
- Manifest用レスポンスの生成
- Service Workerスクリプトの提供
- アイコンの提供
- 通知購読API
- 通知購読解除API
- 通知配信処理
- 入力検証
- 認証・認可

### 24.4. クライアント側の責務

- PWA関連APIの機能検出
- Service Worker登録
- インストール支援UI
- Standalone Modeの判定
- 通知権限の要求
- Push Subscriptionの作成
- 通知購読状態の表示
- リアルタイムUI更新

### 24.5. Cloudflare WorkersとService Workerの区別

Cloudflare Workersは、サーバー側でアプリケーションを実行する環境である。

Service Workerは、ブラウザ側で動作するWeb APIの仕組みである。

両者は異なる実行環境であり、同一のAPIやライフサイクルを持つものではない。

### 24.6. 依存ライブラリの導入

PWA関連ライブラリを導入する前に、VoidおよびVite+のビルド処理との互換性を確認する。

既存のVite設定を無断で置き換えない。

Service Workerの生成方式や静的ファイルの配信方法については、PoCを通じて確定する。

---

## 25. 技術検証（Proof of Concept）

### 25.1. 検証の目的

本プロジェクトの根幹であるユーザー別PWAが、想定する環境で実現可能かを、本格的なアプリケーション実装前に確認する。

### 25.2. 検証用ブランチ案

```text
experiment/user-specific-pwa
```

または、学習を兼ねる場合：

```text
learning/user-specific-pwa
```

ブランチ名の最終決定はプロジェクトのGit運用方針に従う。

### 25.3. 検証用発信者

認証機能や本格的なデータベース設計に依存せず、固定された2名の仮想発信者を利用する。

| 項目 | Publisher A | Publisher B |
|---|---|---|
| ID | publisher-a | publisher-b |
| アプリ名 | Publisher A | Publisher B |
| アイコン | アイコンA | アイコンB |
| 公開ページ | `/u/publisher-a/` | `/u/publisher-b/` |
| Manifest | Manifest A | Manifest B |
| Scope | Scope A | Scope B |

### 25.4. PoC-Phase 1：Dynamic Manifest

関連要件：

- POC-001
- POC-002
- POC-003
- POC-004
- POC-005
- POC-012

実施内容：

- 2名の仮想発信者ページを作成する。
- 発信者ごとにManifestを提供する。
- 異なるManifest IDを設定する。
- 異なる名称とアイコンを設定する。
- 正しいManifestを初期HTMLから参照する。
- Manifestのレスポンスヘッダーを確認する。

完了条件：

各発信者ページが、それぞれのManifestを取得できること。

### 25.5. PoC-Phase 2：Service Worker

関連要件：

- POC-006
- POC-012

実施内容：

- 発信者別Service Worker登録を検証する。
- Service Workerのスコープを確認する。
- 同一オリジンにおける複数登録を確認する。
- 異なる発信者間のページ遷移を確認する。
- 共通Service Worker方式との比較を行う。

完了条件：

各発信者ページにおいて、意図したService Worker登録を取得できること。

### 25.6. PoC-Phase 3：複数PWAのインストール

関連要件：

- POC-001
- POC-007
- POC-008

実施内容：

- Publisher AのPWAをインストールする。
- Publisher BのPWAをインストールする。
- 両方のアイコンが存在することを確認する。
- それぞれを独立して起動する。
- 起動先URLを確認する。
- Standalone Modeを確認する。
- 一方を削除した際のもう一方への影響を確認する。

完了条件：

主要検証対象の対応環境で、2名の発信者のPWAを独立して追加・起動できること。

### 25.7. PoC-Phase 4：インストール支援UI

関連要件：

- POC-011

実施内容：

- インストールボタンを作成する。
- ネイティブインストール処理を検証する。
- iOS向けの操作ガイドを作成する。
- Android向けの操作ガイドを作成する。
- デスクトップ向けの操作ガイドを作成する。
- Standalone Modeで案内が非表示になることを確認する。
- 発信者変更時の状態管理を確認する。

完了条件：

ユーザーが対象の環境に応じたインストール操作へ進めること。

### 25.8. PoC-Phase 5：通知購読

関連要件：

- POC-009

実施内容：

- 通知権限を要求する。
- Publisher Aの通知を購読する。
- Publisher Bの通知を購読する。
- Service Worker登録と購読情報の関係を確認する。
- endpointが共有される場合と分離される場合を確認する。
- 購読解除による他の発信者への影響を確認する。

完了条件：

発信者ごとの通知購読状態を正しく管理できること。

### 25.9. PoC-Phase 6：Web Push配信

関連要件：

- POC-010
- POC-014

実施内容：

- Cloudflare Workersからテスト通知を配信する。
- Publisher Aの購読者にのみ通知を送信する。
- Publisher Bの購読者にのみ通知を送信する。
- アプリが閉じている状態で通知を受信する。
- 通知を選択して対象ページへ遷移する。
- 無効な購読情報を処理する。

完了条件：

主要な対応環境において、対象の発信者の通知を受信し、正しいページへ遷移できること。

### 25.10. PoC-Phase 7：リアルタイム更新

関連要件：

- POC-013

実施内容：

- 仮想投稿イベントを発生させる。
- 閲覧中の対象発信者ページへ更新を反映する。
- 別の発信者ページへの混入がないことを確認する。
- 通信切断後の再取得を確認する。
- 重複表示を確認する。

完了条件：

手動更新なしで、対象発信者の新規投稿を取得できること。

### 25.11. Go / No-Go判定

以下を満たす場合、本格的なアプリケーション実装へ進むことを推奨する。

- 同一端末に異なる発信者のPWAを追加できる。
- 各PWAが対象の発信者のページを起動できる。
- 発信者ごとのアイコンと名称を提供できる。
- 通知購読を発信者単位で管理できる。
- 通知が異なる発信者に誤配信されない。
- 通知から正しい発信者のページへ遷移できる。
- PWA機能を利用できない環境でも通常の閲覧が可能である。

重要な要件を満たせない場合は、現在の技術方式を見直す。

要件そのものを変更する必要がある場合は、開発者の承認を得る。

---

## 26. テスト戦略（Testing Strategy）

### 26.1. ユニットテスト

主な対象：

- Manifest生成処理
- Manifest ID生成処理
- URL生成処理
- スコープ判定
- ブラウザAPIの機能検出
- インストール状態管理
- Push Subscriptionの検証
- 通知ペイロードの生成
- 通知遷移先の検証

### 26.2. 結合テスト

主な対象：

- VoidとDynamic Manifestの統合
- 公開ページとManifestの関連付け
- Service Workerスクリプトの配信
- 通知購読APIとD1
- 購読解除APIとD1
- 投稿公開処理と通知配信処理
- 発信者間のデータ分離

### 26.3. E2Eテスト

主な対象：

- 発信者別公開ページへのアクセス
- Manifestの取得
- インストール支援UI
- 通知購読UI
- リアルタイム投稿更新
- エラー状態
- オフライン状態
- 発信者間のページ遷移

Playwrightなどを候補とする。

OSのホーム画面への追加や、実際のOS通知など、自動テストのみで検証できない機能については実機テストを行う。

### 26.4. 実機テスト

| テストID | 検証内容 |
|---|---|
| PWA-T001 | Manifestが正常に取得できる |
| PWA-T002 | 異なるManifest IDを識別できる |
| PWA-T003 | 発信者別アプリ名が表示される |
| PWA-T004 | 発信者別アイコンが表示される |
| PWA-T005 | 2名の発信者のPWAを同時に追加できる |
| PWA-T006 | 各PWAから正しいページを起動できる |
| PWA-T007 | Service Workerのスコープが正しい |
| PWA-T008 | Standalone Modeを判定できる |
| PWA-T009 | ネイティブインストール処理が動作する |
| PWA-T010 | 手動インストールガイドが適切である |
| PWA-T011 | 通知権限を要求できる |
| PWA-T012 | 通知権限の拒否を適切に処理できる |
| PWA-T013 | 発信者Aの通知を購読できる |
| PWA-T014 | 発信者Bの通知を購読できる |
| PWA-T015 | 通知が別の発信者に誤配信されない |
| PWA-T016 | アプリを閉じた状態で通知を受信できる |
| PWA-T017 | 通知から正しいページへ遷移できる |
| PWA-T018 | 一方の購読解除が他方に影響しない |
| PWA-T019 | PWAの更新後も正常に起動できる |
| PWA-T020 | ネットワーク切断時に適切に処理される |
| PWA-T021 | ネットワーク復旧後に最新情報を取得できる |
| PWA-T022 | 発信者の名称変更後も正しく起動できる |
| PWA-T023 | アイコン変更時の挙動を確認できる |
| PWA-T024 | 一方のPWA削除が他方へ与える影響を確認できる |
| PWA-T025 | 公開停止後に新規通知が配信されない |
| PWA-T026 | 発信者間のページ遷移後もManifestが正しい |
| PWA-T027 | 通知購読情報を不正に変更できない |
| PWA-T028 | 対応していない環境でも投稿を閲覧できる |

### 26.5. 検証結果の記録

各テストについて以下を記録する。

| 項目 | 内容 |
|---|---|
| Test ID | テスト識別子 |
| Date | 検証日 |
| Device | 端末名 |
| OS | OS名・バージョン |
| Browser | ブラウザ名・バージョン |
| Commit | 検証対象のコミットSHA |
| Environment | 検証環境 |
| Result | PASS / FAIL / BLOCKED / NOT TESTED |
| Evidence | スクリーンショット・ログなど |
| Notes | 制約・問題・対応案 |

実施していないテストをPASSとして記録しない。

---

## 27. 技術的制約（Technical Limitations）

以下の項目について、すべてのOSおよびブラウザで実現可能であるとは仮定しない。

| ID | 技術的制約 |
|---|---|
| PWA-TL-001 | ユーザー操作なしでのPWAインストール |
| PWA-TL-002 | OSのホーム画面への強制追加 |
| PWA-TL-003 | 端末上の全インストール済みPWAの取得 |
| PWA-TL-004 | 手動インストール状態の完全な検出 |
| PWA-TL-005 | 全ブラウザでのbeforeinstallpromptの利用 |
| PWA-TL-006 | ブラウザの共有メニューの直接制御 |
| PWA-TL-007 | アンインストールの即時検出 |
| PWA-TL-008 | 通知権限の強制変更 |
| PWA-TL-009 | プッシュ通知の完全な配送保証 |
| PWA-TL-010 | インストール済みアイコンの即時更新 |
| PWA-TL-011 | インストール済みアプリ名の即時更新 |
| PWA-TL-012 | Service Workerの常時バックグラウンド実行 |
| PWA-TL-013 | OSによるストレージ管理の完全な制御 |
| PWA-TL-014 | オフライン端末のキャッシュの即時削除 |
| PWA-TL-015 | 同一オリジン内の完全なセキュリティ分離 |
| PWA-TL-016 | 全環境での特定PWAウィンドウの確実な起動 |

ブラウザの制約を回避するために、非公開API、不安定なハック、OSのセキュリティ制限を無効化する方式などを使用しない。

---

## 28. 将来的な拡張（Future Enhancements）

| ID | 機能 | 状態 |
|---|---|---|
| PWA-FE-001 | インストール支援ライブラリのOSS化 | PROPOSED |
| PWA-FE-002 | React Adapter | DEFERRED |
| PWA-FE-003 | Vue Adapter | DEFERRED |
| PWA-FE-004 | Vanilla JavaScript Adapter | DEFERRED |
| PWA-FE-005 | shadcn形式のRegistry | PROPOSED |
| PWA-FE-006 | 多言語インストールガイド | PROPOSED |
| PWA-FE-007 | アニメーション付き操作ガイド | PROPOSED |
| PWA-FE-008 | カスタムPWAテーマ | PROPOSED |
| PWA-FE-009 | カスタムドメイン | PROPOSED |
| PWA-FE-010 | オフライン閲覧 | PROPOSED |
| PWA-FE-011 | App Shortcuts | PROPOSED |
| PWA-FE-012 | Web Install APIの活用 | PROPOSED |
| PWA-FE-013 | HTML install要素の活用 | PROPOSED |

これらは初期リリースの確定要件ではない。

---

## 29. 未決定事項（Open Questions）

| ID | 検討事項 | 関連要件 | 状態 |
|---|---|---|---|
| PWA-OQ-001 | 公開ページのURL構造 | OQ-004 | TBD |
| PWA-OQ-002 | Manifestの最終的な生成方式 | OQ-014 | TBD |
| PWA-OQ-003 | Service Workerの分離方式 | OQ-013 | TBD |
| PWA-OQ-004 | Manifestのキャッシュ期間 | OQ-014 | TBD |
| PWA-OQ-005 | アイコン生成ライブラリ | OQ-015 | TBD |
| PWA-OQ-006 | アイコン保存方式 | OQ-015 | TBD |
| PWA-OQ-007 | 通知購読データモデル | FR-050 | TBD |
| PWA-OQ-008 | 匿名購読の管理権限 | FR-052 | TBD |
| PWA-OQ-009 | VAPID鍵の管理単位 | OQ-012 | TBD |
| PWA-OQ-010 | Web Pushライブラリ | OQ-012 | TBD |
| PWA-OQ-011 | 通知配信の非同期処理方式 | OQ-012 | TBD |
| PWA-OQ-012 | 投稿編集時の通知 | OQ-009 | TBD |
| PWA-OQ-013 | 通知本文の公開範囲 | FR-051 | TBD |
| PWA-OQ-014 | オフラインキャッシュ戦略 | OQ-016 | TBD |
| PWA-OQ-015 | Service Worker更新方式 | FR-037 | TBD |
| PWA-OQ-016 | 対応OSの最低バージョン | OQ-029 | TBD |
| PWA-OQ-017 | 対応ブラウザの最低バージョン | OQ-029 | TBD |
| PWA-OQ-018 | インストール案内の自動表示条件 | FR-035 | TBD |
| PWA-OQ-019 | インストール案内の再表示間隔 | FR-035 | TBD |
| PWA-OQ-020 | 既存PWAライブラリの採用 | FR-035 | TBD |
| PWA-OQ-021 | Web Install APIの採用 | FR-035 | TBD |
| PWA-OQ-022 | HTML install要素の採用 | FR-035 | TBD |
| PWA-OQ-023 | サブドメイン方式の必要性 | FR-030 | TBD |
| PWA-OQ-024 | 発信者削除時の購読情報保持期間 | OQ-023 | TBD |
| PWA-OQ-025 | OSS化の範囲・ライセンス | FE-011 | TBD |
| PWA-OQ-026 | 独自ドメイン | OQ-032 | TBD |

未決定事項はAIエージェントが独断で確定しない。

実装に必要な場合は、選択肢、技術的根拠、メリット、デメリット、推奨案を開発者へ提示する。

---

## 30. 技術資料（References）

### Web App Manifest

- [W3C — Web Application Manifest](https://www.w3.org/TR/appmanifest/)
- [MDN — Web App Manifest](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest)
- [MDN — Manifest ID](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/id)
- [MDN — Manifest Scope](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/scope)
- [MDN — Start URL](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/start_url)
- [Chrome for Developers — Uniquely identifying PWAs with the web app manifest id property](https://developer.chrome.com/docs/capabilities/pwa-manifest-id)

### Installation

- [MDN — Making PWAs installable](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable)
- [MDN — Trigger installation from your app UI](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/How_to/Trigger_install_prompt)
- [MDN — beforeinstallprompt](https://developer.mozilla.org/en-US/docs/Web/API/Window/beforeinstallprompt_event)
- [MDN — Navigator.install()](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/install)
- [MDN — HTML install element](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/install)
- [Chrome for Developers — Installing web applications](https://developer.chrome.com/docs/modern-web-guidance/guides/pwa/install-web-app)
- [web.dev — Installation](https://web.dev/learn/pwa/installation)

### Service Worker

- [MDN — Service Worker API](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API)
- [MDN — Using Service Workers](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers)
- [MDN — ServiceWorkerContainer.register()](https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerContainer/register)
- [MDN — Cache API](https://developer.mozilla.org/en-US/docs/Web/API/Cache)

### Push Notifications

- [MDN — Push API](https://developer.mozilla.org/en-US/docs/Web/API/Push_API)
- [MDN — Notifications API](https://developer.mozilla.org/en-US/docs/Web/API/Notifications_API)
- [MDN — PushManager.getSubscription()](https://developer.mozilla.org/en-US/docs/Web/API/PushManager/getSubscription)
- [WebKit — Web Push for Web Apps on iOS and iPadOS](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/)
- [RFC 8030 — Generic Event Delivery Using HTTP Push](https://www.rfc-editor.org/rfc/rfc8030)
- [RFC 8291 — Message Encryption for Web Push](https://www.rfc-editor.org/rfc/rfc8291)
- [RFC 8292 — VAPID](https://www.rfc-editor.org/rfc/rfc8292)

### Cloudflare

- [Cloudflare Workers](https://developers.cloudflare.com/workers/)
- [Cloudflare D1](https://developers.cloudflare.com/d1/)
- [Cloudflare R2](https://developers.cloudflare.com/r2/)
- [Cloudflare Queues](https://developers.cloudflare.com/queues/)
- [Cloudflare Durable Objects](https://developers.cloudflare.com/durable-objects/)
- [Cloudflare Workers — Web Crypto](https://developers.cloudflare.com/workers/runtime-apis/web-crypto/)
- [Cloudflare Workers — Secrets](https://developers.cloudflare.com/workers/configuration/secrets/)

### Framework

- [Void](https://void.cloud/)
- [Void Quickstart](https://void.cloud/guide/quickstart)
- [Svelte](https://svelte.dev/)

### Reference Projects

- [pwa-install](https://github.com/khmyznikov/pwa-install)
- [react-ios-pwa-prompt](https://github.com/chrisdancee/react-ios-pwa-prompt)

技術資料の内容や対応ブラウザは将来的に変更される可能性がある。

実装時には対象技術の最新仕様およびインストール済みライブラリのバージョンを確認する。

---

## 31. 関連ドキュメント（Related Documents）

| ドキュメント | 役割 |
|---|---|
| [AGENTS.md](../AGENTS.md) | AIエージェント向け開発指示 |
| [README.md](../README.md) | プロジェクト概要 |
| [REQUIREMENTS.md](./REQUIREMENTS.md) | 要件定義書 |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | システム設計書 |
| [DATABASE.md](./DATABASE.md) | データベース設計書 |
| [UI_UX.md](./UI_UX.md) | UI・UX設計書 |
| [ROADMAP.md](./ROADMAP.md) | 開発計画書 |

---

## 32. 改訂履歴（Revision History）

| Version | Date | Description |
|---|---|---|
| 0.1.0 | 2026-12-13 | PWA技術仕様書の初版作成 |

---

**Install the Person.**

**Follow people, not feeds.**

**Your words. Your space. Your app.**
