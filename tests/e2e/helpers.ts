import type { APIRequestContext, Page } from "@playwright/test";

export const apiBaseUrl = process.env.E2E_API_URL ?? "http://localhost:3000";
const apiPath = (path: string): string => `/api/v1${path}`;
export const runId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
export const password = "E2E-password-123!";

export type Account = { name: string; email: string; password: string; role: "ORGANIZER" | "ATTENDEE" };
export type EventRecord = { id: string; title: string; startsAt: string; endsAt: string; location: string; capacity: number };

export function account(label: string, role: Account["role"]): Account {
  return { name: `E2E ${label} ${runId}`, email: `e2e.${label.toLowerCase()}.${runId}@example.test`, password, role };
}

export async function registerApi(api: APIRequestContext, user: Account): Promise<void> {
  const response = await api.post(apiPath("/auth/register"), { data: user });
  if (!response.ok()) throw new Error(`Registration failed: ${response.status()} ${await response.text()}`);
}

export async function loginApi(api: APIRequestContext, user: Account): Promise<string> {
  const response = await api.post(apiPath("/auth/login"), { data: { email: user.email, password: user.password } });
  if (!response.ok()) throw new Error(`Login failed: ${response.status()} ${await response.text()}`);
  const body = await response.json() as { data: { accessToken: string } };
  return body.data.accessToken;
}

export function futureIso(day: number, hour = 10): string {
  return `2099-${String(Math.max(1, Math.min(12, day))).padStart(2, "0")}-15T${String(hour).padStart(2, "0")}:00:00.000Z`;
}

export async function createApiEvent(api: APIRequestContext, token: string, title: string, capacity = 10, month = 11): Promise<EventRecord> {
  const response = await api.post(apiPath("/events"), {
    headers: { Authorization: `Bearer ${token}` },
    data: { title, description: `${title} description`, location: "E2E Hall", capacity, startsAt: futureIso(month, 10), endsAt: futureIso(month, 12), timeZone: "UTC" },
  });
  if (!response.ok()) throw new Error(`Event creation failed: ${response.status()} ${await response.text()}`);
  const body = await response.json() as { data: { event: EventRecord } };
  return body.data.event;
}

export async function publishApiEvent(api: APIRequestContext, token: string, eventId: string): Promise<void> {
  const response = await api.post(apiPath(`/events/${eventId}/publish`), { headers: { Authorization: `Bearer ${token}` } });
  if (!response.ok()) throw new Error(`Publish failed: ${response.status()} ${await response.text()}`);
}

export async function bookApiEvent(api: APIRequestContext, token: string, eventId: string): Promise<string> {
  const response = await api.post(apiPath(`/events/${eventId}/bookings`), { headers: { Authorization: `Bearer ${token}` } });
  if (!response.ok()) throw new Error(`Booking failed: ${response.status()} ${await response.text()}`);
  const body = await response.json() as { data: { booking: { id: string } } };
  return body.data.booking.id;
}

export async function cancelApiBooking(api: APIRequestContext, token: string, bookingId: string): Promise<void> {
  const response = await api.post(apiPath(`/bookings/${bookingId}/cancel`), { headers: { Authorization: `Bearer ${token}` } });
  if (!response.ok()) throw new Error(`Cancellation failed: ${response.status()} ${await response.text()}`);
}

export async function registerViaUi(page: Page, user: Account): Promise<void> {
  await page.goto("/register");
  await page.getByLabel("Full Name").fill(user.name);
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password", { exact: true }).fill(user.password);
  await page.getByLabel("Confirm Password").fill(user.password);
  await page.getByLabel("Account Role").selectOption(user.role);
  await page.getByRole("button", { name: "Register" }).click();
  await page.waitForURL(user.role === "ORGANIZER" ? /organizer\/dashboard/ : /attendee\/dashboard/);
}

export async function loginViaUi(page: Page, user: Account): Promise<void> {
  await page.goto("/login");
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password").fill(user.password);
  await page.getByRole("button", { name: "Login" }).click();
  await page.waitForURL(user.role === "ORGANIZER" ? /organizer\/dashboard/ : /attendee\/dashboard/);
}
