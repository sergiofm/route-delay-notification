export const NAMESPACE = 'default';
export const TASK_QUEUE_NAME = 'route-delay-notification';
export const DELAY_THRESHOLD_MINUTES = 30;

export type Route = {
  start: string;
  end: string;
};

export type Driver = {
    name: string;
    email: string;
    phone: string;
}

export type MessageInput = {
  route: Route;
  delay: number;
  driver: Driver;
};

export type MessageDetails = {
    to: string;
    from: string;
    subject: string;
    message: string;
};

export type DelayNotificationInput = {
    route: Route;
    driver: Driver;
};