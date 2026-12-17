import { test, expect, type APIRequestContext } from "@playwright/test";
import { account, apiBaseUrl, bookApiEvent, createApiEvent, loginApi, loginViaUi, publishApiEvent, registerApi, registerViaUi, runId, type Account } from "./helpers";

test.describe.serial("Event Management App real browser journeys", () => {
  let api: APIRequestContext;
  let organizer: Account;
  let attendeeOne: Account;
  let attendeeTwo: Account;
  let organizerToken: string;
  let attendeeOneToken: string;
  let workflowEventId: string;

  test.beforeAll(async ({ playwright }) => {
    api = await playwright.request.newContext({ baseURL: apiBaseUrl });
    const health = await api.get("/api/v1/health");
    expect(health.ok()).toBeTruthy();
    organizer = account("organizer", "ORGANIZER");
    attendeeOne = account("attendee-one", "ATTENDEE");
    attendeeTwo = account("attendee-two", "ATTENDEE");
  });

  test.afterAll(async () => { await api.dispose(); });

  test("authenticates both roles, persists sessions, and enforces route access", async ({ page }) => {
    await registerViaUi(page, organizer);
    await expect(page.getByRole("heading", { name: "Organizer Dashboard" })).toBeVisible();
    await page.getByRole("button", { name: "Log out" }).click();
    await page.waitForURL(/login/);

    await registerViaUi(page, attendeeOne);
    await expect(page.getByRole("heading", { name: "Attendee Dashboard" })).toBeVisible();
    await page.getByRole("button", { name: "Log out" }).click();
    await page.waitForURL(/login/);

    await page.getByLabel("Email").fill(attendeeOne.email);
    await page.getByLabel("Password").fill("wrong-password");
    await page.getByRole("button", { name: "Login" }).click();
    await expect(page.getByRole("alert")).toContainText(/invalid|credentials|incorrect/i);

    await loginViaUi(page, attendeeOne);
    await page.reload();
    await expect(page.getByRole("heading", { name: "Attendee Dashboard" })).toBeVisible();
    await page.goto("/organizer/dashboard");
    await expect(page.getByRole("heading", { name: "Access Denied" })).toBeVisible();
    await page.getByRole("button", { name: "Log out" }).click();
    await page.waitForURL(/login/);
    await page.goto("/organizer/dashboard");
    await expect(page).toHaveURL(/login/);

    organizerToken = await loginApi(api, organizer);
    attendeeOneToken = await loginApi(api, attendeeOne);
    await loginApi(api, attendeeTwo).catch(async () => {
      await registerApi(api, attendeeTwo);
      return loginApi(api, attendeeTwo);
    });
  });

  test("creates, validates, edits, publishes, lists, rosters, cancels, and deletes events", async ({ page }) => {
    await loginViaUi(page, organizer);
    await page.goto("/organizer/events/create");
    await page.getByLabel("Title").fill(`UI workflow ${runId}`);
    await page.getByLabel("Description").fill(" ");
    await page.getByLabel("Location").fill(" ");
    await page.getByLabel("Capacity").fill("0");
    await page.getByLabel("Start date and time").fill("2099-11-15T10:00");
    await page.getByLabel("End date and time").fill("2099-11-15T12:00");
    await page.getByRole("button", { name: "Create Event" }).click();
    await expect(page.getByText("Description is required")).toBeVisible();
    await expect(page.getByText("Location is required")).toBeVisible();
    await expect(page.getByText(/greater than zero/i)).toBeVisible();

    await page.getByLabel("Description").fill("UI-created workflow event");
    await page.getByLabel("Location").fill("UI Hall");
    await page.getByLabel("Capacity").fill("2");
    await page.getByRole("button", { name: "Create Event" }).click();
    await page.waitForURL(/organizer\/events$/);
    await expect(page.getByText(`UI workflow ${runId}`)).toBeVisible();

    const row = page.locator("tr", { hasText: `UI workflow ${runId}` });
    await row.getByRole("link", { name: /Edit/ }).click();
    await page.getByLabel("Description").fill("Edited description");
    await page.getByRole("button", { name: "Save Changes" }).click();
    await page.waitForURL(/organizer\/events$/);
    await expect(page.getByText("Edited description")).not.toBeVisible();

    await row.getByRole("button", { name: /Publish/ }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Publish Event" }).click();
    await expect(row.getByText("Published")).toBeVisible();

    const publicPage = await page.context().newPage();
    await publicPage.goto("/events");
    await expect(publicPage.getByText(`UI workflow ${runId}`)).toBeVisible();
    await publicPage.locator("article", { hasText: `UI workflow ${runId}` }).getByRole("link", { name: "View Details" }).click();
    await expect(publicPage.getByRole("heading", { name: `UI workflow ${runId}` })).toBeVisible();
    await expect(publicPage.getByText(/available of 2/)).toBeVisible();
    await publicPage.close();

    workflowEventId = (await api.get("/api/v1/events", { params: { location: "UI Hall", limit: 100 } })).ok()
      ? ((await (await api.get("/api/v1/events", { params: { location: "UI Hall", limit: 100 } })).json()) as { data: { events: { id: string; title: string }[] } }).data.events.find((event) => event.title === `UI workflow ${runId}`)?.id ?? ""
      : "";
    expect(workflowEventId).not.toBe("");
    await bookApiEvent(api, attendeeOneToken, workflowEventId);
    await page.goto("/organizer/dashboard");
    await page.getByRole("button", { name: "View Attendees" }).last().click();
    await expect(page.getByRole("dialog")).toContainText(attendeeOne.name);
    await expect(page.getByRole("dialog")).toContainText(attendeeOne.email);
    await expect(page.getByRole("dialog")).toContainText("UTC");
    await page.getByRole("button", { name: "Close" }).click();

    await page.goto("/organizer/events");
    const workflowRow = page.locator("tr", { hasText: `UI workflow ${runId}` });
    await workflowRow.getByRole("button", { name: /Cancel/ }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Cancel Event" }).click();
    await expect(workflowRow.getByText("Cancelled")).toBeVisible();

    const draft = await createApiEvent(api, organizerToken, `Delete me ${runId}`, 1, 12);
    await page.reload();
    const draftRow = page.locator("tr", { hasText: draft.title });
    await draftRow.getByRole("button", { name: /^Delete / }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Delete Event" }).click();
    await expect(page.getByText(draft.title, { exact: true })).not.toBeVisible();
  });

  test("covers attendee booking, cancellation, rebooking, filters, and sold-out capacity", async ({ browser, page }) => {
    const event = await createApiEvent(api, organizerToken, `Capacity event ${runId}`, 1, 10);
    await publishApiEvent(api, organizerToken, event.id);
    await page.goto(`/events/${event.id}`);
    await expect(page.getByText(/available of 1/)).toBeVisible();

    await loginViaUi(page, attendeeOne);
    await page.goto(`/events/${event.id}`);
    await page.getByRole("button", { name: "Book Event" }).click();
    await expect(page.getByText("Booking confirmed successfully.")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Sold out" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Book Event" })).toHaveCount(0);
    await page.getByRole("link", { name: "My Bookings" }).click();
    await expect(page.getByRole("heading", { name: "My Bookings" })).toBeVisible();
    await expect(page.getByText("Booking confirmed").first()).toBeVisible();
    await page.getByRole("link", { name: "Dashboard" }).click();
    await expect(page.getByText(event.title, { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Cancel Booking" }).first().click();
    await page.getByRole("dialog").getByRole("button", { name: "Cancel Booking" }).click();
    await expect(page.getByText("Booking cancelled")).toBeVisible();

    const secondContext = await browser.newContext();
    const secondPage = await secondContext.newPage();
    await loginViaUi(secondPage, attendeeTwo);
    await secondPage.goto(`/events/${event.id}`);
    await expect(secondPage.getByText(/available of 1/)).toBeVisible();
    await secondPage.getByRole("button", { name: "Book Event" }).click();
    await expect(secondPage.getByText("Booking confirmed successfully.")).toBeVisible();
    await secondPage.getByRole("link", { name: "Dashboard" }).click();
    await expect(secondPage.getByText(event.title, { exact: true })).toBeVisible();
    await secondPage.getByRole("button", { name: "Cancel Booking" }).first().click();
    await secondPage.getByRole("dialog").getByRole("button", { name: "Cancel Booking" }).click();
    await expect(secondPage.getByText("Booking cancelled")).toBeVisible();
    await secondContext.close();

    await page.goto(`/events/${event.id}`);
    await expect(page.getByText(/available of 1/)).toBeVisible();
    await page.getByRole("button", { name: "Book Event" }).click();
    await expect(page.getByText("Booking confirmed successfully.")).toBeVisible();

    await page.goto("/events");
    await page.getByLabel("Location").fill("E2E Hall");
    await page.getByRole("button", { name: "Apply Filters" }).click();
    await expect(page.getByText(event.title, { exact: true })).toBeVisible();
    await page.getByLabel("Location").fill("No such E2E location");
    await page.getByRole("button", { name: "Apply Filters" }).click();
    await expect(page.getByText("No matching events found.")).toBeVisible();

  });
});
