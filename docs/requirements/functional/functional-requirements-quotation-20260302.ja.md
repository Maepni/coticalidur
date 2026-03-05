# 機能要件書 - GPC 見積システム

プロジェクト: GPC Product Quotation System
日付: 2026-03-02
バージョン: 1.0

## FR-001: テナントコンテキスト対応
優先度: Must Have

受入基準（EARS）:
- WHEN ユーザーが見積モジュールを開く, the system SHALL 企業別ブランド情報とWhatsApp番号を読み込む。
- IF テナント情報が未設定, THEN the system SHALL 見積作成を停止しテナント選択を要求する。

## FR-002: 商品検索と見積追加
優先度: Must Have

受入基準（EARS）:
- WHEN コード/名称/カテゴリ/サブカテゴリで検索, the system SHALL テナント内一致商品を返す。
- WHEN 商品を選択, the system SHALL 数量1で見積行に追加する。

## FR-003: 最終価格とオファー表示
優先度: Must Have

受入基準（EARS）:
- WHEN `oferta > 0` AND `oferta < precio`, the system SHALL 最終単価を`oferta`に設定する。
- IF 最終単価が`oferta`, THEN the system SHALL UIとPDFに"Offer applied"を表示する。
- IF `oferta`が無効, THEN the system SHALL 最終単価を`precio`にする。

## FR-004: 在庫0の表示
優先度: Must Have

受入基準（EARS）:
- WHEN `stock = 0`, the system SHALL 見積対象として表示する。
- WHILE `stock = 0`の商品カード描画中, the system SHALL カード上部に"Agotado"を表示する。

## FR-005: 数量ルール
優先度: Must Have

受入基準（EARS）:
- WHEN `cantidad > stock`, the system SHALL 数量を受け入れて保存する。
- WHILE `cantidad > stock`, the system SHALL UI/PDFに警告を表示しない。

## FR-006: 保存と採番
優先度: Must Have

受入基準（EARS）:
- WHEN 見積保存時, the system SHALL `COT-YYYYMMDD-0001` 形式を採番する。
- WHERE 同一テナントかつ同一日, the system SHALL 末尾番号を連番で増加させる。

## FR-007: PDF生成
優先度: Must Have

受入基準（EARS）:
- WHEN PDF出力時, the system SHALL 企業名、ロゴ、タグライン、注文番号、日付、商品一覧、顧客コメント、任意メール、電話を含める。
- IF 企業タイプがオンラインEC, THEN the system SHALL 住所を非表示にする。
- IF オンラインEC以外かつ住所あり, THEN the system SHALL 住所を表示する。

## FR-008: WhatsApp共有
優先度: Must Have

受入基準（EARS）:
- WHEN 「WhatsApp共有」を押下, the system SHALL メッセージ付き `wa.me` を開く。
- WHILE v1共有フロー, the system SHALL ユーザーによるPDF手動添付を前提とする。

## FR-009: テナント別追加カラム
優先度: Should Have

受入基準（EARS）:
- WHEN Neonに新規カラム追加, the system SHALL バックエンド/フロントエンドの更新で表示対応する。
- IF テナントに該当カラムがない, THEN the system SHALL 見積機能を壊さず継続動作する。

## FR-010: レスポンシブUI
優先度: Must Have

受入基準（EARS）:
- WHEN デスクトップ表示, the system SHALL 見積操作を横スクロール崩れなしで提供する。
- WHEN モバイル表示, the system SHALL 見積作成・PDF生成・WhatsApp共有を完全実行可能にする。
