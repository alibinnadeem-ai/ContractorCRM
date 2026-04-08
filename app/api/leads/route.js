import { NextResponse } from "next/server";
import db from "../../../server/db";

export const runtime = "nodejs";

export async function GET(request) {
  try {
    let leads = await db.getAllLeads();

    const { searchParams } = new URL(request.url);
    const trade = searchParams.get("trade");
    const region = searchParams.get("region");
    const status = searchParams.get("status");
    const q = searchParams.get("q");

    if (trade && trade !== "All") leads = leads.filter((l) => l.trade === trade);
    if (region && region !== "All") leads = leads.filter((l) => l.region === region);
    if (status && status !== "All") leads = leads.filter((l) => l.status === status);
    if (q) {
      const lq = q.toLowerCase();
      leads = leads.filter(
        (l) =>
          (l.company || "").toLowerCase().includes(lq) ||
          (l.contact || "").toLowerCase().includes(lq) ||
          (l.email || "").toLowerCase().includes(lq)
      );
    }

    return NextResponse.json({ success: true, data: leads, total: leads.length });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    if (!body.company?.trim()) {
      return NextResponse.json(
        { success: false, error: "company is required" },
        { status: 400 }
      );
    }

    const lead = await db.createLead(body);
    return NextResponse.json({ success: true, data: lead }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
