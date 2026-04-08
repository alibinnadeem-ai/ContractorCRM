import db from "../../../../../server/db";

export const runtime = "nodejs";

export async function GET() {
  try {
    const leads = await db.getAllLeads();
    const headers = [
      "id",
      "company",
      "contact",
      "phone",
      "email",
      "address",
      "website",
      "rating",
      "trade",
      "region",
      "status",
      "source",
      "notes",
      "last_contact",
      "disaster_tag",
      "created_at",
    ];

    const rows = leads.map((lead) =>
      headers
        .map((key) => `"${(lead[key] || "").toString().replace(/"/g, '""')}"`)
        .join(",")
    );

    const csv = [headers.join(","), ...rows].join("\n");

    return new Response(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename=\"contractor-leads-${new Date().toISOString().slice(0, 10)}.csv\"`,
      },
    });
  } catch (error) {
    return Response.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
