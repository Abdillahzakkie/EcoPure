import { NextResponse } from "next/server";
import { removeAdmin, resetAdminPassword } from "@/server/services/admins";
import { resetPasswordSchema } from "@/server/validators/admin";
import { errorResponse, guard } from "../../_guard";

interface IParams {
	params: Promise<{ id: string }>;
}

// PATCH: reset another admin's password after a lockout (and reactivate them).
export async function PATCH(request: Request, { params }: IParams) {
	try {
		await guard();
		const { id } = await params;
		const { newPassword } = resetPasswordSchema.parse(await request.json().catch(() => null));
		await resetAdminPassword(id, newPassword);
		return NextResponse.json({ ok: true });
	} catch (error) {
		return errorResponse(error);
	}
}

// DELETE: remove an admin. The signed-in admin can never remove themselves.
export async function DELETE(_request: Request, { params }: IParams) {
	try {
		const session = await guard();
		const { id } = await params;
		await removeAdmin(session.sub, id);
		return NextResponse.json({ ok: true });
	} catch (error) {
		return errorResponse(error);
	}
}
