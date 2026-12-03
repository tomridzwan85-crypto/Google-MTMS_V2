# Design: MTMS Enhancements (Nurse & Admin Dashboards)

## 1. Intent and Why
To optimize clinical workflow and auditing by integrating high-frequency actions into the Nurse's dashboard and enhancing administrative oversight for data integrity and SOP compliance, specifically for DOT and DBB (Dos Bawa Balik) workflows.

## 2. Goals
- **Nurse Efficiency:** Minimize clicks for daily operational tasks (Check-in, DOT/DBB dispensing).
- **Admin Oversight:** Centralize compliance auditing between dispensing records and inventory ledgers.

## 3. Approaches
We considered three design approaches:
1. **Side-by-Side Panels (Selected):** Integrated panels within the existing role-based workspaces.
   - *Trade-off:* Higher initial implementation effort for components, but best UX/workflow efficiency.
2. **Dedicated Pages:** Creating separate "Session" and "Audit" pages.
   - *Trade-off:* Cleaner component files, but adds navigation clicks, breaking the "Role Dashboard" concept.
3. **Modal-Based:** Keeping the dashboard light and using modals for all actions.
   - *Trade-off:* Too many modals lead to "modal fatigue" and difficulty in managing session workflows.

We selected **Approach 1** to maintain the integrity of the role-based workspaces while maximizing operational speed.

## 4. Design Details

### A. NurseWorkspace: Quick-Action & Session Panel
- **`NurseQuickActionPanel`**: A top-level component in `NurseWorkspace`.
- **UI Elements**:
  - **Quick Registry Button**: Opens `PatientFormModal` directly.
  - **Session Manager**: A "Start Session" button that toggles a view showing only patients due for DOT/DBB today.
  - **Stats Row**: Count of "Pending", "DOT Done", "DBB Done" for the current day.

### B. AdminWorkspace: Data Validation & Consistency Checker
- **`DataConsistencyCheckerPanel`**: A new tab or primary panel in `AdminWorkspace`.
- **UI Elements**:
  - **Scan Button**: Triggers the consistency check against the database.
  - **Results Table**: Lists discrepancies between:
    - Ledger (Psychotropic) vs. Daily Dispensing Records.
    - SOP Criteria vs. Patient Treatment Phase (e.g., "Patient X requires TB screening but is on DBB").
  - **Action Link**: A button for each finding to directly remediate or view the record in question.

## 5. What's left to the builder
- Component implementation following current UI design (Tailwind/Lucide/AppShell).
- Service integration: Creating the validation logic in the backend-simulated services (`services/` folder).
- Handling the state flow between the Nurse dashboard and the dispensing components.

---
*Approved as the design for the requested enhancements.*
