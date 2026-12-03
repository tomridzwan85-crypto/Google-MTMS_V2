# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Context
MTMS (Sistem Pengurusan Rawatan Methadone) is a KKM-compliant methadone treatment management system based on the 2016 SOP and 1952 Poison Act.

### Critical Clinical Logic (Rules & Calculations)
All clinical KKM formulas and SOP rules must be sourced from:
- `frontend/src/utils/sopGuardrails.ts` (Dispensing limits, missed dose rules)
- `frontend/src/utils/dbbCalculator.ts` (DBB eligibility)
- `frontend/src/utils/lftEvaluator.ts` (Liver Function Test evaluation)
- `frontend/src/utils/phaseScheduleSync.ts` (Treatment phase synchronization)
- `frontend/src/utils/reportCompiler.ts` (Report generation logic)

### Database Structure
- Official SQLite3 schema: `backend/app/database/schema.sql`
- JSON import tool: `backend/app/database/json_importer.py`

## Architecture & Workflow
The system is divided into four phases, reflected in the `mtms-system/backend/app/api/routes` and `mtms-system/frontend/src/components` folders:
1. **Foundation & DOT:** RBAC (Admin, Medical Officer, Pharmacist, Nurse), clinic profile sync, and SOP dispensing guardrails.
2. **DBB & Psychotropic Ledger:** Stability checks, contracts, dose restriction automation, and mandatory non-destructive ledgers (amendment-only).
3. **Screening & Labs:** 5-strip urine testing, LFT monitoring, and treatment phase tracking.
4. **Reporting & Audit:** Monthly returns (Lampiran 24A/24B), incident reports, and system audit logs.

## Development Tasks
- **Running the app:** Use `mtms-system/frontend/scripts/dev-up.sh` (frontend) and `mtms-system/backend/run_server.py` (backend).
- **Testing:** Run existing tests in `mtms-system/backend/tests` and `mtms-system/frontend/tests`.
- **Database Schema:** Any changes to the database structure require updating `backend/app/database/schema.sql`.

## UI/UX Restructuring
The goal is to separate modules by job description (roles) to ensure a correct clinical flow. Refer to the existing module structure in `mtms-system/frontend/src/components` to map roles to specific UI views.
