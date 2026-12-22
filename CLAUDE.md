# orivo-ui — Frontend

SPA for the d3d/Orivo platform: public landing, customer app (`/app/*`) and admin console (`/admin/*`). Talks to the Spring Boot backend (`/OS`) over REST (`/api`) and STOMP/SockJS (`/ws`). Workspace rules: `../CLAUDE.md`, skill `d3d-conventions`.

## Stack
React 19 (StrictMode), TypeScript ~6, Vite 8 (+ `@vitejs/plugin-react`, `@tailwindcss/vite`), react-router-dom 7, axios, `@stomp/stompjs` + `sockjs-client`, `qrcode.react`, `react-markdown` (never with `rehype-raw`), Tailwind v4, ESLint 10 + Prettier.
Tests: Vitest + React Testing Library (jsdom). No React Query, no form library.

## Commands (run in `orivo-ui/`)
| Task | Command |
|---|---|
| Dev server | `npm run dev` |
| Build (type-check + bundle) | `npm run build` (`tsc -b && vite build`) |
| Lint | `npm run lint` |
| Format / check | `npm run format` / `npm run format:check` |
| Preview build | `npm run preview` |
| Tests | `npm run test` (`vitest run`); files `src/**/*.test.ts(x)` |

## Folder structure (organised by layer, not by feature)
```
src/main.tsx        createRoot + BrowserRouter
src/App.tsx         route table, AppShell/AdminShell, theme + lang state
src/index.css       Tailwind import, design tokens (CSS vars), dark theme, rsp-* responsive classes
src/landing/        public site: home/ (home v3, epic-11; copy in homeCopy.ts, styles in home.css), pages/ (/company, team)
src/invite/         public shared-project page /project-invite (epic-10)
src/auth/           AuthContext, UserProfileContext, ProtectedRoute/AdminRoute, session.ts
src/api/            client.ts (axios) + auth/user/projects/invoices/notifications/admin/chat.ts, types.ts
src/hooks/          useAsync (fetch hook), useAvatar
src/components/     shared.tsx (Button, Card, Pill, Avatar, ...), ChatWidget, PayOsModal, ...
src/app/            AdminLayout; shell/ (UI v2 customer shell); screens/ (customer), screens/admin/
src/data/           i18n.ts (vi default, en), copy.ts, mock.ts, utils.ts
```
New code: prefer small feature-oriented components; do not grow the large screen files further.

## Routing and auth
- Public: `/`, `/company`, `/project-invite`, `/login`, `/register`, `/auth/callback` (Google OAuth code flow). `/app/*` is wrapped by `ProtectedRoute`, `/admin/*` by `AdminRoute` (role ADMIN).
- Session `{token, refreshToken, user}` lives in `localStorage` key `orivo_session` (`src/auth/session.ts`). Role checks are client-side only; the backend is the authority.
- `/app/payos/success|cancel` are wrapped by `ProtectedRoute` (US-15). `ProtectedRoute` passes `state.from` (location); after login `SignIn`/`GoogleCallback` go to `from` (helpers in `src/auth/postLogin.ts`, only same-app `/app|/admin` relative paths accepted, Google round trip via sessionStorage), else the zone dashboard. A `from` the role may not view (`/admin/*`, `/app/admin/*` for non-admins) also goes to the zone dashboard (`postLoginTarget`, BUG-074).
- Client role checks (`ProtectedRoute`, `AdminRoute`, `session.role`) are UX only; the backend enforces authorization. No authorization decision may rely only on the `localStorage` role.
- Guard (BUG-066): `getSession()` drops (and clears) a stored value without a non-empty `refreshToken` (e.g. `{"role":"ADMIN"}`). `useSessionGate` in `ProtectedRoute.tsx` renders a route only with a usable access token (`hasUsableAccessToken`: present, JWT `exp` not passed; opaque tokens left to the server) or after a successful `refreshAccessToken()`; otherwise one `<Navigate replace>` to `/login` with `state.from`.
- Session removed mid-way (TC-US48-027): the guards re-read `getSession()` on every navigation and call `forceLogout()` if storage is gone; `apiClient` does the same for a 401 on a request that carried no token (not `/api/auth/*`). Tests that mock `useAuth` with a session must also provide it to `getSession`.
- Access denied (TC-US11-029): never redirect silently on a denial; render `components/AccessDenied`. `AdminRoute` (`/admin/*`, `/app/admin/*`) renders it for signed-in non-admins and `CustomerRoute` (`/app/*`, BUG-102) for signed-in ADMINs, both without mounting the shell (no API call; `UserProfileProvider` therefore wraps each shell, not the app). Screens use `isAccessDenied(useAsync(...).errorCause)` (`data/accessDenied.ts`: 403 except account codes, 404, 400 invalid id) on project detail and contract view.
- PayOS return pages (BUG-067/069, US-42): `PayOsSuccess` never trusts the redirect query for the result; it takes `orderCode` from the URL and polls `GET /api/invoices` via `hooks/usePayOsInvoiceStatus` (2.5 s, up to 60 s), matching the invoice whose `InvoiceResponse.orderCode` equals it (no local map; `data/payosOrders.ts` is written by `PayOsModal` but no longer read by the page). processing while not PAID, paid only when PAID, `unknown` when no invoice of the caller has that code, timeout fallback linking to `/app/payments`. Both pages are localized (`pay.return_*`). Sign-in inputs have sr-only labels and the email field takes focus on load (BUG-068).
- UI v2 responsive: use the `compact:` variant (`@custom-variant` in `src/index.css`, `max-width: 820px`) for the top-bar breakpoint, never `max-[820px]:` (Tailwind v4 compiles it to `width < 820px`, BUG-100). The button colour reset in v2.css lives in `@layer base` so `text-v2-*` utilities win (BUG-104).
- Theme (`data-theme` on `<html>`) and language are `App` state, not persisted.

## Project leads and invite (epic-10)
- Admin: `/admin/leads`, `/new`, `/:id` (`app/screens/admin/Lead*.tsx`, `components/leads/`, form state and validation in `data/leadForm.ts`, strings in `data/leadsI18n.ts`, merged into i18n as `leads`). `PUT` is a full replace: a new lead field must be added to `leadForm.ts`, `LeadData` and, if public, `invite/InviteProject.tsx`.
- `/project-invite#{token}`: the token stays in the URL fragment and is sent only in the `X-Invite-Token` header. Never log it or put it in a query string. The route is noindex (`NOINDEX_PREFIXES`).
- Return after login/register: `auth/returnTo.ts` (sessionStorage, 30 min, `/project-invite` only) wins over `postLogin` for every role; consumed when the invite page is reached signed in, cleared on logout.

- Project types offered for new items and the edit-form rule for retired `SHEET_APP`: `data/projectTypes.ts`. Feature presets are stored as English labels (`data/projectOptions.ts`): when removing or rewording a preset, keep the old label in `LEGACY_FEATURE_KEYS`.

## API client
- Always go through `apiClient` in `src/api/client.ts` (baseURL `VITE_API_BASE_URL`); one module per resource in `src/api/`, types in `src/api/types.ts`.
- Request interceptor adds `Authorization: Bearer`. On 401 it refreshes once via `rawClient` (`/api/auth/refresh`, shared in-flight promise), retries, otherwise clears the session and dispatches `auth:logout`. BUG-048: a refresh with no HTTP response (offline), 5xx, 408 or 429 keeps the session and retries with backoff (1 s doubling to 30 s, at once on `online`); the promise stays pending meanwhile. Only a 401/403/other 4xx refusal or the refresh token `exp` (30-day session cap) passing calls `forceLogout`. BUG-132: if the request retried with the fresh token is 401 again, the interceptor also calls `forceLogout()` (no further retry: `_retry`), so the user lands on /login with the session-expired notice instead of an inline "Unauthorized".
- Backend envelope: `{success, data, message}`; show `response.data.message` for errors.
- Server data is fetched with `useAsync` (no cache/abort). Chat: STOMP over SockJS at `${VITE_API_BASE_URL}/ws`, always created with `createChatClient` (`src/api/stompAuth.ts`, US-6): `beforeConnect` uses the current session token; on ERROR frame (code in `message` header, e.g. `TOKEN_EXPIRED`) or socket close it runs the shared `refreshAccessToken()` (`api/client.ts`) then reconnects with backoff, capped at 5 consecutive failures; `ACCOUNT_BANNED`/`ACCOUNT_DISABLED` -> `forceLogout()` (no retry).
- Chat sends go through `createChatOutbox` (`src/api/chatOutbox.ts`, BUG-046): a SEND is tracked until its own echo on `/topic/channel/{id}`; after ERROR `TOKEN_EXPIRED` it is resent once when the client reconnects (flushed after the topic re-subscribe); otherwise it is put back into the input with a visible error (`role="alert"`).
- Contract: `../openapi.yaml` is the source of truth. Never edit `../openapi.yaml`; request changes via Blocked + note. Contract missing a field/endpoint -> subtask `Blocked`, note `needs X in METHOD /path -> BE`.

## Server timestamps, email, build notes
- Parse server date-times with `parseServerDate` (`data/serverDate.ts`), never `new Date(iso)`: a value without offset is UTC (BUG-017/032). Date-only values (`dueDate`, `signDate`, any `format: date`) are calendar days: use `parseCalendarDate`/`formatCalendarDate`, never `new Date(value)`; overdue compares with `businessToday()` (Asia/Ho_Chi_Minh).
- Every email a user enters as data (register, project entity email, contract signer) is checked with `isValidEmail` (`data/authRules.ts`): `a@b` is invalid. Sign-in does not check it.
- Contract view hides the PDF frame below `sm` and offers open/download instead (BUG-031).
- `vite.config.ts` rewrites sockjs-client's `unload` listener to `pagehide` (BUG-071, `config/sockjsPagehide.ts`; production build only).
- The admin edit form offers only fields of the update request; `contractType`/`nda` cannot be cleared.

## Notifications (epic-5)
US-48: `components/notifications/NotificationCenter` (All/Unread, optimistic mark read, states; reused by the admin page) over `hooks/useNotificationList`; badge = `UnreadBadge` + `hooks/useUnreadCount` (`GET /api/notifications/unread-count`, every 30 s). Show a row's text with `notificationText(n, t)` (`data/notificationContent.ts`: by `type` + `params`, stored title/body as fallback) and its link with `notificationTarget(n, area)`. Portal paths are also hard-coded in the backend's email links (`/app/projects/{id}`, `/app/payments`, `/app/settings`, `/admin/projects/{id}`, `/admin/payments`, `/admin/settings`): do not rename them without a backend change.
US-57: the team-messages category has an email switch (`teamMessagesEmail`, default ON server-side; helper text mentions the 5-minute batching).
US-58: unread-chat email links. Customer `/app/messages?channel={id}` -> `components/ChatLinkRedirect` opens the `ChatWidget` on that channel (`useChatWidget().openChannel`) and goes to `/app/dashboard`; admin `/admin/messages?channel={id}` is handled by `admin/Messages` (param dropped after use). Unknown/foreign id -> default view. Login redirect keeps the query (`from` includes `search`).
A row that navigates reports a failed mark-read with `reportMarkReadFailure` (event), shown by `MarkReadNotice` in both shells (TC-US48-024).
US-49/50: admin pages `/admin/notifications` and `/admin/settings`. Preference switches and email language (not the UI language) live in `components/settings/NotificationPreferences` (customer Settings tab, opened directly by `/app/settings?tab=notifications` as used in emails, and admin Settings); a PUT always sends every boolean.

## Stage/step model (epic-3 Contract Signing)
Implemented (US-19): stages `REQUIREMENTS`/`CONFIRM`/`BUILD`/`HANDOVER` (derived from `step`, see US-67). Price UI gating lives in `src/data/projectStep.ts` (reuse it): confirm/re-estimate only at `CONFIRM_PRICE_WAITING_CONFIRMATION`; admin sets price only at estimating/waiting/re-estimate; locked from `CONFIRM_PRICE_CONFIRMED`; the advance-stage button shows only at step `REQUIREMENT_ANALYSIS` and `BUILD`. Step labels are `step.<VALUE>` in i18n, unknown values shown raw (`stepLabel`).
Implemented (US-20): admin generate/retry (`components/GenerateContractAction`, gate `canGenerateContract`) and customer contract status (`components/ContractNotice`, gate `contractNoticeStep`); type field `contractAvailable`. Implemented (US-36): contract number/sign date (`components/ContractSummary`, hidden when `contract` is null) on both detail screens; admin generate also covers the legacy case (`isLegacyContract`: awaiting customer sign without a record or file). Error responses carry only `message` (no code), so known errors are matched by the exact backend message.
Entity representative position (US-33): `entityUserPosition`, optional, rules in `data/entityPosition.ts`; admin PATCH omits it when unchanged and sends `""` to clear (`null` keeps). Customer detail shows it in `components/EntitySummary`.
Project specs (US-34): `featureSpecs`/`nonFunctional` in `components/ProjectSpecList` (admin edits per list, sending the whole list; customer read-only), limits and `data.fieldErrors` keys (`featureSpecs[2].name`) in `data/projectSpecs.ts`. 
Contract lock (US-40): admin sets price with `developmentDays` (`components/PriceForm`); when `contractDataLocked`, contract fields (`data/contractLock.ts`) render read-only and are never sent.
Currency (US-32): VND/USD is chosen only at project creation. Show project and invoice amounts with `formatMoney(amount, currency)` from `data/money.ts` (null = VND) and never add different currencies (`sumByCurrency`); `formatVND` is only for VND-only aggregates. Server totals (admin dashboard, clients, invoice stats) come from `byCurrency` via `currencyRows` + `components/MoneyTotals`; the scalar amount fields are deprecated (VND only). PayOS action only for VND invoices; backend currency messages are mapped in `data/currencyErrors.ts`.
Implemented (US-38): contract view `projects/:id/contract` under `/app` and `/admin` (`app/screens/ContractView`, PDF as authenticated blob via `hooks/useContractPdf`) with the owner's `components/SignerInfoPanel` at the customer-sign step; rules and `isSignerInfoReady` (form equals the contract's signer snapshot; US-21 gates signing on the panel's `children(ready)` slot) in `data/signerInfo.ts`. The ID number is sensitive: never log it.
Implemented (US-21): customer signing (`components/SigningControls` + `SignaturePad` in that slot, rules in `data/signature.ts`). The slot is inside the signer `<form>`: no nested form, buttons `type="button"`.
Input limits (US-9): `data/authRules.ts` mirrors the server (register password 8-72, text 255, phone pattern; login has no min) and `fieldErrorsOf` maps 400 `data.fieldErrors` under the fields on Register and Settings profile. Account phone uses `isValidAccountPhone` (= server `^\+?[0-9 .-]{8,20}$`; `utils.isValidPhone` 9-12 digits is only for project entity phones). Auth screens never show raw backend text (BUG-056): `authErrorMessage(code, t)` (`authErrors.code.*`, generic fallback) and `localizeFieldErrors` (`authErrors.field.*`). Register keeps client and server errors per field (`aria-invalid` + `aria-describedby`), cleared when that field changes.
Admin lead assignment (US-14, BUG-065): both lead inputs (admin Projects popover, admin ProjectDetail) show `leadErrorMessage(err, t)` from `data/leadErrors.ts` (`leadErrors.code.*` for INVALID_LEAD, USER_NOT_FOUND, PROJECT_NOT_FOUND, VALIDATION_ERROR, MALFORMED_REQUEST_BODY, INVALID_REQUEST_PARAMETER; `leadErrors.generic` fallback), never the backend message.
Input limits (US-10): `data/projectLimits.ts` mirrors SD §9 (project fields `maxLengthOf`, chat `CHAT_MAX` 5000, features ≤ 50, budget ≤ 9999999999.99); wizard shows server `fieldErrors` localized under each field (`localizeProjectFieldErrors`, `projectErrors.field.*`, keys normalized `features[2]`->`features`) with `aria-invalid` + `aria-describedby`, a summary `role="alert"`, cleared on edit, and returns to the step of the first failing field (BUG-062); every wizard input has a `<label htmlFor>`. Budget (BUG-124): `invalidFields(1)` in `NewProject` checks the 0..9,999,999,999.99 range at step 2, so the user cannot continue with it (inline error on the budget field, `aria-invalid`, focus); a server error on `budget` still returns to step 2 via `stepOfField`. Focus (BUG-125): a failed Continue at steps 1-2 sets an inline error and `aria-invalid` on every invalid field (description included) and focuses the first in DOM order (first option button for card groups). Chat panel is `left-4 right-4` below `sm`, 380px from `sm` (BUG-061).
Lead assignment (US-14): there is no admin user list in the contract; both lead inputs (`admin/Projects` popover, `admin/ProjectDetail`) take a user id. The backend enforces lead role ADMIN (400 `INVALID_LEAD`); the UI shows the server message.
Account status (US-4): `apiClient` 403 with `code` `ACCOUNT_BANNED`/`ACCOUNT_DISABLED` calls `forceLogout(code)` (no refresh); the sign-in page shows the matching message (`signin.accountBanned|accountDisabled`). Other 403s are left to the caller (backend `message`). STOMP uses the same path via `stompAuth.ts`.
Avatars (BUG-049): `useAvatar(userId, avatarUrl)`; pass `profile.avatarUrl` (GET /api/users/me) so `null` skips GET /api/users/{id}/avatar (initials fallback). Chat senders have no `avatarUrl` in `ChatMessageResponse`, so their avatar is still fetched once per user per page load (404 when none).
Implemented (US-22, reworked 2026-12-15): admin "Verify identity" (`components/VerifyIdentityBlock` on admin ProjectDetail at an ACTIVE project's `CONFIRM_CONTRACT_AWAITING_IDENTITY_VERIFICATION`, `adminApi.verifyIdentity` = `POST /api/admin/projects/{id}/contract/identity-verification`, no body, idempotent) sets `ProjectDetail.identityVerifiedAt`; the block then shows "Identity verified · time" (verifier not exposed by the API). The customer has no action and sees only the step status "Awaiting identity verification" (`ContractView`). Rules and localized errors (INVALID_STEP, PROJECT_NOT_ACTIVE, FORBIDDEN_ACCESS, PROJECT_NOT_FOUND) in `data/identityVerification.ts`; after INVALID_STEP/PROJECT_NOT_ACTIVE the project is refetched and the error stays visible. Step `CONFIRM_CONTRACT_AWAITING_ORIVO_SIGN` is no longer reached.
Implemented (US-23): admin Orivo sign (`components/OrivoSignPanel` on admin ProjectDetail, gate `data/orivoSign.ts`: active project at `CONFIRM_CONTRACT_AWAITING_IDENTITY_VERIFICATION`, Sign disabled with hint "Verify the customer's identity first" until `identityVerifiedAt`; `IDENTITY_NOT_VERIFIED` mapped; reuses `SignaturePad`, `adminApi.orivoSign`, errors by `code` under `contractView.orivoSign.errors.*`, never raw text). Authenticated PDF download (`components/DownloadContractButton`, `projectsApi.downloadContract` = `GET /api/projects/{id}/contract?download=true` as blob; filename from `Content-Disposition` via `data/contractDownload.ts`, fallback `{contract.number}.pdf`; error body arrives as a blob, `codeFromErrorBody`) on customer Projects detail and admin ProjectDetail when `contractAvailable`. Visuals follow the customer signature styling; to be reworked when the Claude Design arrives. Reading `Content-Disposition` cross-origin needs the backend to expose it (`Access-Control-Expose-Headers`); otherwise the fallback name is used.
Implemented (US-13): consent. Register has a required `components/ConsentCheckbox` (blocks submit, sends `privacyPolicyAccepted: true`). Sign-in shows the checkbox without blocking; the choice is stored in sessionStorage (`auth/googleConsent.ts`, key `orivo.googleConsent`) before the Google redirect, `GoogleCallback` sends it in `POST /api/auth/google` and clears it; `PRIVACY_POLICY_NOT_ACCEPTED` returns to `/login?error=PRIVACY_POLICY_NOT_ACCEPTED` (state `from` kept) with a localized message and a highlighted checkbox. Visuals pending the Claude Design. Must ship with the backend.
Change Requests (US-24, epic-4): `components/changeRequests/ChangeRequestSection` (list on both project detail screens; "New" only for the customer at BUILD/HANDOVER with ACTIVE/COMPLETED) and `ChangeRequestForm` on `/app/projects/{id}/change-requests/new`; limits, client validation and create errors by `code` (`cr.errors.*`) in `data/changeRequest.ts`; API in `api/changeRequests.ts`. Detail: `app/screens/ChangeRequestDetail` on `/{app|admin}/projects/{projectId}/change-requests/{crId}` (404 not found, 403 access denied; attachments as authenticated blobs); US-25..30 action panels go into its `cr-actions` slot (rendered only for an ACTIVE CR of a non-cancelled project). `ADMIN_CR_CREATED` opens the admin detail.
CR actions (US-25/26): panels in `components/changeRequests/` share `useCrAction` (`CrActionProps`: the action response replaces the loaded CR; errors by `code` via `data/changeRequestActions.ts`, stale codes reload). The owner price decision sends the displayed `price`/`deposit`; 409 `PRICE_CHANGED` reloads and needs a new click. `CR_REJECTED`/`CR_PRICE_ESTIMATED` open the customer detail.
- CR appendix (US-27..29): `components/changeRequests/AppendixSection` (viewer whenever `appendixAvailable`, `components/PdfViewer` + `hooks/usePdfBlob`, shared with the contract view), `AppendixGeneration` (waiting / admin retry), `AppendixSigning` (owner; `components/SigningForm`, shared with `SigningControls`), `AppendixIdentity` (admin; `components/IdentityVerification`, shared with `VerifyIdentityBlock`). An action answering `CONFIRM_CONTRACT_GENERATING` is followed by a reload (generation runs after commit).
- CR Orivo sign and money (US-30): `components/changeRequests/AppendixOrivoSign` + `AppendixSignedInfo` (deposit invoice); the signature pad/submit is `components/OrivoSigning` (shared with `OrivoSignPanel`); authenticated PDF downloads use `components/DownloadPdfButton`. `project.paid` includes CR deposits: compare with `price` only via `data/projectBalance.ts` (`ownPaid`, `paidPercent`). CR invoices show `changeRequestCode` via `data/invoiceLabel.ts`.
Money inputs (BUG-090): `formatMoneyInput(raw, currency, previous)` / `parseMoneyInput(value, currency)`: `.` groups thousands (VND also accepts a typed `,`), `,` is the decimal mark for non-VND; unreadable text (`-1`, `100.5`, third decimal) stays as typed and parses to NaN; show a field error (`invalidAmountKey`) and never send NaN. Test them key by key. Sibling elements need distinct keys (BUG-089: `key={`identity-${cr.id}`}`, not `cr.id` twice).
Behaviour changes of sprint 8 bug fixes (2026-12-18):
- BUG-107: dashboard "Paid" (`components/dashboard/PaymentTotals`) reads `GET /api/invoices/stats` `byCurrency[c].totalPaid` like the Payments page (VND/USD separate); its "of {n}" is paid + `upcomingAmount`. A failed stats call shows an inline retry, the rest of the dashboard still renders.
- BUG-110: "Handed over" tab = `isHandedOver` (`data/projectNextAction.ts`): status COMPLETED and `stageFromStep(step) === 'HANDOVER'`. COMPLETED rows left on BUILD/CONFIRM steps are only in "All"; tab counts use the same predicate.
- BUG-118: new-CR attachments are validated per file (`splitPickedFiles`, `data/changeRequest.ts`): valid files are kept, each refused file is listed with its reason (empty, over 20 MB, wrong type, over 10 files); the list no longer blocks sending (Dismiss only clears it).
- BUG-122: the sign form (`SignerInfoPanel`) hides the "CCCD: 12 chữ số." hint; the 12-digit check and error stay. Passport/other hints remain.
- BUG-127: after an appendix signature the signing card is replaced by `components/changeRequests/AppendixSignSuccess` (`cr.sign.successTitle/successNext*`), in the CR detail and in the Contract tab pane.
- BUG-134: a COMPLETED project shows 100% (`displayProgress`, `data/projectStep.ts`) in the stage card, the customer project list and the dashboard cards; the API value is not trusted for COMPLETED. Admin screens still show the API value.
Not yet implemented: BUILD-stage steps.
- US-60 project detail tabs (`components/projectDetail/`): both detail screens are header + current-stage card + `ProjectDetailTabs` (`info|contract|progress|change-requests`, `?tab=`); `useProjectTab` applies `defaultTabFor(step)` only when the URL has no valid tab. Panels mount on first visit and stay hidden, so never unmount the screen on a refetch (`loading && !project`). `.../change-requests/:crId` renders the same screen with `ScreenChangeRequestDetail embedded` in the CR tab. The contract tab and the `/contract` route share `ContractWorkspace`. The Contract tab is `projectDetail/contract/ContractDocumentsPanel` (US-61: `GET /api/projects/{id}/contract-documents`, list + the chosen document; the main contract renders the existing `ContractPanel`, an appendix renders `AppendixDocumentPane` with the CR signing actions). The progress tab is `ProgressPanel` (customer) and `AdminProgressUpload` (admin), both showing `progress/ProgressView` (board, backlog, epics, task dialog); render uploaded Markdown only with `progress/SafeMarkdown`.
- US-68: admin "Mark as paid" is `components/invoices/MarkAsPaidButton` (confirm dialog; 409 = already paid) on admin Payments, `invoices/ProjectInvoices` (admin project detail) and the CR's `AppendixSignedInfo`; reuse it on any new admin invoice view. How an invoice was paid: `data/paymentMethod.ts`.
- US-62: admin Progress tab is `projectDetail/AdminProgressUpload` (`api/progress.ts`, rules in `data/progressUpload.ts`); `useAsync` treats `data: null` as an error: wrap such responses.
- US-67: `step` is the only lifecycle field of projects and CRs (never null, includes `BUILD`/`HANDOVER`); no API response has `stage`. Derive it with `stageFromStep` (`data/projectStep.ts`); `ProjectStage` remains only for the admin `?stage=` filter and dashboard `pipelineCounts` keys. `CONFIRM_CONTRACT_SIGNED`/`_AWAITING_ORIVO_SIGN` are deprecated (labels kept).
- A new application starts at step `REQUIREMENT_ANALYSIS`. Steps of other stages are defined later.
- Stage `CONFIRM` price steps: `CONFIRM_PRICE_ESTIMATING`, `CONFIRM_PRICE_WAITING_CONFIRMATION`, `CONFIRM_PRICE_CONFIRMED`, `CONFIRM_PRICE_RE_ESTIMATE`. `CONFIRM_PRICE_CONFIRMED` auto-continues to `CONFIRM_CONTRACT_GENERATING`. The price is locked once confirmed.
- Contract steps: `CONFIRM_CONTRACT_GENERATING`, `CONFIRM_CONTRACT_AWAITING_CUSTOMER_SIGN`, `CONFIRM_CONTRACT_AWAITING_IDENTITY_VERIFICATION`, (`CONFIRM_CONTRACT_AWAITING_ORIVO_SIGN`, deprecated, unreachable), `CONFIRM_CONTRACT_SIGNED`. After an Orivo admin signs (only once an admin verified the customer identity), step `BUILD`.
- Customer UI: e-signature drawn on a canvas (mouse, touch, touchpad) exported as PNG; an "I agree" checkbox; the contract PDF is viewable before signing.
- Admin UI: "Verify identity" action (any `ADMIN`) at the identity step; admin e-sign (any `ADMIN`), enabled only after the identity is verified.
- The PDF is downloaded through an authenticated endpoint (via `apiClient` with the Bearer token, as a blob; no plain link).
- Design: https://claude.ai/artifact/5knuV3XQwridwbyxdCRqyQ#type (user is updating it). Contract fields/endpoints must exist in `../openapi.yaml` before implementation (else Blocked + note).

## UI v2 customer shell (epic-7, US-70/71)
`/app/*` renders `app/shell/CustomerShell` inside `V2Root` (components in `components/ui/`, tokens scoped under `.v2`): 96 px `CustomerRail` (top bar at <= 820 px; sections in `shell/navConfig.ts`), `CustomerHeader` (breadcrumb, team-chat toggle, `BellPopover`). The chat is the existing `ChatWidget embedded` (no floating button; header button toggles it via `useChatWidget`). No search, dark-mode or language controls in the customer app (G5-G7). Admin shell and the old-look login are unchanged. FROZEN after US-71: shared `components/ui/*`, `v2.css`, `app/shell/*`, route/nav config change only through a small dedicated PR.

## Phone layout of the customer app (epic-12, sprint 11)
At <= 820px `CustomerShell` swaps the rail and header for `shell/mobile/` (`MobileTopBar`, `BottomNav`, `mobile.css`); `main` is the scroller. Screens branch with `useIsCompact()` (false without `matchMedia`; tests use `stubCompact()` from `src/test/compact.ts`) or the `compact:` variant; desktop and admin stay unchanged. Sub-pages set the top bar title with `useShellTitle` / `useShellBack`; page containers use `v2-page`; `v2-hide-compact` hides a `.v2-btn` (the unlayered button rule beats `compact:hidden`). `ui/Dialog` becomes a bottom sheet through `SheetContext`. Theme is in the top bar, UI language and Sign out in Settings.

## Brand
Orivo. Logo SVGs in `public/logo/` (source: `../brand/`), favicon `public/favicon.svg` = app icon. Use `OrivoLockup` (wordmark, min width 72px) and `OrivoMark` (app icon) from `components/shared.tsx`; Tailwind preflight ignores the img `height` attribute, so size with style/classes. New project codes start `ORV-`; older projects keep `FIS-` codes: show codes as received, never parse the prefix.

## Styling
- Reality: Tailwind v4 is installed and imported, but about 95% of existing UI uses inline `style={{}}` with CSS variables from `src/index.css` and shared primitives in `components/shared.tsx`; responsive behaviour via `rsp-*` classes.
- Rule for new/changed code: use Tailwind utilities and the existing CSS variables/tokens; no new hard-coded colours. Do not mass-convert existing screens inside unrelated subtasks. Keep new UI responsive, with loading/empty/error/validation states and accessible (real `button`/`a`, labels, ARIA).
- User-facing strings go through `makeT` / `src/data/i18n.ts` (vi + en).

## Code conventions
- TypeScript: no `any`; `tsconfig.app.json` has no `"strict": true`, so write strict-safe code (null checks, typed props) anyway. `verbatimModuleSyntax` (use `import type`), `erasableSyntaxOnly` (no enums/namespaces), unused locals/params are errors.
- Hooks rules enforced by `eslint-plugin-react-hooks`; avoid `eslint-disable` for deps. Function components, PascalCase components, camelCase hooks (`useX`), one component per file where practical.
- Formatting by Prettier (`.prettierrc`); run `npm run lint` and `npm run build` before finishing.
- Mutations: always try/catch and show feedback (no silent unhandled rejections). `window.confirm` is the current pattern for destructive actions.

## Testing rules
Add Vitest + RTL tests (co-located `*.test.ts(x)`) for new logic and components; a subtask is Done only when build, lint and tests pass (DoD in `d3d-conventions`).

## Env vars (`.env`, read via `import.meta.env`, typed in `src/vite-env.d.ts`)
| Var | Use |
|---|---|
| `VITE_API_BASE_URL` | axios baseURL and SockJS host |
| `VITE_GOOGLE_CLIENT_ID` | Google OAuth sign-in URL |
`.env` is git-ignored (local only): set up with `cp .env.example .env` and fill in values; `.env.example` is the tracked template. Never put secrets in `VITE_*` vars (they ship to the browser).
`SITE_URL` (build-time, optional, not `VITE_`; US-98): public origin for canonical/OG/sitemap, default `https://orivo.asia`, normalized by `src/config/siteUrl.ts` (trailing slash stripped, invalid/empty -> default + `[seo]` warning). A Vite plugin replaces `%SITE_URL%` in `index.html` (static VI meta/OG/Twitter); `public/og-image.png` is the real 1200x630 image (team art + logo + VI headline); JSON-LD logo is `public/logo/orivo-app-icon-512.png`.
Both vars are required (BUG-070): `vite build` throws `[env-check] Missing or empty required env var(s): ...` when one is missing/empty/`<placeholder>`; `vite` dev only warns; vitest (own `vitest.config.ts`) is unaffected. Logic in `src/config/envCheck.ts` (unit-tested), called from `vite.config.ts` with `loadEnv` (process env / Docker build args override `.env`). Add new required vars to `REQUIRED_ENV_VARS`.

## Boundaries
Work only in `orivo-ui/` (plus own subtask rows in `../boards/sprint-{n}/US-{k}.md`). Never enter `/OS` or `/test`. Design links: `../CLAUDE.md` ("Claude Design links"). Git: branch `feat|hotfix/{ticket}`, commit `feat|hotfix: {message}`, PR via `gh`, never merge, never commit to main/develop.

## Known issues
1. Test coverage is minimal (stage/step helpers, activity labels, contract components).
   `npm run lint` has pre-existing errors; do not add new ones.
2. Inline-style dominance vs Tailwind; large files (screens up to ~600 lines, `i18n.ts` ~1560).
3. Tokens in `localStorage`.
4. Unused code: `authApi.refresh`; `data/mock.ts` still feeds `STAGES` in production screens.
5. `useAsync` has no abort/dedupe/cache; `PayOsModal` polls full `GET /api/invoices`.
6. Admin actions (advance stage, assign lead, mark notification read) lack catch; no error boundary or toast system.
7. Theme and language are not persisted; accessibility not audited (clickable `div` rows).
