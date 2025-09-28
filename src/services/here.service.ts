import { latLngToString, Route } from "../shared";

export async function getHereDelay(route: Route): Promise<number> {
  const params = new URLSearchParams({
    transportMode: "truck",
    origin: latLngToString(route.origin.location),
    destination: latLngToString(route.destination.location),
    departureTime: route.departureTimeISO || new Date().toISOString(),
    return: "summary,travelSummary,typicalDuration",           // includes baseDuration/duration
    // alternatives: "true" to compare multiple routes if you want
    apiKey: process.env.HERE_API_KEY ?? "",
  });

  const url = `https://router.hereapi.com/v8/routes?${params}`;
  const res = await fetch(url);
  console.log("HERE API response:", res.status);
  if (!res.ok) throw new Error(`HERE routing failed: ${res.status} ${res.statusText}`);
  const data = await res.json();
  console.log("HERE API data:", JSON.stringify(data, null, 2));

  // iterate over all sections from the first route and sum up delays if needed
  const firstRoute = data?.routes?.[0];
  let delay = 0, duration = 0, typical = 0;
  for (const section of firstRoute?.sections || []) {
    console.log(`Section from ${latLngToString(section.departure.place.location)} to ${latLngToString(section.arrival.place.location)}`);
    const summary = section?.travelSummary ?? {};
    const sTypical = summary.typicalDuration; // convert to minutes
    const sDuration = summary.duration; // convert to minutes
    // delay is the difference between actual duration and typical duration
    const sDelay = Math.floor((sDuration - sTypical) / 60);
    delay += sDelay;
    duration += sDuration;
    typical += sTypical;
    console.log(`Section delay: ${sDelay} minutes (duration: ${sDuration}, typical: ${sTypical})`);
  }

  console.log(`Calculated delay: ${delay} minutes (duration: ${duration}, typical: ${typical})`);
  return delay;
}