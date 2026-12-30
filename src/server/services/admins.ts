import "server-only";
import { isValidObjectId } from "mongoose";
import { hashPassword, verifyPassword } from "@/server/auth";
import { connectToDatabase } from "@/server/db/connect";
import { ConflictError, NotFoundError, ServiceError } from "@/server/errors";
import { AdminUser, type TAdminUserDoc } from "@/server/models/AdminUser";

// Admin account management. All admins are peers: any admin can reset or remove
// another. The only guard is that an admin can never remove their own account,
// so the site can not be locked out of itself. Password hashes never leave the
// service.

export interface IAdminRecord {
	id: string;
	email: string;
	name: string;
	status: "active" | "disabled";
	createdAt: string;
}

function serialize(doc: TAdminUserDoc): IAdminRecord {
	return {
		id: String(doc._id),
		email: doc.email,
		name: doc.name ?? "Owner",
		status: (doc.status ?? "active") as "active" | "disabled",
		createdAt: doc.createdAt.toISOString(),
	};
}

async function findAdmin(id: string): Promise<TAdminUserDoc> {
	if (!isValidObjectId(id)) throw new NotFoundError("Account not found.");
	await connectToDatabase();
	const user = await AdminUser.findById(id);
	if (!user) throw new NotFoundError("Account not found.");
	return user;
}

// Every admin, oldest first, for the account page.
export async function listAdmins(): Promise<IAdminRecord[]> {
	await connectToDatabase();
	const docs = await AdminUser.find().sort({ createdAt: 1 });
	return docs.map(serialize);
}

// The signed-in admin changes their own password after proving the current one.
export async function changeOwnPassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
	const user = await findAdmin(userId);
	if (!(await verifyPassword(currentPassword, user.passwordHash))) {
		throw new ServiceError("wrong_password", "Your current password is incorrect.", 403);
	}
	user.passwordHash = await hashPassword(newPassword);
	await user.save();
}

// Reset a locked-out admin's password and reactivate them.
export async function resetAdminPassword(targetId: string, newPassword: string): Promise<void> {
	const user = await findAdmin(targetId);
	user.passwordHash = await hashPassword(newPassword);
	user.status = "active";
	await user.save();
}

// Remove an admin. An admin can never remove their own account.
export async function removeAdmin(actingId: string, targetId: string): Promise<void> {
	if (actingId === targetId) throw new ConflictError("You can not remove your own account.");
	const user = await findAdmin(targetId);
	await user.deleteOne();
}
