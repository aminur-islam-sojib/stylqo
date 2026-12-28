import "server-only";
import rawGeo from "../../public/data/bd-geo.json";

export interface GeoDistrictOption {
  name: string;
  division: string;
}

export interface GeoAreaOption {
  name: string;
  type: "thana" | "upazila";
}

type RawNamed = string | { name?: string };

interface RawDistrict {
  name: string;
  upazilas?: RawNamed[];
  city_corporations?: RawCityCorp[];
}

interface RawDivision {
  name: string;
  districts?: RawDistrict[];
}

interface RawCityCorp {
  name: string;
  thanas?: RawNamed[];
}

const geo: RawDivision[] = rawGeo;

function extractName(entry: RawNamed): string | null {
  if (typeof entry === "string") return entry.trim() || null;
  if (entry && typeof entry.name === "string") return entry.name.trim() || null;
  return null;
}

function normalize(value: string): string {
  return value.trim().toLowerCase();
}

// Memoized once per server process
let cachedDistricts: GeoDistrictOption[] | null = null;
const cachedAreas = new Map<string, GeoAreaOption[]>();

export function getDistricts(): GeoDistrictOption[] {
  if (cachedDistricts) return cachedDistricts;

  const map = new Map<string, GeoDistrictOption>();
  for (const division of geo) {
    for (const district of division.districts ?? []) {
      const name = district.name?.trim();
      if (!name) continue;
      map.set(normalize(name), { name, division: division.name.trim() });
    }
  }

  cachedDistricts = Array.from(map.values()).sort((a, b) => {
    if (normalize(a.name) === "dhaka") return -1;
    if (normalize(b.name) === "dhaka") return 1;
    return a.name.localeCompare(b.name);
  });

  return cachedDistricts;
}

export function getAreasByDistrict(districtName: string): GeoAreaOption[] {
  const key = normalize(districtName);
  if (!key) return [];
  if (cachedAreas.has(key)) return cachedAreas.get(key)!;

  const seen = new Set<string>();
  const results: GeoAreaOption[] = [];

  // 1) City Corporation thanas matching this district (e.g. Dhaka North/South, Chattogram)
  for (const division of geo) {
    for (const district of division.districts ?? []) {
      if (normalize(district.name) !== key) continue;

      for (const cityCorp of district.city_corporations ?? []) {
        for (const rawThana of cityCorp.thanas ?? []) {
          const name = extractName(rawThana);
          if (!name) continue;
          const k = normalize(name);
          if (seen.has(k)) continue;
          seen.add(k);
          results.push({ name, type: "thana" });
        }
      }

      for (const rawUpazila of district.upazilas ?? []) {
        const name = extractName(rawUpazila);
        if (!name) continue;
        const k = normalize(name);
        if (seen.has(k)) continue;
        seen.add(k);
        results.push({ name, type: "upazila" });
      }
    }
  }

  // Thanas first (city core), then upazilas, both alphabetical
  results.sort((a, b) => {
    if (a.type !== b.type) return a.type === "thana" ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  cachedAreas.set(key, results);
  return results;
}

const DHAKA_SUBURBAN_DISTRICTS = new Set([
  "gazipur",
  "narayanganj",
  "manikganj",
  "munshiganj",
  "narsingdi",
]);

export function inferShippingZoneSlug(
  district: string,
  areaType?: "thana" | "upazila",
): "inside-dhaka" | "dhaka-suburban" | "outside-dhaka" {
  const d = normalize(district);
  if (d === "dhaka") {
    return areaType === "upazila" ? "dhaka-suburban" : "inside-dhaka";
  }
  if (DHAKA_SUBURBAN_DISTRICTS.has(d)) return "dhaka-suburban";
  return "outside-dhaka";
}
