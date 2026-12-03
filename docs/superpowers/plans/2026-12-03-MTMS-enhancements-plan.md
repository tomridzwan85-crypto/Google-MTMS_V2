# MTMS Enhancements Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement a Nurse Quick-Action Panel and an Admin Data Consistency Checker.

**Architecture:**
- **Nurse:** Add a new component `NurseQuickActionPanel` to `NurseWorkspace` to streamline patient check-in and session management.
- **Admin:** Add a new component `DataConsistencyCheckerPanel` to `AdminWorkspace` for SOP compliance auditing.

**Tech Stack:** React (TypeScript), Tailwind CSS.

**Spec:** `/home/tomridz/Projects/Google-MTMS_V2/docs/superpowers/specs/2026-12-03-MTMS-enhancements-design.md`

## Global Constraints
- Must maintain existing RBAC logic (`rolesAndPermissions.ts`).
- Clinical formulas and SOP guardrails must remain sourced from `/src/utils/`.
- UI/UX must match existing design (Lucide, Tailwind, AppShell usage).

## Review Focus
1. **RBAC:** Verify panels only appear in correct workspaces.
2. **Logic Accuracy:** Ensure DBB/DOT filtering logic in NursePanel is accurate to SOP criteria.
3. **Audit Integrity:** Ensure Admin Checker accurately detects discrepancies against existing service logic.
4. **State Management:** Ensure NursePanel updates in real-time when patient data changes.
5. **Data Consistency:** Verify Admin Checker does not mutate data.

---

### Task 1: Nurse Quick-Action Panel
**Files:**
- Create: `src/components/nurse/NurseQuickActionPanel.tsx`
- Modify: `src/workspaces/Nurse/NurseWorkspace.tsx`

**Interfaces:**
- Consumes: `AppProvider` (for patient/dispensing data)
- Produces: Quick-access panel for registration and session management.

- [x] **Step 1: Implement `NurseQuickActionPanel`**
- [x] **Step 2: Integrate into `NurseWorkspace`**
- [x] **Step 3: Commit**

### Task 2: Admin Data Consistency Checker
**Files:**
- Create: `src/components/admin/DataConsistencyCheckerPanel.tsx`
- Modify: `src/workspaces/Admin/AdminWorkspace.tsx`

**Interfaces:**
- Consumes: `AppContext` (for all data)
- Produces: Audit panel with discrepancy reports.

- [ ] **Step 1: Implement `DataConsistencyCheckerPanel`**
- [ ] **Step 2: Implement logic in `settingsService.ts` or new audit utility**
- [ ] **Step 3: Integrate into `AdminWorkspace`**
- [ ] **Step 4: Commit**
- [ ] **Step 5: Verify via Task Reviewer**
