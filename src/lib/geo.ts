export interface CityLocation {
  name: string;
  area: string;
  latitude: number;
  longitude: number;
}

export const PRESET_LOCATIONS: CityLocation[] = [
  {
    name: "Bengaluru",
    area: "Whitefield & Outer Ring Road",
    latitude: 12.9698,
    longitude: 77.75,
  },
  {
    name: "Bengaluru",
    area: "Electronic City",
    latitude: 12.8452,
    longitude: 77.6602,
  },
  {
    name: "Bengaluru",
    area: "Yelahanka Industrial Zone",
    latitude: 13.1007,
    longitude: 77.5963,
  },
  {
    name: "Chennai",
    area: "OMR & Sholinganallur",
    latitude: 12.901,
    longitude: 80.2279,
  },
  {
    name: "Chennai",
    area: "Ambattur Industrial Estate",
    latitude: 13.1143,
    longitude: 80.1548,
  },
  {
    name: "Hyderabad",
    area: "HITEC City & Gachibowli",
    latitude: 17.4435,
    longitude: 78.3772,
  },
  {
    name: "Mumbai",
    area: "Andheri East & MIDC",
    latitude: 19.1136,
    longitude: 72.8697,
  },
  {
    name: "Pune",
    area: "Hinjewadi Phase 2",
    latitude: 18.5913,
    longitude: 73.7389,
  },
  {
    name: "Kochi",
    area: "Kakkanad Infopark",
    latitude: 10.0159,
    longitude: 76.3419,
  },
];

export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371; // Earth radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export function getCityCoordinates(cityName: string): {
  latitude: number;
  longitude: number;
} {
  const normalized = cityName.trim().toLowerCase();
  const match = PRESET_LOCATIONS.find(
    (loc) =>
      loc.name.toLowerCase() === normalized ||
      loc.area.toLowerCase().includes(normalized)
  );
  if (match) {
    return { latitude: match.latitude, longitude: match.longitude };
  }
  return { latitude: 12.9716, longitude: 77.5946 };
}
