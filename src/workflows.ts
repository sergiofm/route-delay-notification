import { proxyActivities } from '@temporalio/workflow';
import { ApplicationFailure } from '@temporalio/common';
import { DelayNotificationInput } from "./shared";
import type * as activities from './activities';

// Configure activities with retries and timeouts
const retryActivities = proxyActivities<typeof activities>({
  retry: {
    initialInterval: '1 second',
    maximumInterval: '1 minute',
    backoffCoefficient: 2,
    maximumAttempts: 3,
    nonRetryableErrorTypes: ['OpenAIUnretriableError'],
  },
  startToCloseTimeout: '1 minute',
});

// Fallback activities with no retries and short timeout
const fallbackActivities = proxyActivities<typeof activities>({
  retry: { maximumAttempts: 1 },              // fallback should not loop
  startToCloseTimeout: '5 seconds',
});

// Workflow Definition.
export async function notifyDelay(input: DelayNotificationInput): Promise<string> {
  const { route, customer, delayThresholdMinutes } = input;
  const { calculateRouteDelay, generateDelayMessageLLM, sendNotification } = retryActivities;
  const { generateDelayMessageTemplate } = fallbackActivities

  let delay = 0;
  try {
    console.log(`Calculating delay for route from ${route.origin.address} to ${route.destination.address}`);
    delay = await calculateRouteDelay(route);
  } catch (delayErr) {
    throw new ApplicationFailure(`Error calculating the route delay: ${delayErr}`);
  }

  if (delay < delayThresholdMinutes) {
    // No delay identified, workflow completed
    console
    return `Delay (${delay}m) below the threshold (${delayThresholdMinutes}m) for route from ${route.origin.address} to ${route.destination.address}.`;
  }

  //delay identified, proceed to generate and send notification
  let messageDetails;
  try {
    // Generate the notification message using LLM
    console.log(`Generating delay message for customer ${customer.name} (${customer.email}) using LLM`);
    messageDetails = await generateDelayMessageLLM({ route, customer, delay });
  } catch (messageErr) {
    // Fallback to a fixed message if AI generation fails
    console.warn(`AI message generation failed, using fallback: ${messageErr}`);
    try {
      console.log(`Generating delay message for customer ${customer.name} (${customer.email}) using template fallback`);
      messageDetails = await generateDelayMessageTemplate({ route, customer, delay });
    } catch (fallbackErr) {
      throw new ApplicationFailure(`Error generating the delay message fallback: ${fallbackErr}`);
    }
  }

  // Send the notification
  let notificationId = '';
  try {
    console.log(`Sending notification to customer ${customer.name} (${customer.email})`);
    notificationId = await sendNotification(messageDetails);
    console.log(`Notification sent with ID: ${notificationId}`);
  } catch (notificationErr) {
    throw new ApplicationFailure(`Error sending the notification: ${notificationErr}`);
  }

  console.log(`Delay notification with id ${notificationId} sent to ${customer.email} for route from ${route.origin.address} to ${route.destination.address} with a delay of ${delay} minutes.`);
  return `Delay notification with id ${notificationId} sent to ${customer.email} for route from ${route.origin.address} to ${route.destination.address} with a delay of ${delay} minutes.`;
}
