# Functional Requirements - GPC Quotation

Project: GPC Product Quotation System
Date: 2026-03-02
Version: 1.0

## FR-001: Tenant-Aware Quotation Context
Priority: Must Have

Description:
The system shall create and operate quotations within the currently selected tenant/company context.

Acceptance Criteria (EARS):
- WHEN a user opens the quotation module, the system SHALL load company-specific branding and WhatsApp target number.
- IF tenant context is missing, THEN the system SHALL block quotation creation and request tenant selection.

## FR-002: Product Discovery and Add to Quote
Priority: Must Have

Description:
Users can filter/search products using category/subcategory and add items to quotation.

Acceptance Criteria (EARS):
- WHEN the user searches by code/name/category/subcategory, the system SHALL return matching products from the tenant context.
- WHEN the user selects a product, the system SHALL add it to the quote line list with quantity defaulted to 1.

## FR-003: Final Price and Offer Indicator
Priority: Must Have

Description:
Final unit price is auto-derived by offer validity rules.

Acceptance Criteria (EARS):
- WHEN `oferta > 0` AND `oferta < precio`, the system SHALL set final unit price to `oferta`.
- IF the final unit price is `oferta`, THEN the system SHALL display "Offer applied" in UI and PDF.
- IF `oferta` is invalid, THEN the system SHALL set final unit price to `precio`.

## FR-004: Stock-0 Product Visibility
Priority: Must Have

Description:
Out-of-stock products remain quotable.

Acceptance Criteria (EARS):
- WHEN `stock = 0`, the system SHALL show the product as quotable.
- WHILE rendering a product card with `stock = 0`, the system SHALL display an "Agotado" label at the top of the card.

## FR-005: Quantity Rules
Priority: Must Have

Description:
User can set quotation quantity above stock without warnings.

Acceptance Criteria (EARS):
- WHEN the user sets `cantidad > stock`, the system SHALL accept and persist the quantity.
- WHILE `cantidad > stock`, the system SHALL NOT display warning banners or warning text in UI or PDF.

## FR-006: Quote Persistence and Numbering
Priority: Must Have

Description:
System stores quotation and assigns sequential business identifier.

Acceptance Criteria (EARS):
- WHEN a quote is saved, the system SHALL assign number format `COT-YYYYMMDD-0001`.
- WHERE quotes belong to the same tenant and date, the system SHALL increment the numeric suffix sequentially.

## FR-007: PDF Generation
Priority: Must Have

Description:
Users generate a sharable quotation PDF.

Acceptance Criteria (EARS):
- WHEN the user exports PDF, the system SHALL include: company name, logo, tagline, order number, date, product list, customer comment, optional email, and phone.
- IF company type is online-commerce, THEN the system SHALL omit address from PDF.
- IF company has physical address and is not online-commerce, THEN the system SHALL include address in PDF.

## FR-008: WhatsApp Sharing (Manual Attachment Flow)
Priority: Must Have

Description:
Share action should open WhatsApp chat with prefilled text.

Acceptance Criteria (EARS):
- WHEN the user clicks "Share by WhatsApp", the system SHALL open a `wa.me` link with prefilled message content.
- WHILE executing v1 share flow, the system SHALL require the user to attach the generated PDF manually.

## FR-009: Tenant-Specific Extended Columns
Priority: Should Have

Description:
System supports company-specific extra product columns through schema/code adaptation.

Acceptance Criteria (EARS):
- WHEN a new tenant product column is added in Neon, the system SHALL be updated in backend and frontend to read/display it.
- IF a tenant does not have that column, THEN the system SHALL continue operating without breaking quotation creation.

## FR-010: Responsive Quotation UI
Priority: Must Have

Description:
Quotation workflow must work on desktop and mobile.

Acceptance Criteria (EARS):
- WHEN viewed on desktop, the system SHALL present full quotation controls without horizontal clipping.
- WHEN viewed on mobile, the system SHALL preserve complete quote creation, PDF generation, and WhatsApp share actions.
