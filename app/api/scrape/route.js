import { NextResponse } from "next/server";
import db from "../../../server/db";
import placesService from "../../../server/services/placesService";

export const runtime = "nodejs";

const { scrapeContractors } = placesService;

export async function POST(request) {
  try {
    const body = await request.json();
    const { zip, trade } = body;

    if (!zip || !trade) {
      return NextResponse.json(
        { success: false, error: "zip and trade required" },
        { status: 400 }
      );
    }

    const apiKey = body.apiKey || process.env.GOOGLE_PLACES_API_KEY;
    if (!apiKey || apiKey === "your_google_places_api_key_here") {
      return NextResponse.json(
        {
          success: false,
          error:
            "Google Places API key not configured. Add it in Settings or set GOOGLE_PLACES_API_KEY in environment.",
        },
        { status: 400 }
      );
    }

    const results = await scrapeContractors({ zip, trade, apiKey });
    await db.logScrape(zip, trade, results.length);

    return NextResponse.json({
      success: true,
      data: results,
      count: results.length,
      zip,
      trade,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
