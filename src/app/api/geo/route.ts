import { NextRequest, NextResponse } from "next/server";
import { getAreasByDistrict, getDistricts } from "@/lib/bd-geo";

const CACHE_HEADERS = {
  "Cache-Control": "public, max-age=86400, s-maxage=86400",
};

export function GET(req: NextRequest) {
  const district = req.nextUrl.searchParams.get("district")?.trim();

  if (district) {
    const areas = getAreasByDistrict(district);
    return NextResponse.json({ district, areas }, { headers: CACHE_HEADERS });
  }

  return NextResponse.json(
    { districts: getDistricts() },
    { headers: CACHE_HEADERS },
  );
}
