import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { IBookingSummary } from "./email";

// Enable email and mock the Resend client so the enabled send path is covered
// without a real account.
vi.mock("@/server/config", () => ({
	config: {
		emailEnabled: true,
		RESEND_API_KEY: "re_x",
		EMAIL_FROM: "EcoPure <e@example.com>",
		OWNER_NOTIFY_EMAIL: "o@example.com",
	},
}));

const { sendMock, settingsMock } = vi.hoisted(() => ({ sendMock: vi.fn(), settingsMock: vi.fn() }));
vi.mock("resend", () => ({
	Resend: class {
		emails = { send: sendMock };
	},
}));
// The sender and owner recipient now come from the admin Settings, read through
// the cached content layer; mock it so each test controls the stored values.
vi.mock("@/server/content", () => ({ getSettings: settingsMock }));

const { sendEmail, notifyOwnerOfRequest } = await import("./email");

beforeEach(() => settingsMock.mockResolvedValue({}));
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

describe("sendEmail (enabled)", () => {
	it("returns ok when Resend accepts the message", async () => {
		sendMock.mockResolvedValue({ error: null });
		await expect(sendEmail(message)).resolves.toEqual({ ok: true });
		expect(sendMock).toHaveBeenCalledWith(expect.objectContaining({ to: "x@example.com", subject: "Hi" }));
	});

	it("returns not-ok (never throws) when Resend returns an error", async () => {
		sendMock.mockResolvedValue({ error: { message: "bad key" } });
		await expect(sendEmail(message)).resolves.toEqual({ ok: false });
	});

	it("returns not-ok when the send call throws", async () => {
		sendMock.mockRejectedValue(new Error("network down"));
		await expect(sendEmail(message)).resolves.toEqual({ ok: false });
	});
});

describe("email identity resolution (Settings over env)", () => {
	it("sends from the Settings fromEmail when set", async () => {
		settingsMock.mockResolvedValue({ fromEmail: "Settings <from@site.com>" });
		sendMock.mockResolvedValue({ error: null });
		await sendEmail(message);
		expect(sendMock).toHaveBeenCalledWith(expect.objectContaining({ from: "Settings <from@site.com>" }));
	});

	it("falls back to EMAIL_FROM when the Settings fromEmail is blank", async () => {
		settingsMock.mockResolvedValue({ fromEmail: "   " });
		sendMock.mockResolvedValue({ error: null });
		await sendEmail(message);
		expect(sendMock).toHaveBeenCalledWith(expect.objectContaining({ from: "EcoPure <e@example.com>" }));
	});

	it("sends the owner notice to the Settings notifyEmail when set", async () => {
		settingsMock.mockResolvedValue({ notifyEmail: "boss@site.com" });
		sendMock.mockResolvedValue({ error: null });
		await notifyOwnerOfRequest(ownerBooking);
		expect(sendMock).toHaveBeenCalledWith(expect.objectContaining({ to: "boss@site.com" }));
	});

	it("falls back to OWNER_NOTIFY_EMAIL when the Settings notifyEmail is blank", async () => {
		settingsMock.mockResolvedValue({});
		sendMock.mockResolvedValue({ error: null });
		await notifyOwnerOfRequest(ownerBooking);
		expect(sendMock).toHaveBeenCalledWith(expect.objectContaining({ to: "o@example.com" }));
	});
});
