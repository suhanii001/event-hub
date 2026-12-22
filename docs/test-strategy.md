# Booking Management Test Strategy

Input: `docs/test-scenarios.md` (42 scenarios)

## Distribution

| Layer | Scenarios | Count | Focus | Approx. runtime |
|---|---|---:|---|---|
| Unit | TC-103, TC-104, TC-405 | 3 | Reference format, collision handling, title-prefix edge cases | Seconds |
| API/Integration | TC-101, TC-102, TC-105–TC-109, TC-202–TC-205, TC-301–TC-308, TC-403, TC-404 | 21 | Persistence, auth/ownership, FIFO, seats, validation, and server contracts | 10–30 seconds |
| Component | TC-007, TC-008, TC-406, TC-501–TC-505 | 8 | Refund logic/timer and isolated bookings-page states | 5–15 seconds |
| E2E | TC-001–TC-006, TC-201, TC-401, TC-402, TC-506 | 10 | Critical booking, cancellation, navigation, and cross-user journeys | 2–5 minutes |
| **Total** | | **42** | | |

Use a pyramid: broad API and unit coverage, focused component coverage, and a small set of critical browser journeys. Multi-layer checks mentioned below do not change the primary assignment counts.

## Layer Assignments and Source References

Source references below are from the EventHub implementation: `backend/src/services/bookingService.js`, `backend/src/validators/bookingValidator.js`, `backend/src/routes/bookingRoutes.js`, `backend/src/repositories/bookingRepository.js`, `frontend/app/bookings/page.tsx`, `frontend/app/bookings/[id]/page.tsx`, `frontend/app/events/[id]/page.tsx`, and `frontend/components/bookings/BookingCard.jsx`.

### Unit

| IDs | Assignment | Functions / files |
|---|---|---|
| TC-103 | Check the reference pattern and title initial | `randomRef(eventTitle)` in `bookingService.js` |
| TC-104 | Force collisions and verify uniqueness retry/fallback behavior | `generateUniqueRef(eventTitle)` with mocked `bookingRepository.findByRef` |
| TC-405 | Exercise lowercase, uppercase, numeric, and whitespace-initial titles | `randomRef(eventTitle)` in `bookingService.js` |

**Rationale:** These cases target deterministic formatting and collision behavior. Mock repository lookup rather than starting an API or browser for each case. TC-405's expected treatment of a leading whitespace is not clearly defined; settle the rule before asserting a particular result.

### API/Integration

| IDs | Assignment | Functions / endpoints |
|---|---|---|
| TC-101 | Enforce the nine-booking FIFO limit | `POST /api/bookings`; `bookingService.createBooking()` |
| TC-102 | Ensure pruning a booking does not mutate/delete its static event | `POST /api/bookings`; `bookingService.createBooking()` and event persistence |
| TC-105 | Verify booking updates available-seat behavior | `POST /api/bookings`; event availability query |
| TC-106 | Verify dynamic event availability is user-specific | Event query plus `bookingRepository.getBookedQuantitiesForEvents()` |
| TC-107 | Verify static event availability uses stored value | Event query and `bookingService.createBooking()` |
| TC-108 | Verify status is set to confirmed and cannot be client-overridden | `POST /api/bookings`, `bookingController.createBooking()` |
| TC-109 | Verify cancellation restores computed availability | `DELETE /api/bookings/:id`; `bookingService.cancelBooking()` |
| TC-202 | Deny cross-user cancellation without changing booking or seats | `DELETE /api/bookings/:id`; ownership check in `cancelBooking()` |
| TC-203 | Require authentication on booking endpoints | Protected routes in `bookingRoutes.js` |
| TC-204 | Ignore/reject client-supplied ownership fields | `POST /api/bookings`; authenticated `req.user.userId` passed by controller |
| TC-205 | Clear only the authenticated user's bookings | `DELETE /api/bookings`; `clearAllBookings()` / `deleteAllForUser()` |
| TC-301, TC-302 | Reject quantities below 1 or above 10 | `validateCreateBooking` in `bookingValidator.js` |
| TC-303 | Reject requests exceeding available seats | `bookingService.createBooking()` / `InsufficientSeatsError` |
| TC-304–TC-307 | Validate name, email, phone, and required fields | `validateCreateBooking` in `bookingValidator.js` |
| TC-308 | Return not-found/4xx when cancelling a nonexistent booking | `bookingService.cancelBooking()` / repository lookup |
| TC-403 | Prevent overselling the final seat | `POST /api/bookings`; seat availability check in `createBooking()` |
| TC-404 | Verify limit behavior at bookings 8, 9, and 10 | `bookingService.createBooking()` and FIFO repository methods |

**Rationale:** API/integration tests are the most direct layer for HTTP status/body, validation middleware, authentication, user isolation, persistence, FIFO behavior, and seat calculations. Seed exact database state and verify both booking rows and event availability. TC-204 should verify that ownership comes from the authenticated identity; if unsupported body fields are intentionally ignored rather than rejected, assert no privilege change rather than requiring a specific rejection response.

### Component

| IDs | Assignment | Component / behavior |
|---|---|---|
| TC-007, TC-008, TC-406 | Refund result for quantity 1, quantity >1, and boundary quantity 2 | `RefundEligibility` in `frontend/app/bookings/[id]/page.tsx` |
| TC-501 | Empty bookings state and hidden clear control | `BookingsContent` in `frontend/app/bookings/page.tsx` |
| TC-502, TC-503 | Sandbox warning visible at high count and hidden at low count | Bookings page conditional banner |
| TC-504 | Spinner-to-result timer transition | `RefundEligibility` state machine |
| TC-505 | Clear All visibility in empty and populated states | `BookingsContent` in bookings page |

**Rationale:** These assertions exercise local rendering, conditional visibility, and client-side state. Use mocked query data and fake timers for the four-second refund delay; avoid logging in and waiting four real seconds in each test. TC-501 and TC-505 may share component fixtures but retain assertions for both zero and nonzero data.

### E2E

| IDs | Assignment | Journey / source |
|---|---|---|
| TC-001, TC-002 | One-ticket and multi-ticket booking happy paths | Event detail booking form through confirmation |
| TC-003, TC-004 | Confirmation-to-bookings navigation and booking detail view | Booking confirmation, `/bookings`, `/bookings/:id` |
| TC-005 | Cancel an individual booking and verify it is removed | Detail page, confirmation UI, cancellation outcome |
| TC-006 | Clear all current user's bookings | Bookings list and empty-state outcome |
| TC-201 | Cross-user detail access renders Access Denied and reveals no booking data | Two authenticated sessions; booking detail 403 UI branch |
| TC-401, TC-402 | Quantity boundaries at 1 and 10 through actual booking form | Event detail quantity controls and successful confirmation |
| TC-506 | Confirmation card actions route to bookings and event browsing | Full booking confirmation and both navigation actions |

**Rationale:** These tests justify a real browser because they verify cross-page behavior, form interaction, authentication state, or user-visible integration. Keep API status validation and data-heavy boundary setup out of E2E where possible.

## Contested Assignments

- **TC-001/TC-002 (E2E with lower-layer checks):** The end-to-end booking and confirmation journey is critical, but exact price multiplication and quantity validation should also be checked at API/unit level where deterministic. E2E should assert the displayed confirmation and total, not exhaustively repeat every arithmetic case.
- **TC-005 and TC-109:** TC-005 verifies that cancellation works from the user journey; TC-109 is the focused API/integration assertion for seat restoration. The UI journey alone is not a reliable way to distinguish a deleted booking from correct inventory restoration.
- **TC-007/TC-008/TC-406/TC-504:** Refund eligibility is frontend-only. Component tests verify the single/multi-ticket branches and timer; no backend test is needed for this rule. Keep one broader E2E check only if refund controls are part of a critical release flow.
- **TC-101/TC-404:** FIFO is service/database behavior. API/integration setup can create exact booking ages and verify the row removed; E2E setup of 9 bookings would be slow and brittle.
- **TC-201/TC-202:** Test the ownership boundary at both API and UI: TC-202 proves the server returns forbidden and does not mutate; TC-201 proves the UI presents the expected access-denied state.
- **TC-301/TC-302/TC-304–TC-307:** Input validation belongs at API level, even though some cases mention UI feedback. Add a small component test only if there is client-side validation behavior not covered by the API contract.
- **TC-502/TC-503/TC-505:** Warning and control visibility are presentation rules, best covered with component tests at low/high counts, not full user sessions.
- **TC-403:** Keep the primary test at API level to prove no oversell and no negative availability. A concise UI check that sold-out events cannot be booked may be included in an existing E2E journey.

## Anti-Patterns and Scenario Notes

- The scenario file suggests E2E for several pure UI or API behaviors (refund timer, FIFO, quantity rejection, and seat limits). Push these to component/API tests as assigned above.
- Do not use a shared external account or hard-coded credentials. Use isolated test users and clean up their bookings/events.
- TC-104 proposes 20 bookings while the user limit is 9. Unit-test collision retry deterministically with a mocked reference lookup; do not make 20 persistent bookings to test reference uniqueness.
- TC-102 wording should distinguish preserving a static event from pruning a booking that references it; FIFO is a booking rule, static-event immutability is an event rule.
- TC-105's phrase “seat count reduces immediately” needs to follow the implementation's distinction between static stored availability and dynamic per-user computed availability. Assert the appropriate model per event type rather than assuming both are persisted identically.
- TC-204 should specify whether extra ownership fields are rejected or ignored. Either way, they must never override the authenticated user.

## Priority

1. **P0:** TC-001–TC-006 critical booking/manage journeys; TC-101 FIFO; TC-105/TC-106/TC-109 seat behavior; TC-201–TC-205 security; TC-301–TC-303 and TC-307 validation/availability; TC-403 final-seat boundary.
2. **P1:** TC-007/TC-008/TC-102–TC-104/TC-107/TC-108/TC-304–TC-308; TC-401/TC-402/TC-404/TC-406; TC-502/TC-504–TC-506.
3. **P2:** TC-503 low-count banner plus remaining non-critical UI and reference edge coverage.
