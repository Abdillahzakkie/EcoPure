import { NextResponse } from "next/server";
import { listAdmins } from "@/server/services/admins";
import { errorResponse, guard } from "../_guard";

// GET: list admin users (no password hashes). `currentId` marks the signed-in
// admin so the UI hides the remove action on their own row.
export async function GET() {
	try {
		const session = await guard();
		return NextResponse.json({ items: await listAdmins(), currentId: session.sub });
	} catch (error) {
		return errorResponse(error);
	}
}
