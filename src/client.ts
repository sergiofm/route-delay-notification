import { Connection, WorkflowClient } from '@temporalio/client';
import { notifyDelay } from './workflows';
import type { DelayNotificationInput } from './shared';

import { NAMESPACE, TASK_QUEUE_NAME } from './shared';

async function run() {
  const connection = await Connection.connect();
  const client = new WorkflowClient({ connection, namespace: NAMESPACE });

  // These are the inputs passed to the Workflow.
  // You can modify these values to test different scenarios.
  const inputs: DelayNotificationInput = {
    // The route to monitor for delays.
    route: {
      // The starting point of the route.
      origin: {
        address: "Große Hamburger Str. 17, 10115 Berlin, Germany",
        location: {
          lat: 52.524799600998335, 
          lng: 13.398547982035755,
        },
      },
      // The end point of the route.
      destination: {
        address: "Carrer Alqueria Nova, 12, 46910 València, Valencia, Spain",
        location: {
          lat: 39.41531255592338,
          lng: -0.38743093400054907,
        },
      },
    },
    // Information about the customer to be notified.
    customer: {
      name: "Sergio Mendonça",
      email: "sergio.mendonca@gmail.com",
      phone: "+49123456789",
    },
    // The minimum delay in minutes that will trigger a notification.
    // If the calculated delay is less than this value, the workflow will complete without sending an email.
    delayThresholdMinutes: 3,
    // Optional: The departure time in ISO 8601 format.
    // If commented out or not provided, the current time will be used.
    // departureTimeISO: "2025-09-29T07:59:11+02:00",
  };

  console.log(
    `Sending delay notification for route from ${inputs.route.origin.address} to ${inputs.route.destination.address} to customer ${inputs.customer.name} (${inputs.customer.email})`
  );

  const handle = await client.start(notifyDelay, {
    args: [inputs],
    taskQueue: TASK_QUEUE_NAME,
    workflowId: 'route-delay-notification-' + Date.now(),
  });

  console.log(
    `Started Workflow ${handle.workflowId} with RunID ${handle.firstExecutionRunId}`
  );
  console.log(await handle.result());
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
