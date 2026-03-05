# Traceability Matrix - GPC Quotation

Date: 2026-03-02
Version: 1.0

| Requirement ID | Description | Related NFR | Validation Target |
|---|---|---|---|
| FR-001 | Tenant-aware quotation context | NFR-002, NFR-006 | Integration test: tenant scoping and branding load |
| FR-002 | Product search and add | NFR-001, NFR-004 | API + UI tests for filter/add flow |
| FR-003 | Final price and offer indicator | NFR-001 | Unit tests for pricing rule; PDF assertion for offer label |
| FR-004 | Stock-0 visible and quotable | NFR-004 | UI tests for Agotado badge with stock=0 |
| FR-005 | Quantity > stock allowed without warning | NFR-004 | UI and PDF tests ensuring no warning text |
| FR-006 | Quote save and numbering | NFR-003 | Concurrency test for unique sequence per tenant/day |
| FR-007 | PDF required fields + conditional address | NFR-001, NFR-004 | Snapshot/semantic PDF tests with online/offline company types |
| FR-008 | WhatsApp sharing via wa.me | NFR-004 | E2E test for encoded message and link open |
| FR-009 | Extended tenant columns via DB+code | NFR-005 | Migration + compatibility tests across tenants |
| FR-010 | Responsive desktop/mobile workflow | NFR-004 | Responsive E2E tests for key breakpoints |

## Business Rule Traceability

| Business Rule | Linked Functional Requirements |
|---|---|
| BR-001 Valid offer rule | FR-003 |
| BR-002 Offer applied label | FR-003, FR-007 |
| BR-003 Stock=0 remains quotable + Agotado label | FR-004 |
| BR-004 Quantity > stock allowed and silent | FR-005 |
| BR-005 Numbering format | FR-006 |
| BR-006 PDF content contract | FR-007 |
| BR-007 Online company without address | FR-007 |
