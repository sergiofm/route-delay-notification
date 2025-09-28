import { Connection, WorkflowClient } from '@temporalio/client';
import { notifyDelay } from './workflows';
import type { DelayNotificationInput } from './shared';

import { NAMESPACE, TASK_QUEUE_NAME } from './shared';

async function run() {
  const connection = await Connection.connect();
  const client = new WorkflowClient({ connection, namespace: NAMESPACE });

  const details: DelayNotificationInput = {
    route: {
      start: "Berlin",
      end: "Hamburg",
    },
    driver: {
      name: "Sergio Mendonça",
      email: "sergio.mendonca@gmail.com",
      phone: "+49123456789",
    }
  };

  console.log(
    `Sending delay notification for route from ${details.route.start} to ${details.route.end} to driver ${details.driver.name} (${details.driver.email})`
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
