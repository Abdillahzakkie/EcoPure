import { afterEach, describe, expect, it, vi } from "vitest";

// A valid production environment with real (non-placeholder) upload and signing
// keys, so each test can isolate one variable.
const BASE: Record<string, string> = {
	NODE_ENV: "production",
	MONGODB_URI: "mongodb://localhost/ecopure",
	NEXT_PUBLIC_SITE_URL: "https://ecopure.vercel.app",
	JWT_SECRET: "a-strong-signing-secret-value",
	IMAGEKIT_URL_ENDPOINT: "https://ik.imagekit.io/real",
	IMAGEKIT_PUBLIC_KEY: "public_real",
	IMAGEKIT_PRIVATE_KEY: "private_real",
};

// Load config/index.ts fresh with a controlled process.env. Config reads the
// environment at import time, so each case resets modules and swaps env.
async function loadConfig(env: Record<string, string | undefined>) {
	vi.resetModules();
	const prev = process.env;
	process.env = { ...env } as NodeJS.ProcessEnv;
	try {
		return (await import("./index")).config;
	} finally {
		process.env = prev;
	}
}

afterEach(() => vi.resetModules());

describe("server config", () => {
	it("boots in production without RESEND_API_KEY and disables email", async () => {
		const config = await loadConfig(BASE);
		expect(config.emailEnabled).toBe(false);
	});

	it("enables email when a real RESEND_API_KEY is set", async () => {
		const config = await loadConfig({ ...BASE, RESEND_API_KEY: "re_realkey" });
		expect(config.emailEnabled).toBe(true);
	});

	it("still refuses to boot in production on a placeholder signing secret", async () => {
		await expect(loadConfig({ ...BASE, JWT_SECRET: "change-me-still-weak" })).rejects.toThrow(/JWT_SECRET/);
	});

	it("still refuses to boot in production on placeholder upload keys", async () => {
		await expect(loadConfig({ ...BASE, IMAGEKIT_PRIVATE_KEY: "private_placeholder" })).rejects.toThrow(/IMAGEKIT/);
	});
});
