import { NextResponse } from "next/server";
import db from "../../../../server/db";

export const runtime = "nodejs";

function parseId(idParam) {
  const id = Number(idParam);
  return Number.isInteger(id) ? id : null;
}

export async function GET(_request, { params }) {
  try {
    const id = parseId(params.id);
    if (!id) {
      return NextResponse.json(
        { success: false, error: "Invalid lead id" },
        { status: 400 }
      );
    }

    const lead = await db.getLeadById(id);
    if (!lead) {
      return NextResponse.json(
        { success: false, error: "Lead not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: lead });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

export async function PUT(request, { params }) {
  try {
    const id = parseId(params.id);
    if (!id) {
      return NextResponse.json(
        { success: false, error: "Invalid lead id" },
        { status: 400 }
      );
    }

    const existing = await db.getLeadById(id);
    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Lead not found" },
        { status: 404 }
      );
    }

    const body = await request.json();
    if (!body.company?.trim()) {
      return NextResponse.json(
        { success: false, error: "company is required" },
        { status: 400 }
      );
    }

    const updated = await db.updateLead(id, body);
    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

export async function PATCH(request, { params }) {
  try {
    const id = parseId(params.id);
    if (!id) {
      return NextResponse.json(
        { success: false, error: "Invalid lead id" },
        { status: 400 }
      );
    }

    const existing = await db.getLeadById(id);
    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Lead not found" },
        { status: 404 }
      );
    }

    const body = await request.json();
    const merged = { ...existing, ...body };
    const updated = await db.updateLead(id, merged);

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(_request, { params }) {
  try {
    const id = parseId(params.id);
    if (!id) {
      return NextResponse.json(
        { success: false, error: "Invalid lead id" },
        { status: 400 }
      );
    }

    const existing = await db.getLeadById(id);
    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Lead not found" },
        { status: 404 }
      );
    }

    await db.deleteLead(id);
    return NextResponse.json({ success: true, deleted: id });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
