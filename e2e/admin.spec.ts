import { expect, type Page, test } from "@playwright/test";
import { waitForHydration } from "./helpers";

const ADMIN_EMAIL = "owner@example.com";
const ADMIN_PASSWORD = "e2e-password-123";

// Sign in with the password at the given origin, waiting for the login island to
// hydrate so the submit posts through JS rather than navigating natively.
async function signInWithPassword(page: Page, origin = ""): Promise<void> {
	await page.goto(`${origin}/admin/login`);
	await waitForHydration(page);
	await page.getByLabel("Email").fill(ADMIN_EMAIL);
	await page.getByLabel("Password").fill(ADMIN_PASSWORD);
	await page.getByRole("button", { name: "Sign in", exact: true }).click();
	await expect(page).toHaveURL(`${origin}/admin`);
}

// Sign in with the password, open a pending request, and confirm it.
test("the owner signs in and confirms a request", async ({ page, request }) => {
	const res = await request.post("/api/bookings", {
		data: {
			kind: "booking",
			name: "Confirm Me",
			email: "confirm@example.com",
			propertyType: "office",
			serviceSlug: "office-cleaning",
			frequency: "fortnightly",
			postcode: "NN1 2AB",
			preferredSlots: [{ date: "2026-12-10", window: "morning" }],
			source: "e2e",
		},
	});
	expect(res.ok()).toBeTruthy();

	await signInWithPassword(page);
	await expect(page.getByRole("heading", { name: "Requests" })).toBeVisible();

	await page.getByText("Confirm Me").first().click();
	await expect(page).toHaveURL(/\/admin\/bookings\//);
	await waitForHydration(page);
	await page.getByRole("button", { name: "Confirm", exact: true }).click();
	// A "Mark completed" action only appears once the status is confirmed.
	await expect(page.getByRole("button", { name: /Mark completed/i })).toBeVisible();
	await expect(page.getByText("Confirmed").first()).toBeVisible();
});

// Register a passkey and sign in with it, using a virtual authenticator. WebAuthn
// needs a domain rpID, so this test runs against localhost rather than the
// 127.0.0.1 baseURL.
test("the owner registers and signs in with a passkey", async ({ page, context }) => {
	const origin = "http://localhost:3100";
	const cdp = await context.newCDPSession(page);
	await cdp.send("WebAuthn.enable");
	await cdp.send("WebAuthn.addVirtualAuthenticator", {
		options: {
			protocol: "ctap2",
			transport: "internal",
			hasResidentKey: true,
			hasUserVerification: true,
			isUserVerified: true,
			automaticPresenceSimulation: true,
		},
	});

	await signInWithPassword(page, origin);

	await page.goto(`${origin}/admin/account`);
	await waitForHydration(page);
	const [registerResponse] = await Promise.all([
		page.waitForResponse((r) => r.url().includes("/api/auth/passkey/register/verify")),
		page.getByRole("button", { name: /Add a passkey/i }).click(),
	]);
	expect(registerResponse.status()).toBe(200);
	await expect(page.getByText(/Passkey added/i)).toBeVisible();

	// Sign out, then sign back in with the passkey alone.
	await page.getByRole("button", { name: /Sign out/i }).click();
	await expect(page).toHaveURL(/\/admin\/login/);
	await waitForHydration(page);
	const [authResponse] = await Promise.all([
		page.waitForResponse((r) => r.url().includes("/api/auth/passkey/authenticate/verify")),
		page.getByRole("button", { name: /Sign in with a passkey/i }).click(),
	]);
	expect(authResponse.status()).toBe(200);
	await expect(page).toHaveURL(`${origin}/admin`);
});

// Add a review through the content editor's modal, then confirm the modal closes
// and the new row appears.
test("the owner adds a review in the content modal", async ({ page }) => {
	await signInWithPassword(page);
	await page.goto("/admin/content");
	await waitForHydration(page);

	await page.getByRole("button", { name: "Reviews", exact: true }).click();
	await page.getByRole("button", { name: /Add review/i }).click();

	const dialog = page.getByRole("dialog");
	await expect(dialog).toBeVisible();
	await dialog.getByLabel("Customer name").fill("E2E Reviewer");
	await dialog.getByLabel("Review", { exact: true }).fill("Spotless work, highly recommend.");
	await dialog.getByLabel(/Rating/).fill("5");
	await dialog.getByRole("button", { name: "Add", exact: true }).click();

	await expect(page.getByRole("dialog")).toBeHidden();
	await expect(page.getByText("E2E Reviewer")).toBeVisible();
});

// Set the business name in Settings and confirm it reaches the public site, so
// the branding settings flow end to end through the cached content layer.
test("the owner sets the business name and it shows on the public site", async ({ page }) => {
	await signInWithPassword(page);
	await page.goto("/admin/content");
	await waitForHydration(page);

	await page.getByRole("button", { name: "Settings", exact: true }).click();
	await page.getByRole("button", { name: "Edit" }).first().click();
	const dialog = page.getByRole("dialog");
	await expect(dialog).toBeVisible();
	await dialog.getByLabel(/Business name/).fill("Sparkle Clean Co");
	await dialog.getByRole("button", { name: "Save", exact: true }).click();
	await expect(page.getByRole("dialog")).toBeHidden();

	// The public site reads settings through a cached, tag-revalidated layer, so
	// reload until the new name propagates rather than assuming the first render.
	await expect(async () => {
		await page.goto("/");
		await expect(page.getByText("Sparkle Clean Co").first()).toBeVisible({ timeout: 2000 });
	}).toPass({ timeout: 15000 });
});

// Change the owner's own password, then change it back so the sign-in account is
// unchanged for the rest of the suite. The revert proves the first change
// persisted, since it must supply the temporary password as the current one.
test("the owner changes their own password", async ({ page }) => {
	await signInWithPassword(page);
	await page.goto("/admin/account");
	await waitForHydration(page);

	await page.locator("#current-password").fill(ADMIN_PASSWORD);
	await page.locator("#new-password").fill("temp-password-1");
	await page.locator("#confirm-password").fill("temp-password-1");
	await page.getByRole("button", { name: "Update password" }).click();
	await expect(page.getByText("Password updated.")).toBeVisible();
	await expect(page.locator("#current-password")).toHaveValue("");

	await page.locator("#current-password").fill("temp-password-1");
	await page.locator("#new-password").fill(ADMIN_PASSWORD);
	await page.locator("#confirm-password").fill(ADMIN_PASSWORD);
	await page.getByRole("button", { name: "Update password" }).click();
	await expect(page.locator("#current-password")).toHaveValue("");
});

// Reset and remove a second admin, and confirm the owner can not remove their
// own account (no remove action on their own row).
test("the owner resets and removes another admin, but not themselves", async ({ page }) => {
	await signInWithPassword(page);
	await page.goto("/admin/account");
	await waitForHydration(page);

	const ownRow = page.locator("li", { hasText: ADMIN_EMAIL });
	await expect(ownRow.getByText("You")).toBeVisible();
	await expect(ownRow.getByRole("button", { name: "Remove" })).toHaveCount(0);

	const staffRow = page.locator("li", { hasText: "staff@example.com" });
	await staffRow.getByRole("button", { name: "Reset password" }).click();
	const dialog = page.getByRole("dialog");
	await dialog.locator("#reset-password").fill("staff-new-pass-1");
	await dialog.getByRole("button", { name: "Set new password" }).click();
	await expect(page.getByRole("dialog")).toBeHidden();

	page.on("dialog", (d) => d.accept());
	await staffRow.getByRole("button", { name: "Remove" }).click();
	await expect(page.locator("li", { hasText: "staff@example.com" })).toHaveCount(0);
});
