# UX Contract

## Product context

DocLine serves patients, doctors, and administrators in Morocco. The current UI is English. Date and appointment-time semantics follow the API. Aim for WCAG 2.2 AA.

## Business-context sources

README.md describes the product and role capabilities. SecurityConfig.java and app.routes.ts govern access. PatientServiceImpl.java and DoctorServiceImpl.java govern scheduling and lifecycle constraints. The backend remains authoritative for mutations.

## Visual contract

DESIGN.md documents the visual system. Frontend/frontend-app/src/styles.css owns runtime tokens. Angular uses one light theme.

## Canonical UI Map

| Capability | Canonical owner | Source of truth | Allowed variants | Verification |
|---|---|---|---|---|
| Navigation | NavbarComponent and WorkspaceComponent | Angular routes | Public and role-scoped links | Active links and narrow menu |
| Select/Listbox | Native select | Existing form model | Platform-owned popup | Keyboard and touch |
| Date | Native date input | Existing API contract | Platform-owned calendar | Keyboard and touch |
| Form | Angular FormsModule and shared inputs | Feature services | Create and edit | Typecheck and workflow |
| Scrollbar | Global styles.css | DESIGN.md | Stable gutter on tables | Narrow viewport |
| Inline feedback | InlineFeedbackService and InlineFeedbackComponent | Service outcomes | Field, form, or page message | Live region near its action |
| Dialog | ConfirmationComponent | Named action and consequence | Standard and danger actions | Keyboard and focus |
| CRUD | Existing feature routes and services | Backend controllers | Stay on owning list | Refresh after mutation |

## Navigation and responsive behavior

Mount the navbar once. Home section links work from other routes. Role navigation appears in its owning workspace. The mobile navbar exposes its expanded state and closes on Escape. Workspace navigation wraps. Tables scroll within the card while the document owns vertical scrolling.

## Flow ledger

| Operation | Trigger | Success | Failure and recovery |
|---|---|---|---|
| Switch page | Navigation link | Destination with current-page marker | Existing route guard |
| Sign out | Shared account action | Return home | Existing session service |
| Delete directory entry | Named confirmation | Update owning list | Existing service error feedback |
| Change account access | Named confirmation | Refresh current status | Existing service error feedback |
| Cancel appointment | Named confirmation | Refresh visits | Existing service error feedback |

## Verification

Run Angular type checking, build, unit tests, and the Frontend Design Premium audit. Check desktop and mobile navigation, active markers, and confirmation focus.
