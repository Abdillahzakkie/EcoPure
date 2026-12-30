import { NextResponse } from "next/server";
import { changeOwnPassword } from "@/server/services/admins";
import { changePasswordSchema } from "@/server/validators/admin";
import { errorResponse, guard } from "../../_guard";

// PATCH: the signed-in admin changes their own password. The current password is
// verified in the service; a wrong one is a 403, a short new one a 400.
export async function PATCH(request: Request) {
	try {
		const session = await guard();
		const parsed = changePasswordSchema.parse(await request.json().catch(() => null));
		await changeOwnPassword(session.sub, parsed.currentPassword, parsed.newPassword);
		return NextResponse.json({ ok: true });
	} catch (error) {
		return errorResponse(error);
	}
}
