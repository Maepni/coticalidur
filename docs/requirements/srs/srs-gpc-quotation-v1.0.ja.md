# ソフトウェア要求仕様書（SRS）

プロジェクト: GPC Product Quotation System
バージョン: 1.0
日付: 2026-03-02
作成者: Requirements Analyst AI

## 1. はじめに

### 1.1 目的
既存のGPC商品管理システムに統合される見積機能の機能要件・非機能要件を定義する。

### 1.2 スコープ
対象:
- 既存テーブル（`Categorias`、`Subcategorias`、`Productos`）を利用したマルチテナント見積フロー
- デスクトップ/モバイル対応UI
- 見積PDF生成
- `wa.me` を利用したWhatsApp共有
- 企業ごとの追加カラム（Neon DBスキーマ変更 + コード変更）

対象外（v1）:
- WhatsApp Business APIによる自動送信
- ノーコードでの動的カラム管理画面

### 1.3 定義
- テナント: GPC内の企業アカウント
- 有効なオファー: `oferta > 0` かつ `oferta < precio`
- 最終価格: 有効オファーがあれば `oferta`、なければ `precio`

## 2. システム概要

### 2.1 既存商品データモデル
- Categorias(id, nombre, es_ninguna, fecha_creacion)
- Subcategorias(id, categoria_id, nombre, es_ninguna, fecha_creacion)
- Productos(id, codigo, nombre, categoria_id, subcategoria_id, precio, oferta, stock, marca, modelo, image_url, cloudinary_public_id, descripcion, fecha_creacion, fecha_actualizacion)

### 2.2 対象ユーザー
- 見積を作成する営業/運用担当
- 商品管理と見積送付を行う企業管理者

### 2.3 対応プラットフォーム
- Web（デスクトップ）
- Web（モバイル）

## 3. 機能要件
- FR-001 テナントコンテキスト選択
- FR-002 商品検索/フィルタと見積追加
- FR-003 最終価格ルールとオファー表示
- FR-004 在庫0表示ルール
- FR-005 数量編集（在庫超過を含む）
- FR-006 見積保存と番号採番
- FR-007 PDF生成
- FR-008 WhatsApp共有フロー
- FR-009 テナント別拡張カラム（DB+コード適応）
- FR-010 PDF住所表示の条件分岐

## 4. 非機能要件
- NFR-001 性能: 商品検索・追加の p95 <= 300ms
- NFR-002 セキュリティ: テナント間データ分離
- NFR-003 可用性: 月間 99.0%以上
- NFR-004 UX: デスクトップ/モバイル両対応
- NFR-005 PDF一貫性: 端末間で同一内容
- NFR-006 監査性: 作成/更新の操作ログ

## 5. ビジネスルール
- BR-001 最終価格は有効オファーのみ適用
- BR-002 オファー適用時は「Offer applied」をUI/PDFに表示
- BR-003 `stock = 0` でも見積可能、カード上部に「Agotado」表示
- BR-004 `cantidad > stock` を許可し、警告は表示しない
- BR-005 見積番号形式: `COT-YYYYMMDD-0001`（企業ごと/日ごと連番）
- BR-006 PDF必須項目: 企業名、ロゴ、タグライン、注文番号、日付、商品一覧、顧客コメント、任意メール、電話、条件付き住所
- BR-007 EC企業では住所をPDFに表示しない

## 6. 外部インターフェース
- 既存GPC Backend REST API（拡張）
- Neon PostgreSQL
- PDF生成ライブラリ/サービス
- WhatsApp deep link (`https://wa.me/<number>?text=<encoded_message>`)

## 7. 制約・前提
- 追加カラムはv1ではDBマイグレーション+コード変更で対応
- 既存商品スキーマを基準とする
- 送信先情報（企業名/電話）は既存Webで紐付け済み

## 8. 受入サマリー
以下を満たせばSRS v1受入:
- 機能要件・非機能要件の確定
- トレーサビリティでテスト方針と連携
- 価格/在庫/PDF/WhatsAppルールの承認
