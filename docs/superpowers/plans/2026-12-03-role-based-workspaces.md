# Role-Based Workspaces Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement foundational scaffolding and routing architecture for role-based workspaces (Admin, MedicalOfficer, Pharmacist, Nurse).

**Architecture:** Create a `RoleBasedRouter` component that consumes `AuthContext` and restricts access to specific routes based on the user's role, as defined by existing RBAC logic.

**Tech Stack:** React, React Router, existing AuthContext/RBAC constants.

**Spec:** `/home/tomridz/Projects/Google-MTMS_V2/.superpowers/sdd/2026-12-03-role-based-workspaces/task-1-brief.md`

## Global Constraints

- Must maintain existing RBAC logic (src/constants/rolesAndPermissions.ts).
- Clinical formulas and SOP guardrails must remain unchanged and sourced from /src/utils/.
- Backend communication via src/services/apiClient.ts must remain functional.

## Review Focus

- Role-based route access: Unauthorized roles should be blocked from accessing other workspaces.
- AuthContext integration: The router must correctly identify the user's role from AuthContext.
- Routing fallback: Users without valid roles should be redirected (e.g., to login or a default view).
- Path integrity: Workspace components must be created in the specified directory structure.
- Existing functionality: Ensure existing app routes (outside of workspace) are not disrupted.

---

### Task 1: Scaffold Workspace Components

**Files:**
- Create: `/src/workspaces/Admin/AdminWorkspace.tsx`
- Create: `/src/workspaces/MedicalOfficer/MedicalOfficerWorkspace.tsx`
- Create: `/src/workspaces/Pharmacist/PharmacistWorkspace.tsx`
- Create: `/src/workspaces/Nurse/NurseWorkspace.tsx`

**Interfaces:**
- Produces: Stub components exporting default React functional components.

- [ ] **Step 1: Create directory structure**
- [ ] **Step 2: Create stub components with basic placeholder UI**
- [ ] **Step 3: Commit**

### Task 2: Implement RoleBasedRouter and Update App.tsx

**Files:**
- Create: `/src/components/routing/RoleBasedRouter.tsx`
- Modify: `/src/App.tsx`

**Interfaces:**
- Consumes: `AuthContext`, workspace components from Task 1.
- Produces: Protected routing structure.

- [ ] **Step 1: Implement `RoleBasedRouter` to check `AuthContext` role**
- [ ] **Step 2: Update `App.tsx` to use `RoleBasedRouter` for workspaces**
- [ ] **Step 3: Verify integration**
- [ ] **Step 4: Commit**
