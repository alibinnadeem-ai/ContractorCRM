import { NextResponse } from "next/server";
import disasterService from "../../../../server/services/disasterService";

export const runtime = "nodejs";

const { buildZipRecommendations } = disasterService;

export async function GET() {
  try {
    const recommendations = buildZipRecommendations();
    return NextResponse.json({ success: true, data: recommendations });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
