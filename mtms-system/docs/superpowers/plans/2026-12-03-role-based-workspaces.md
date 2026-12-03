# MTMS Role-Based Workspace Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Completely re-architect the MTMS frontend into role-based workspaces (`Admin`, `Medical Officer`, `Pharmacist`, `Nurse`) to enforce SOP-defined clinical workflows and improve UI/UX.

**Architecture:** The application will transition to a role-centric routing model. `AppShell` will act as a thin orchestrator that redirects users to their specific workspace. Each role-based workspace (`/src/workspaces/<role>`) will contain only the navigation, components, and tools relevant to that role's KKM SOP requirements.

**Tech Stack:** React (TypeScript), Tailwind CSS, Vite, `react-router-dom` (for role-based routing).

**Spec:** [Refers to Role-Based Workspaces Design Document (Approach C)]

## Global Constraints

- Must maintain existing RBAC logic (`rolesAndPermissions.ts`).
- Clinical formulas and SOP guardrails must remain unchanged and sourced from `/src/utils/`.
- Backend communication via `apiClient.ts` must remain functional.
- Zero downtime/disruption to existing data integrity.

## Review Focus

1. **Unauthorized Access:** Ensure a user cannot navigate to another role's workspace via URL tampering.
2. **Clinical SOP Guardrails:** Verify dispensing/DBB guardrails still trigger for the appropriate roles.
3. **RBAC Permissions:** Ensure role-specific component visibility matches `ROLE_PERMISSIONS`.
4. **Data Consistency:** Confirm that workspace-specific UI displays accurate, live data from the backend.
5. **Print/Report Formatting:** Ensure role-specific documents still adhere to KKM format requirements.

---

### Task 1: Scaffolding and Routing Architecture

**Files:**
- Create: `/src/workspaces/` (Base directory)
- Create: `/src/workspaces/Admin/AdminWorkspace.tsx`
- Create: `/src/workspaces/MedicalOfficer/MedicalOfficerWorkspace.tsx`
- Create: `/src/workspaces/Pharmacist/PharmacistWorkspace.tsx`
- Create: `/src/workspaces/Nurse/NurseWorkspace.tsx`
- Modify: `/src/App.tsx` (Update routing)

**Interfaces:**
- Consumes: `AuthContext` (User role)
- Produces: `RoleBasedRouter` (New entry point)

- [ ] **Step 1: Create Role-Based Workspace Shells**
- [ ] **Step 2: Update App.tsx to include Role-Based Routing**
- [ ] **Step 3: Implement Protected Routes for Workspaces**
- [ ] **Step 4: Verify AuthContext integration with new Router**
- [ ] **Step 5: Commit**

### Task 2: Admin Workspace Implementation

**Files:**
- Modify: `/src/workspaces/Admin/AdminWorkspace.tsx`
- Move: Components related to System Configuration and User Management to `/src/workspaces/Admin/`

**Interfaces:**
- Consumes: `AppShell` (Shared layouts)
- Produces: Admin Dashboard UI

- [ ] **Step 1: Map existing Admin components into AdminWorkspace**
- [ ] **Step 2: Create Admin-specific Dashboard**
- [ ] **Step 3: Commit**

### Task 3: Medical Officer Workspace Implementation

**Files:**
- Modify: `/src/workspaces/MedicalOfficer/MedicalOfficerWorkspace.tsx`
- Move: Components related to Patient Screening and DBB Approval to `/src/workspaces/MedicalOfficer/`

**Interfaces:**
- Consumes: `AppShell`
- Produces: Medical Officer Dashboard UI

- [ ] **Step 1: Map existing Medical Officer components into MedicalOfficerWorkspace**
- [ ] **Step 2: Create Medical Officer-specific Dashboard (Actionable Tasks)**
- [ ] **Step 3: Commit**

### Task 4: Pharmacist Workspace Implementation

**Files:**
- Modify: `/src/workspaces/Pharmacist/PharmacistWorkspace.tsx`
- Move: Components related to Dispensing and Ledger to `/src/workspaces/Pharmacist/`

**Interfaces:**
- Consumes: `AppShell`
- Produces: Pharmacist Dispensing Console UI

- [ ] **Step 1: Map existing Pharmacist components into PharmacistWorkspace**
- [ ] **Step 2: Consolidate Dispensing and Ledger into Pharmacist Console**
- [ ] **Step 3: Commit**

### Task 5: Nurse/PPP Workspace Implementation

**Files:**
- Modify: `/src/workspaces/Nurse/NurseWorkspace.tsx`
- Move: Components related to Registration and DOT to `/src/workspaces/Nurse/`

**Interfaces:**
- Consumes: `AppShell`
- Produces: Nurse/PPP Dashboard UI

- [ ] **Step 1: Map existing Nurse/PPP components into NurseWorkspace**
- [ ] **Step 2: Create Nurse-specific Dashboard (Appointments/Screenings)**
- [ ] **Step 3: Commit**

### Task 6: Final Cleanup and Integration

**Files:**
- Modify: `/src/AppShell.tsx` (Simplify/Deprecate if needed)
- Modify: All routes (Cleanup stale imports)

**Interfaces:**
- Consumes: N/A
- Produces: Cleaned project structure

- [ ] **Step 1: Deprecate monolithic `AppShell` components**
- [ ] **Step 2: Run all existing tests to ensure no regression**
- [ ] **Step 3: Commit**
