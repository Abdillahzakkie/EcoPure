import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { IBookingSummary } from "./email";

// Email is enabled but neither EMAIL_FROM nor OWNER_NOTIFY_EMAIL is set in the
// environment, so the sender and owner recipient must come from Settings alone.
vi.mock("@/server/config", () => ({
	config: { emailEnabled: true, RESEND_API_KEY: "re_x" },
}));

const { sendMock, settingsMock } = vi.hoisted(() => ({ sendMock: vi.fn(), settingsMock: vi.fn() }));
vi.mock("resend", () => ({
	Resend: class {
		emails = { send: sendMock };
	},
}));
vi.mock("@/server/content", () => ({ getSettings: settingsMock }));

const { sendEmail, notifyOwnerOfRequest } = await import("./email");

beforeEach(() => {
	settingsMock.mockResolvedValue({});
	sendMock.mockResolvedValue({ error: null });
});
afterEach(() => {
	sendMock.mockReset();
	settingsMock.mockReset();
});

const message = { to: "x@example.com", subject: "Hi", html: "<p>Hi</p>" };
const ownerBooking: IBookingSummary = {
	name: "Jane",
	kind: "booking",
	propertyType: "home",
	serviceSlug: "home-cleaning",
	frequency: "weekly",
	postcode: "AB1 2CD",
};

describe("email identity with no env fallback", () => {
	it("skips the send (ok:false) and never calls Resend when no sender is configured", async () => {
		await expect(sendEmail(message)).resolves.toEqual({ ok: false });
		expect(sendMock).not.toHaveBeenCalled();
	});

	it("sends using the Settings fromEmail even when EMAIL_FROM is unset", async () => {
		settingsMock.mockResolvedValue({ fromEmail: "Only <from@site.com>" });
		await sendEmail(message);
		expect(sendMock).toHaveBeenCalledWith(expect.objectContaining({ from: "Only <from@site.com>" }));
	});

	it("skips the owner notice (ok:false) when no recipient is configured", async () => {
		await expect(notifyOwnerOfRequest(ownerBooking)).resolves.toEqual({ ok: false });
		expect(sendMock).not.toHaveBeenCalled();
	});

	it("sends the owner notice via Settings when OWNER_NOTIFY_EMAIL is unset", async () => {
		settingsMock.mockResolvedValue({ notifyEmail: "boss@site.com", fromEmail: "F <f@site.com>" });
		await notifyOwnerOfRequest(ownerBooking);
		expect(sendMock).toHaveBeenCalledWith(expect.objectContaining({ to: "boss@site.com" }));
	});
});
