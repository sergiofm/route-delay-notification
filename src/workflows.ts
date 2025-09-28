import { proxyActivities } from '@temporalio/workflow';
import { ApplicationFailure } from '@temporalio/common';
import { DelayNotificationInput, DELAY_THRESHOLD_MINUTES } from "./shared";
import type * as activities from './activities';

// Add Workflow Definitions here.
export async function notifyDelay(input: DelayNotificationInput): Promise<string> {
  const { route, driver } = input;
  const { calculateRouteDelay, generateDelayMessage, sendNotification } = proxyActivities<typeof activities>({
    // RetryPolicy specifies how to automatically handle retries if an Activity fails.
    retry: {
      initialInterval: '1 second',
      maximumInterval: '1 minute',
      backoffCoefficient: 2,
      maximumAttempts: 10,
      // nonRetryableErrorTypes: ['InvalidAccountError', 'InsufficientFundsError'],
    },
    startToCloseTimeout: '1 minute',
  });

  let delay = 0;
  try {
    delay = await calculateRouteDelay(route);
  } catch (delayErr) {
    throw new ApplicationFailure(`Error calculating the route dealy: ${delayErr}`);
  }

  if (delay <= DELAY_THRESHOLD_MINUTES) {
    // No delay identified, workflow completed
    return `No delay identified for route from ${route.start} to ${route.end}.`;
  }

  //delay identified, proceed to generate and send notification
  let messageDetails;
  try {
    messageDetails = await generateDelayMessage({ route, driver, delay });
  } catch (messageErr) {
    throw new ApplicationFailure(`Error generating the delay message: ${messageErr}`);
  }

  // Send the notification
  try {
    await sendNotification(messageDetails);
  } catch (notificationErr) {
    throw new ApplicationFailure(`Error sending the notification: ${notificationErr}`);
  }
  
  return `Delay notification sent to ${driver.email} for route from ${route.start} to ${route.end} with a delay of ${delay} minutes.`;
}
