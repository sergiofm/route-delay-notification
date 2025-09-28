import { Connection, WorkflowClient } from '@temporalio/client';
import { notifyDelay } from './workflows';
import type { DelayNotificationInput } from './shared';

import { NAMESPACE, TASK_QUEUE_NAME } from './shared';

async function run() {
  const connection = await Connection.connect();
  const client = new WorkflowClient({ connection, namespace: NAMESPACE });

  const details: DelayNotificationInput = {
    route: {
      origin: {
        address: "Große Hamburger Str. 17, 10115 Berlin, Germany",
        location: {
          lat: 52.524799600998335, 
          lng: 13.398547982035755,
        },
      },
      destination: {
        address: "Carrer Alqueria Nova, 12, 46910 València, Valencia, Spain",
        location: {
          lat: 39.41531255592338,
          lng: -0.38743093400054907,
        },
      },  
    },
    driver: {
      name: "Sergio Mendonça",
      email: "sergio.mendonca@gmail.com",
      phone: "+49123456789",
    },
    delayThresholdMinutes: 20,
    // departureTimeISO: "2025-09-29T07:59:11+02:00",
    departureTimeISO: new Date().toISOString(),
  };

  console.log(
    `Sending delay notification for route from ${details.route.origin.address} to ${details.route.destination.address} to driver ${details.driver.name} (${details.driver.email})`
  );

  const handle = await client.start(notifyDelay, {
    args: [details],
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
