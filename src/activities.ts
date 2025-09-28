import { Route, MessageInput, MessageDetails } from "./shared";

// This function connects with the traffic api to calculate the delay 
// for a given route and returns the delay in minutes
export async function calculateRouteDelay(route: Route): Promise<number> {
  //fake implementation for now
  if (route.start === "Berlin" && route.end === "Hamburg") {
    return 45; // Simulated delay of 15 minutes
  }
  return 0;
}

// This function connects with the openai api to generate a delay message 
export async function generateDelayMessage(messageInput: MessageInput): Promise<MessageDetails> {
  //fixed message for now
  return {
    to: messageInput.driver.email,
    from: "notification@levity.ai",
    subject: `Delay on your route from ${messageInput.route.start} to ${messageInput.route.end}`,
    message: `Hello ${messageInput.driver.name},\n\n
      There is a delay of ${messageInput.delay} minutes on your route from ${messageInput.route.start} to ${messageInput.route.end}.\n\n
      Safe travels!\n\n
      Levity Team`
  }
}

// This function connects with the sendgrid api to send the notification via email
export async function sendNotification(messageDetails: MessageDetails): Promise<void> {
  //fake implementation for now
  console.log(`Email sent to ${messageDetails.to} with subject "${messageDetails.subject}" and message: ${messageDetails.message}`);
}