import mongoose from "mongoose";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

// Throwaway per-run database, set BEFORE the service loads config.
const DB_NAME = `ecopure-itest-${process.pid}-${Date.now()}`;
process.env.MONGODB_URI = `mongodb://127.0.0.1:27018/${DB_NAME}`;

const { listAdmins, changeOwnPassword, resetAdminPassword, removeAdmin } = await import("./admins");
const { AdminUser } = await import("@/server/models/AdminUser");
const { hashPassword, verifyPassword } = await import("@/server/auth");
const { connectToDatabase } = await import("@/server/db/connect");

async function dropAndDisconnect(): Promise<void> {
	if (mongoose.connection.readyState === 1 && mongoose.connection.name?.includes("itest")) {
		await mongoose.connection.dropDatabase();
	}
	await mongoose.disconnect();
}

async function makeAdmin(email: string, password = "password123") {
	return AdminUser.create({
		email,
		name: email.split("@")[0],
		passwordHash: await hashPassword(password),
		status: "active",
	});
}

beforeAll(async () => {
	await connectToDatabase();
	expect(mongoose.connection.name).toContain("itest");
});
afterAll(dropAndDisconnect);
beforeEach(async () => {
	await AdminUser.deleteMany({});
});

describe("admins service (integration)", () => {
	it("lists admins oldest first without the password hash", async () => {
		await makeAdmin("owner@example.com");
		const list = await listAdmins();
		expect(list).toHaveLength(1);
		expect(list[0]).toMatchObject({ email: "owner@example.com", status: "active" });
		expect(list[0]).not.toHaveProperty("passwordHash");
	});

	it("changes own password after verifying the current one", async () => {
		const user = await makeAdmin("owner@example.com", "oldpass12");
		await changeOwnPassword(String(user._id), "oldpass12", "newpass12");
		const fresh = await AdminUser.findById(user._id);
		expect(await verifyPassword("newpass12", fresh?.passwordHash ?? "")).toBe(true);
	});

	it("rejects a wrong current password with 403", async () => {
		const user = await makeAdmin("owner@example.com", "oldpass12");
		await expect(changeOwnPassword(String(user._id), "wrong", "newpass12")).rejects.toMatchObject({
			status: 403,
		});
	});

	it("resets a locked-out admin's password and reactivates them", async () => {
		const user = await makeAdmin("staff@example.com", "oldpass12");
		await AdminUser.updateOne({ _id: user._id }, { status: "disabled" });
		await resetAdminPassword(String(user._id), "freshpass1");
		const fresh = await AdminUser.findById(user._id);
		expect(fresh?.status).toBe("active");
		expect(await verifyPassword("freshpass1", fresh?.passwordHash ?? "")).toBe(true);
	});

	it("removes another admin", async () => {
		const owner = await makeAdmin("owner@example.com");
		const staff = await makeAdmin("staff@example.com");
		await removeAdmin(String(owner._id), String(staff._id));
		expect(await AdminUser.findById(staff._id)).toBeNull();
	});

	it("refuses to remove your own account with 409", async () => {
		const owner = await makeAdmin("owner@example.com");
		await expect(removeAdmin(String(owner._id), String(owner._id))).rejects.toMatchObject({ status: 409 });
		expect(await AdminUser.findById(owner._id)).not.toBeNull();
	});

	it("throws 404 for an invalid or unknown id", async () => {
		await expect(resetAdminPassword("not-an-id", "freshpass1")).rejects.toMatchObject({ status: 404 });
		await expect(
			removeAdmin(String(new mongoose.Types.ObjectId()), String(new mongoose.Types.ObjectId())),
		).rejects.toMatchObject({ status: 404 });
	});
});
