export const cities = [
  { name: "New York", lat: 40.713, lon: -74.006, zone: "America/New_York" },
  { name: "London", lat: 51.507, lon: -0.128, zone: "Europe/London" },
  { name: "Hyderabad", lat: 17.385, lon: 78.487, zone: "Asia/Kolkata" },
  { name: "Tokyo", lat: 35.676, lon: 139.65, zone: "Asia/Tokyo" },
  { name: "Sydney", lat: -33.869, lon: 151.209, zone: "Australia/Sydney" },
];

export function moonAt(date: Date) {
  // Mean lunar cycle, not an ephemeris. Reference new moon: 2000-01-06 18:14 UTC.
  const phase = (((date.getTime()-Date.UTC(2000,0,6,18,14))/86400000/29.53059)%1+1)%1;
  const names = ["new moon","waxing crescent","first quarter","waxing gibbous","full moon","waning gibbous","last quarter","waning crescent"];
  const icons = ["🌑","🌒","🌓","🌔","🌕","🌖","🌗","🌘"];
  const index = Math.round(phase*8)%8;
  return { name: names[index], icon: icons[index], illumination: Math.round((1-Math.cos(phase*2*Math.PI))/2*100) };
}
