import { NextResponse } from "next/server";
import db from "../../../server/db";

export const runtime = "nodejs";

export async function GET() {
  try {
    const storedKey = await db.getSetting("google_api_key");
    const apiKeySet = !!(storedKey || process.env.GOOGLE_PLACES_API_KEY);
    return NextResponse.json({
      success: true,
      data: {
        google_api_key_set: apiKeySet,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
