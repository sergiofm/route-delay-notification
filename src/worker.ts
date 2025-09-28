import "dotenv/config"; // loads .env automatically
import { Worker } from '@temporalio/worker';
import * as activities from './activities';
import { NAMESPACE, TASK_QUEUE_NAME } from './shared';

async function run() {
  // Register Workflows and Activities with the Worker and connect to
  // the Temporal server.
  const worker = await Worker.create({
    workflowsPath: require.resolve('./workflows'),
    activities,
    namespace: NAMESPACE,
    taskQueue: TASK_QUEUE_NAME,
  });

  // Start accepting tasks from the Task Queue.
  await worker.run();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});