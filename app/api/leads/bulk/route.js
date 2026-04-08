import { NextResponse } from "next/server";
import db from "../../../../server/db";

export const runtime = "nodejs";

export async function POST(request) {
  try {
    const body = await request.json();
    const { leads } = body;

    if (!Array.isArray(leads) || !leads.length) {
      return NextResponse.json(
        { success: false, error: "leads array required" },
        { status: 400 }
      );
    }

    const ids = await db.bulkCreateLeads(leads);
    return NextResponse.json(
      { success: true, inserted: ids.length, ids },
      { status: 201 }
    );
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
