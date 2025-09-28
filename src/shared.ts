export const TASK_QUEUE_NAME = 'route-delay-notification';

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