import { NextResponse } from "next/server";
import db from "../../../../server/db";

export const runtime = "nodejs";

export async function GET() {
  try {
    const leads = await db.getAllLeads();
    const stats = {
      total: leads.length,
      won: leads.filter((l) => l.status === "Won").length,
      active: leads.filter((l) => !["Won", "Lost"].includes(l.status)).length,
      disaster: leads.filter((l) => l.source === "Disaster Lead").length,
      byStatus: {},
      byTrade: {},
      byRegion: {},
    };

    for (const lead of leads) {
      stats.byStatus[lead.status] = (stats.byStatus[lead.status] || 0) + 1;
      stats.byTrade[lead.trade] = (stats.byTrade[lead.trade] || 0) + 1;
      stats.byRegion[lead.region] = (stats.byRegion[lead.region] || 0) + 1;
    }

    return NextResponse.json({ success: true, data: stats });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
