import { NextResponse } from "next/server";
import db from "../../../../server/db";

export const runtime = "nodejs";

export async function GET() {
  try {
    const history = await db.getScrapeHistory();
    return NextResponse.json({ success: true, data: history });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
