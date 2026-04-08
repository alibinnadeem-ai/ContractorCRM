import { NextResponse } from "next/server";
import disasterService from "../../../../server/services/disasterService";

export const runtime = "nodejs";

const { DISASTER_INTEL } = disasterService;

export async function GET() {
  return NextResponse.json({ success: true, data: DISASTER_INTEL });
}
