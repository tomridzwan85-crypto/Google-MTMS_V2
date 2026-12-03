# MTMS Additional Enhancements Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Integrate reporting tools directly into workspaces and implement a Clinical Risk Dashboard for MOs.

**Architecture:**
- **Pharmacist:** Add `StockUsageReportPanel` to `PharmacistWorkspace`.
- **Nurse:** Add `AdherenceReportPanel` to `NurseWorkspace`.
- **MO:** Add `ClinicalRiskDashboard` to `MedicalOfficerWorkspace`.

**Tech Stack:** React (TypeScript), Tailwind CSS.

**Spec:** `/home/tomridz/Projects/Google-MTMS_V2/docs/superpowers/specs/2026-12-03-MTMS-extra-enhancements-design.md`

## Global Constraints
- Maintain existing RBAC logic.
- Clinical formulas/guardrails sourced from existing `utils/`.
- UI must match existing design.

## Review Focus
1. **RBAC:** Ensure panels appear only in correct workspaces.
2. **Logic Accuracy:** Ensure report filters and risk dashboard calculations match SOPs.
3. **Data Integrity:** Verify panels are read-only (Reporting/Dashboards should not mutate patient records).
4. **Performance:** Verify dashboard aggregation doesn't degrade UI responsiveness.

---

### Task 1: Pharmacist Stock Usage Reporting
**Files:**
- Create: `src/components/pharmacist/StockUsageReportPanel.tsx`
- Modify: `src/workspaces/Pharmacist/PharmacistWorkspace.tsx`

**Interfaces:**
- Consumes: `AppContext`, `ledgerService`
- Produces: UI for generating psychotropic stock reports.

- [ ] **Step 1: Implement `StockUsageReportPanel`**
- [ ] **Step 2: Integrate into `PharmacistWorkspace`**
- [ ] **Step 3: Commit**

### Task 2: Nurse Adherence Reporting
**Files:**
- Create: `src/components/nurse/AdherenceReportPanel.tsx`
- Modify: `src/workspaces/Nurse/NurseWorkspace.tsx`

**Interfaces:**
- Consumes: `AppContext`, `dispensingService`
- Produces: UI for generating patient DOT/DBB adherence reports.

- [ ] **Step 1: Implement `AdherenceReportPanel`**
- [ ] **Step 2: Integrate into `NurseWorkspace`**
- [ ] **Step 3: Commit**

### Task 3: MO Clinical Risk Dashboard
**Files:**
- Create: `src/components/medicalOfficer/ClinicalRiskDashboard.tsx`
- Modify: `src/workspaces/MedicalOfficer/MedicalOfficerWorkspace.tsx`

**Interfaces:**
- Consumes: `AppContext`, `sopGuardrails.ts`, `lftEvaluator.ts`
- Produces: Aggregated clinical risk overview.

- [ ] **Step 1: Implement `ClinicalRiskDashboard` (Logic + UI)**
- [ ] **Step 2: Integrate into `MedicalOfficerWorkspace`**
- [ ] **Step 3: Commit**
- [ ] **Step 4: Verify via Task Reviewer**
