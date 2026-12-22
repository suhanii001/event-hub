# Booking Management Test Scenarios

### TC-001: Book one ticket successfully
**Category**: Happy Path
**Priority**: P0
**Preconditions**: A logged-in user has selected an event with at least one available seat.
**Steps**:
1. Navigate to the event detail page.
2. Confirm the quantity is 1.
3. Enter a valid full name, email, and phone number.
4. Click the confirm booking button.
**Expected Results**:
- A confirmation card appears.
- The booking reference is displayed.
- The booked quantity and total price are correct.
- The confirmation booking status is "confirmed".
**Business Rule**: Booking quantity is 1-10; total price equals event price times quantity.
**Suggested Layer**: E2E

### TC-002: Book multiple tickets successfully
**Category**: Happy Path
**Priority**: P0
**Preconditions**: A logged-in user has selected an event with at least 10 available seats.
**Steps**:
1. Increase the ticket quantity to 5.
2. Fill in valid customer details.
3. Confirm the booking.
**Expected Results**:
- The booking is created for 5 tickets.
- The total price equals 5 times the event price.
- Available seats are reduced by 5.
- A new unique booking reference is shown.
**Business Rule**: Quantity must be from 1 to 10 and price is calculated per ticket.
**Suggested Layer**: E2E

### TC-003: View My Bookings after confirmation
**Category**: Happy Path
**Priority**: P0
**Preconditions**: The user has just created a confirmed booking.
**Steps**:
1. Click "View My Bookings".
2. Locate the new booking card.
**Expected Results**:
- The user is on `/bookings`.
- The booking card shows the event, customer details, quantity, total price, status, and reference.
- The new booking is present in the list.
**Business Rule**: Each user sees only their own bookings.
**Suggested Layer**: E2E

### TC-004: Open booking details
**Category**: Happy Path
**Priority**: P0
**Preconditions**: The logged-in user owns at least one booking.
**Steps**:
1. Navigate to `/bookings`.
2. Click "View Details" on a booking.
**Expected Results**:
- The detail page is `/bookings/:id`.
- The page shows booking reference, event title, quantity, customer details, total price, and event details.
**Business Rule**: Users can view and manage all details of their own bookings.
**Suggested Layer**: E2E

### TC-005: Cancel an individual booking
**Category**: Happy Path
**Priority**: P0
**Preconditions**: The logged-in user owns a confirmed booking and is on its detail page.
**Steps**:
1. Click the cancel button.
2. Confirm cancellation if a confirmation dialog is present.
**Expected Results**:
- The booking is removed.
- The user is returned to a valid bookings or confirmation state.
- The canceled booking is no longer listed.
- Seats for that event are immediately released.
**Business Rule**: Booking deletion immediately frees the reserved seats.
**Suggested Layer**: E2E

### TC-006: Clear all bookings
**Category**: Happy Path
**Priority**: P0
**Preconditions**: The logged-in user has multiple bookings.
**Steps**:
1. Navigate to `/bookings`.
2. Click "Clear All Bookings".
3. Confirm the action if prompted.
**Expected Results**:
- All of the user's bookings are deleted.
- The bookings list becomes empty.
- Seats for affected events are restored for the user as applicable.
- Other users' bookings remain unchanged.
**Business Rule**: Clear All removes the current user's bookings only.
**Suggested Layer**: E2E

### TC-007: Check refund eligibility for a single ticket
**Category**: Happy Path
**Priority**: P1
**Preconditions**: The logged-in user owns a booking for exactly 1 ticket.
**Steps**:
1. Open the booking detail page.
2. Click "Check Refund Eligibility".
**Expected Results**:
- A refund spinner is visible for approximately 4 seconds.
- The final result is "Single-ticket bookings qualify for a full refund".
**Business Rule**: Quantity 1 is eligible for a full refund.
**Suggested Layer**: E2E

### TC-008: Check refund eligibility for a group booking
**Category**: Happy Path
**Priority**: P1
**Preconditions**: The logged-in user owns a booking for more than 1 ticket.
**Steps**:
1. Open the booking detail page.
2. Click "Check Refund Eligibility".
**Expected Results**:
- The refund spinner is visible for approximately 4 seconds.
- The result says the booking is non-refundable and includes the booked ticket count.
**Business Rule**: Quantity greater than 1 is not eligible for refund.
**Suggested Layer**: E2E

### TC-101: Enforce the nine-booking FIFO limit
**Category**: Business Rule
**Priority**: P0
**Preconditions**: The logged-in user has exactly 9 existing bookings.
**Steps**:
1. Record the oldest booking.
2. Create a tenth booking on an event with available seats.
**Expected Results**:
- The tenth booking is created successfully.
- The oldest booking is automatically deleted.
- The user has no more than 9 bookings.
- The oldest booking's seats are released.
**Business Rule**: Maximum 9 bookings per user, with FIFO pruning.
**Suggested Layer**: E2E

### TC-102: FIFO replacement preserves static events
**Category**: Business Rule
**Priority**: P1
**Preconditions**: The user has 9 bookings, including a static-event booking.
**Steps**:
1. Create a new booking.
2. Inspect the resulting static event and booking counts.
**Expected Results**:
- The oldest booking is pruned only when the limit is exceeded.
- Static events remain available and are not deleted or modified.
- Only the oldest booking is removed.
**Business Rule**: Booking FIFO is independent of static event immutability.
**Suggested Layer**: API

### TC-103: Validate the booking reference format
**Category**: Business Rule
**Priority**: P0
**Preconditions**: The logged-in user selects an event whose title starts with a letter.
**Steps**:
1. Complete a booking.
2. Read the generated booking reference.
**Expected Results**:
- The reference matches `[FIRST_LETTER]-[6_RANDOM_ALPHANUMERIC]`.
- The first letter exactly matches the uppercase first letter of the event title.
- The suffix contains 6 alphanumeric characters.
**Business Rule**: Booking reference format is first title character plus a hyphen and 6 random alphanumeric characters.
**Suggested Layer**: Unit

### TC-104: Generate unique booking references
**Category**: Business Rule
**Priority**: P1
**Preconditions**: The logged-in user creates multiple bookings for events with the same first title character.
**Steps**:
1. Create at least 20 bookings without violating the 9-booking FIFO limit.
2. Compare all retained references.
**Expected Results**:
- All booking references remain unique.
- Collision retries do not expose duplicate or malformed references.
**Business Rule**: Booking references are unique, with collision retry.
**Suggested Layer**: Unit

### TC-105: Seat availability decreases immediately
**Category**: Business Rule
**Priority**: P0
**Preconditions**: A static or dynamic event has a known available-seat count.
**Steps**:
1. Record available seats.
2. Create a booking for 3 tickets.
3. Reopen the event details.
**Expected Results**:
- Available seats decrease by exactly 3 immediately after confirmation.
- The event detail and event list reflect the updated count.
**Business Rule**: Seat count reduces immediately when a booking is confirmed.
**Suggested Layer**: E2E

### TC-106: Dynamic event availability uses this user's bookings
**Category**: Business Rule
**Priority**: P0
**Preconditions**: Two users exist and a dynamic event belongs to neither's static/shared set.
**Steps**:
1. User A books 2 seats for the dynamic event.
2. Switch to User B.
3. View availability for the same dynamic event.
**Expected Results**:
- User B sees availability based on total seats minus User B's own bookings, not User A's bookings.
- User A sees availability reduced by User A's booking quantity.
**Business Rule**: Dynamic event availability is computed per user from the user's booking quantities.
**Suggested Layer**: API

### TC-107: Static event availability uses the stored value
**Category**: Business Rule
**Priority**: P1
**Preconditions**: A static event has a fixed `availableSeats` field.
**Steps**:
1. Open a static event.
2. Create a booking.
3. Open the static event again.
**Expected Results**:
- Availability reflects the fixed static-event seat field and the booking behavior documented for static events.
- The static event remains immutable.
**Business Rule**: Static event `availableSeats` is stored in the database.
**Suggested Layer**: API

### TC-108: Booking status is always confirmed
**Category**: Business Rule
**Priority**: P1
**Preconditions**: The API or UI can create a booking.
**Steps**:
1. Create a valid booking.
2. Fetch it from the bookings list and detail endpoints.
**Expected Results**:
- The status is exactly "confirmed".
- No alternate status can be supplied or persisted during creation.
**Business Rule**: A booking's status is always confirmed.
**Suggested Layer**: API

### TC-109: Cancellation returns seats
**Category**: Business Rule
**Priority**: P0
**Preconditions**: An event has 10 available seats and the user owns a 3-ticket booking.
**Steps**:
1. Cancel the booking.
2. Reopen the event.
**Expected Results**:
- Available seats increase by 3.
- The total is restored to the pre-booking value.
**Business Rule**: Booking cancellation immediately frees reserved seats.
**Suggested Layer**: E2E

### TC-201: Prevent cross-user booking detail access
**Category**: Security
**Priority**: P0
**Preconditions**: User A owns a booking; User B is authenticated.
**Steps**:
1. Capture User A's booking ID.
2. Sign out or switch to User B.
3. Navigate directly to `/bookings/:userA_booking_id`.
**Expected Results**:
- Access is denied.
- An "Access Denied" or Forbidden response is shown.
- User B receives no booking details.
**Business Rule**: Cross-user access to bookings returns 403 Forbidden.
**Suggested Layer**: E2E

### TC-202: Prevent cross-user booking cancellation
**Category**: Security
**Priority**: P0
**Preconditions**: User A owns a booking; User B is authenticated.
**Steps**:
1. Send a DELETE request for User A's booking ID as User B.
**Expected Results**:
- The API returns 403 Forbidden or Access Denied.
- The booking remains unchanged.
- No seats are released.
**Business Rule**: Users cannot manipulate another user's bookings.
**Suggested Layer**: API

### TC-203: Reject booking APIs without authentication
**Category**: Security
**Priority**: P0
**Preconditions**: A valid event ID and booking payload are available; the request has no JWT.
**Steps**:
1. Call the bookings list, detail, or create endpoints without a token.
**Expected Results**:
- The API returns 401 Unauthorized.
- No protected booking data or mutation is returned.
**Business Rule**: Booking endpoints require authentication.
**Suggested Layer**: API

### TC-204: Reject tampered user or event ownership
**Category**: Security
**Priority**: P0
**Preconditions**: User A is authenticated and has a valid event ID.
**Steps**:
1. Submit a booking payload containing a different user ID or event ID.
2. Submit the request through the API.
**Expected Results**:
- Server-side identity determines the owner.
- Cross-user or unsupported ownership fields are rejected or ignored.
- No booking is created for an unauthorized user.
**Business Rule**: Each user's data is isolated and server-side authorization is enforced.
**Suggested Layer**: API

### TC-205: Prevent cross-user clear-all deletion
**Category**: Security
**Priority**: P0
**Preconditions**: User A and User B each own at least one booking.
**Steps**:
1. Sign in as User B.
2. Call the clear-all bookings endpoint.
**Expected Results**:
- Only User B's bookings are deleted.
- User A's bookings remain unchanged.
**Business Rule**: Clear All operates within the authenticated user's sandbox.
**Suggested Layer**: API

### TC-301: Reject quantity below 1
**Category**: Negative
**Priority**: P0
**Preconditions**: A valid event and authenticated user are available.
**Steps**:
1. Attempt to set ticket quantity to 0 or submit quantity 0 through the API.
**Expected Results**:
- The booking is not created.
- The UI prevents confirmation or shows a validation error.
- Available seats remain unchanged.
**Business Rule**: Booking quantity must be at least 1.
**Suggested Layer**: API

### TC-302: Reject quantity above 10
**Category**: Negative
**Priority**: P0
**Preconditions**: A valid event has more than 10 available seats.
**Steps**:
1. Attempt to select 11 tickets or submit quantity 11 via the API.
**Expected Results**:
- The booking is not created.
- The UI prevents quantity above 10 or displays validation feedback.
**Business Rule**: Booking quantity cannot exceed 10.
**Suggested Layer**: API

### TC-303: Reject insufficient seat availability
**Category**: Negative
**Priority**: P0
**Preconditions**: An event has fewer seats available than the requested quantity.
**Steps**:
1. Submit a booking for more tickets than are available.
**Expected Results**:
- The API returns HTTP 400.
- The message indicates insufficient seats.
- No booking is created and available seats do not change.
**Business Rule**: A booking cannot exceed available seats.
**Suggested Layer**: API

### TC-304: Validate customer name
**Category**: Negative
**Priority**: P1
**Preconditions**: A valid event is selected.
**Steps**:
1. Submit bookings with empty, 1-character, or whitespace-only names.
**Expected Results**:
- Each invalid request is rejected with validation details.
- No booking reference is generated.
**Business Rule**: Customer name must contain at least 2 characters.
**Suggested Layer**: API

### TC-305: Validate customer email
**Category**: Negative
**Priority**: P1
**Preconditions**: A valid event is selected.
**Steps**:
1. Submit malformed values such as empty, `user`, or `user@` in the customer email field.
**Expected Results**:
- The booking is rejected.
- Validation identifies the email field.
- The API/UI does not create a booking.
**Business Rule**: Customer email must be in valid email format.
**Suggested Layer**: API

### TC-306: Validate customer phone
**Category**: Negative
**Priority**: P1
**Preconditions**: A valid event is selected.
**Steps**:
1. Submit phone values containing fewer than 10 digits or no digits.
**Expected Results**:
- The booking is rejected with validation feedback.
- No booking is created.
**Business Rule**: Customer phone must contain at least 10 digits.
**Suggested Layer**: API

### TC-307: Reject missing required booking fields
**Category**: Negative
**Priority**: P0
**Preconditions**: An authenticated user has a valid event ID.
**Steps**:
1. Submit the create-booking API without event ID, name, email, phone, or quantity.
**Expected Results**:
- The API returns HTTP 400 with validation details.
- No booking or seat change occurs.
**Business Rule**: Event and customer fields are required for booking creation.
**Suggested Layer**: API

### TC-308: Reject cancellation of a nonexistent booking
**Category**: Negative
**Priority**: P1
**Preconditions**: The user is authenticated.
**Steps**:
1. Call DELETE `/api/bookings/99999999`.
**Expected Results**:
- The API returns a not-found or appropriate 4xx response.
- No other booking or seat availability is affected.
**Business Rule**: Only an existing booking can be canceled.
**Suggested Layer**: API

### TC-401: Quantity boundary at 1
**Category**: Edge Case
**Priority**: P1
**Preconditions**: The event has at least 1 available seat.
**Steps**:
1. Select exactly 1 ticket and complete the booking.
**Expected Results**:
- The booking is created.
- Available seats decrease by 1.
- Refund eligibility is offered as refundable.
**Business Rule**: 1 is the minimum valid quantity and is the refund boundary.
**Suggested Layer**: E2E

### TC-402: Quantity boundary at 10
**Category**: Edge Case
**Priority**: P1
**Preconditions**: The event has at least 10 available seats.
**Steps**:
1. Select exactly 10 tickets and complete the booking.
**Expected Results**:
- The booking is created.
- Available seats decrease by exactly 10.
- The booking is marked non-refundable.
**Business Rule**: 10 is the maximum valid quantity.
**Suggested Layer**: E2E

### TC-403: Booking consumes the final available seat
**Category**: Edge Case
**Priority**: P0
**Preconditions**: An event has exactly 1 available seat.
**Steps**:
1. Book 1 seat.
2. Attempt to reopen or submit another booking.
**Expected Results**:
- The successful booking leaves 0 available seats.
- A subsequent booking receives insufficient-seats HTTP 400.
- The unavailable event cannot be booked normally.
**Business Rule**: Available seats cannot become negative.
**Suggested Layer**: E2E

### TC-404: Eighth, ninth, and tenth booking behavior
**Category**: Edge Case
**Priority**: P1
**Preconditions**: The user starts with fewer than 9 bookings.
**Steps**:
1. Create enough valid bookings to reach 8.
2. Create the 9th.
3. Create the 10th.
**Expected Results**:
- The 8th and 9th remain visible.
- The 10th succeeds and removes only the oldest of the original bookings.
- The retained count stays at 9.
**Business Rule**: FIFO pruning starts only after the 9-booking limit is exceeded.
**Suggested Layer**: E2E

### TC-405: Booking reference first-letter boundary
**Category**: Edge Case
**Priority**: P1
**Preconditions**: Events exist with titles beginning with lowercase, uppercase, digit, or whitespace.
**Steps**:
1. Create one booking for each type of title.
2. Inspect every reference.
**Expected Results**:
- Lettered titles produce an uppercase first-letter prefix.
- Titles beginning with whitespace or digits are handled consistently and not allowed to produce an undocumented malformed prefix.
- The reference always follows the documented alphanumeric pattern.
**Business Rule**: Reference first letter comes from the event title and is uppercase.
**Suggested Layer**: Unit

### TC-406: Two-ticket refund boundary
**Category**: Edge Case
**Priority**: P1
**Preconditions**: The user owns a booking for exactly 2 tickets.
**Steps**:
1. Open booking details and check refund eligibility.
**Expected Results**:
- The booking is non-refundable.
- The result identifies 2 group tickets.
**Business Rule**: Any quantity above 1 is a non-refundable group booking.
**Suggested Layer**: E2E

### TC-501: Empty bookings state
**Category**: UI State
**Priority**: P1
**Preconditions**: The authenticated user has no bookings.
**Steps**:
1. Navigate to `/bookings`.
**Expected Results**:
- An empty-state message is shown.
- The Clear All control is hidden.
- No booking cards are rendered.
**Business Rule**: UI state corresponds to the user's booking count.
**Suggested Layer**: E2E

### TC-502: Sandbox warning at the high-booking threshold
**Category**: UI State
**Priority**: P1
**Preconditions**: The user has 8 or 9 bookings.
**Steps**:
1. Navigate to `/bookings`.
**Expected Results**:
- The sandbox limit banner is visible.
- The message warns that the sandbox holds up to 9 bookings.
**Business Rule**: The bookings page shows a conditional warning near or at the 9-booking limit.
**Suggested Layer**: E2E

### TC-503: Sandbox warning remains hidden at a low count
**Category**: UI State
**Priority**: P2
**Preconditions**: The user has fewer than 5 bookings.
**Steps**:
1. Navigate to `/bookings`.
**Expected Results**:
- The sandbox warning is not displayed.
- Booking cards render normally.
**Business Rule**: Low-count bookings do not show the sandbox warning.
**Suggested Layer**: E2E

### TC-504: Refund spinner and result transitions
**Category**: UI State
**Priority**: P1
**Preconditions**: A booking detail page is open.
**Steps**:
1. Click "Check Refund Eligibility".
2. Observe the page during the check and after the 4-second delay.
**Expected Results**:
- `#refund-spinner` appears immediately.
- `#refund-result` is initially absent or hidden.
- After approximately 4 seconds, the spinner is hidden and the result is shown.
**Business Rule**: Refund eligibility uses a 4-second client-side spinner.
**Suggested Layer**: E2E

### TC-505: Clear All control visibility
**Category**: UI State
**Priority**: P1
**Preconditions**: Test one user with zero bookings and one with bookings.
**Steps**:
1. Open `/bookings` for the zero-booking user.
2. Open `/bookings` for the user with bookings.
**Expected Results**:
- Clear All is hidden for zero bookings.
- Clear All is visible at the top of the list when one or more bookings exist.
**Business Rule**: Clear All is an available action only when bookings exist.
**Suggested Layer**: E2E

### TC-506: Booking confirmation and browse actions
**Category**: UI State
**Priority**: P1
**Preconditions**: A booking has just been confirmed.
**Steps**:
1. Inspect the confirmation card.
2. Use "View My Bookings".
3. Return to the event list using "Browse Events".
**Expected Results**:
- The confirmation card exposes both valid navigation actions.
- Each action routes to the correct page.
- Available seats reflect the completed booking.
**Business Rule**: Users can navigate from confirmation to bookings or event browsing.
**Suggested Layer**: E2E
