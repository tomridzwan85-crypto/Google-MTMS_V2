# Design: MTMS Additional Enhancements (Reporting & Clinical Decision Support)

## 1. Intent and Why
To move from a centralized reporting/clinical view to role-specific, actionable insights embedded within the workspaces, improving clinical decision-making speed and report accessibility.

## 2. Goals
- **Contextual Reporting:** Place report generation tools where they are needed (Pharmacist, Nurse).
- **Proactive Clinical Management:** Provide MOs with an aggregated clinical risk view to reduce reactive searching.

## 3. Approaches
We will use an **Integrated Panel Approach** (similar to our previous successful design):
- *Trade-off:* Requires moving existing report logic to new workspace-specific components but provides the highest UX gain.

## 4. Design Details

### A. Reporting Distribution
- **PharmacistWorkspace:** Add `StockUsageReportPanel` (Lampiran 24A/24B) for direct access to stock auditing.
- **NurseWorkspace:** Add `AdherenceReportPanel` for monitoring patient DOT/DBB compliance.

### B. MedicalOfficerWorkspace: Clinical Risk Dashboard
- **`ClinicalRiskDashboard`**: A new high-level component in `MedicalOfficerWorkspace`.
- **Functionality**:
  - Aggregates "Needs Review" flags from urine test results (5-strip), LFT evaluator, and missed dose records.
  - Prioritizes patients based on risk severity (e.g., failed urine tests, chronic missed doses).

## 5. What's left to the builder
- Component implementation for report panels and the risk dashboard.
- Service logic to filter data per-role.
- Updating `AppShell`/Workspace layouts to accommodate new components.

---
*Approved as the design for the additional MTMS enhancements.*
