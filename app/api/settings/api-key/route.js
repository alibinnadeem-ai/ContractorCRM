import { NextResponse } from "next/server";
import db from "../../../../server/db";

export const runtime = "nodejs";

export async function POST(request) {
  try {
    const body = await request.json();
    const key = body?.key;

    if (!key || key.length < 10) {
      return NextResponse.json(
        { success: false, error: "Invalid API key" },
        { status: 400 }
      );
    }

    await db.setSetting("google_api_key", key);
    return NextResponse.json({
      success: true,
      message: "API key saved securely on server",
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  try {
    await db.setSetting("google_api_key", "");
    return NextResponse.json({ success: true, message: "API key cleared" });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
