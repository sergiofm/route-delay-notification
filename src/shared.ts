export const NAMESPACE = 'default';
export const TASK_QUEUE_NAME = 'route-delay-notification';

export type LatLng = { lat: number; lng: number; }
// Helper function to convert LatLng to string
export function latLngToString(latlng: LatLng): string {
  return `${latlng.lat},${latlng.lng}`;
}

export type Place = {
  address: string;
  location: LatLng;
};


export type Route = {
  origin: Place;
  destination: Place;
  departureTimeISO?: string;
};

export type Customer = {
    name: string;
    email: string;
    phone: string;
}

export type MessageInput = {
  route: Route;
  delay: number;
  customer: Customer;
};

export type MessageDetails = {
    to: string;
    from: string;
    subject: string;
    html: string;
};

export type DelayNotificationInput = {
    route: Route;
    customer: Customer;
    delayThresholdMinutes: number;
    departureTimeISO?: string;
};