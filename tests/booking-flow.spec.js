import { randomUUID } from 'node:crypto';
import { test, expect } from '@playwright/test';

const BASE_URL = 'https://eventhub.rahulshettyacademy.com';
const CUSTOMER_NAME = 'EventHub E2E Tester';
const CUSTOMER_PHONE = '9876543210';

function createTestUser() {
  const id = randomUUID();
  return {
    email: `booking-e2e-${id}@example.com`,
    password: `EventHub!${id.slice(0, 8)}1`,
  };
}

async function registerUser(page, { email, password }) {
  await page.goto(`${BASE_URL}/register`);
  await page.getByTestId('register-email').fill(email);
  await page.getByTestId('register-password').fill(password);
  await page.getByPlaceholder('Repeat your password').fill(password);
  await page.getByTestId('register-btn').click();
  await expect(page.getByTestId('user-email-display').first()).toHaveText(email);
}

async function openAvailableEvent(page, minimumSeats) {
  await page.goto(`${BASE_URL}/events`);
  const cards = page.getByTestId('event-card');
  await expect(cards.first()).toBeVisible();

  for (let index = 0; index < await cards.count(); index++) {
    const card = cards.nth(index);
    const cardText = await card.innerText();
    const seatCount = cardText.match(/(\d+)\s+seats? (?:available|left)/i);

    if (seatCount && Number(seatCount[1]) >= minimumSeats) {
      await card.getByTestId('book-now-btn').click();
      await expect(page).toHaveURL(/\/events\/\d+$/);
      return {
        eventTitle: (await page.getByRole('heading', { level: 1 }).innerText()).trim(),
      };
    }
  }

  throw new Error(`No listed event has at least ${minimumSeats} available seats`);
}

async function readAvailableSeats(page) {
  const text = await page.getByText('Available', { exact: true }).locator('..').innerText();
  const match = text.match(/(\d+)\s*\/\s*\d+\s*seats/i);
  if (!match) throw new Error(`Could not read available seats from: ${text}`);
  return Number(match[1]);
}

async function readUnitPrice(page) {
  const text = await page.getByText('Price per ticket', { exact: true }).locator('..').innerText();
  const match = text.match(/\$([\d,]+(?:\.\d{1,2})?)/);
  if (!match) throw new Error(`Could not read ticket price from: ${text}`);
  return Number(match[1].replace(/,/g, ''));
}

function formatPrice(amount) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

async function enterBookingDetails(page, email) {
  await page.getByLabel('Full Name').fill(CUSTOMER_NAME);
  await page.getByTestId('customer-email').fill(email);
  await page.getByPlaceholder('+91 98765 43210').fill(CUSTOMER_PHONE);
}

async function confirmBooking(page, quantity, unitPrice) {
  await page.getByRole('button', { name: 'Confirm Booking' }).click();
  await expect(page.getByRole('heading', { name: /Booking Confirmed/ })).toBeVisible();

  const bookingRef = (await page.locator('.booking-ref').innerText()).trim();
  expect(bookingRef).toMatch(/^[A-Z0-9]-[A-Z0-9]{6}$/);
  await expect(page.getByText('Customer', { exact: true }).locator('..')).toContainText(CUSTOMER_NAME);
  await expect(page.getByText('Tickets', { exact: true }).locator('..')).toContainText(String(quantity));
  await expect(page.getByText('Total', { exact: true }).locator('..')).toContainText(
    formatPrice(unitPrice * quantity),
  );
  return bookingRef;
}

test.describe('Booking flow', () => {
  test('TC-001: books one ticket and shows booking confirmation', async ({ page }) => {
    const user = createTestUser();
    await registerUser(page, user);
    await openAvailableEvent(page, 1);

    await expect(page.locator('#ticket-count')).toHaveText('1');
    const unitPrice = await readUnitPrice(page);
    await enterBookingDetails(page, user.email);
    await confirmBooking(page, 1, unitPrice);
  });

  test('TC-002: books five tickets and reduces the available seat count', async ({ page }) => {
    const user = createTestUser();
    await registerUser(page, user);
    const event = await openAvailableEvent(page, 10);
    const startingSeats = await readAvailableSeats(page);
    const unitPrice = await readUnitPrice(page);

    const incrementButton = page.getByRole('button', { name: '+' });
    for (let count = 1; count < 5; count++) {
      await incrementButton.click();
    }
    await expect(page.locator('#ticket-count')).toHaveText('5');
    await enterBookingDetails(page, user.email);
    await confirmBooking(page, 5, unitPrice);

    await page.reload();
    await expect(page.getByRole('heading', { level: 1, name: event.eventTitle })).toBeVisible();
    await expect.poll(() => readAvailableSeats(page)).toBe(startingSeats - 5);
  });

  test('TC-003: opens My Bookings from confirmation and finds the new booking', async ({ page }) => {
    const user = createTestUser();
    await registerUser(page, user);
    const { eventTitle } = await openAvailableEvent(page, 1);
    const unitPrice = await readUnitPrice(page);
    await enterBookingDetails(page, user.email);
    const bookingRef = await confirmBooking(page, 1, unitPrice);

    await page.getByRole('link', { name: 'View My Bookings' }).click();
    await expect(page).toHaveURL(/\/bookings(?:\?.*)?$/);

    const bookingCard = page.getByTestId('booking-card').filter({ hasText: bookingRef });
    await expect(bookingCard).toBeVisible();
    await expect(bookingCard).toContainText(eventTitle);
    await expect(bookingCard).toContainText('1 ticket');
    await expect(bookingCard).toContainText(formatPrice(unitPrice));
    await expect(bookingCard).toContainText('confirmed');
  });
});
