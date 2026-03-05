# Non-Functional Requirements - GPC Quotation

Project: GPC Product Quotation System
Date: 2026-03-02
Version: 1.0

## NFR-001 Performance
- Product search API p95 <= 300 ms under expected load.
- Quote total recalculation p95 <= 150 ms per item update in UI.
- PDF generation <= 5 seconds for quotations up to 100 line items.

## NFR-002 Security
- Tenant data isolation is mandatory on all quotation queries and writes.
- Authenticated access required for quotation create/read/update/export actions.
- All data in transit over HTTPS.

## NFR-003 Availability and Reliability
- Monthly availability target >= 99.0% for quotation API.
- Quote numbering shall remain unique per tenant/day.
- System shall prevent duplicate quote number generation in concurrent saves.

## NFR-004 Usability and Responsiveness
- Core workflow shall be fully usable on desktop and mobile browsers.
- No mandatory desktop-only action for PDF and WhatsApp share.

## NFR-005 Maintainability
- Tenant-specific extra columns shall be introduced through documented migration + code update process.
- Requirement and rule changes shall be versioned in requirements docs.

## NFR-006 Observability
- System shall log quote creation, updates, export, and share action attempts with actor/timestamp.
- Error logs shall include correlation ID for troubleshooting.
