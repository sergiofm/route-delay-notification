import { Route, MessageInput, MessageDetails } from "./shared";
import * as openaiservice from "./services/openai.service";

// This function connects with the traffic api to calculate the delay 
// for a given route and returns the delay in minutes
export async function calculateRouteDelay(route: Route): Promise<number> {
  //fake implementation for now
  if (route.start === "Berlin" && route.end === "Hamburg") {
    //return a random delay between 40 and 120 minutes for this route
    return Math.floor(Math.random() * 80) + 40;
  }
  return 0;
}

// This function connects with the openai api to generate a delay message 
export async function generateDelayMessage(messageInput: MessageInput): Promise<MessageDetails> {
  const messageDetails = await openaiservice.generateDelayMessage(messageInput);
  messageDetails.to = messageInput.driver.email;
  messageDetails.from = "notification@levity.ai";
  return messageDetails;
}

// This function connects with the sendgrid api to send the notification via email
export async function sendNotification(messageDetails: MessageDetails): Promise<void> {
  //fake implementation for now
  console.log(`Email sent to ${messageDetails.to} with subject "${messageDetails.subject}" and message: ${messageDetails.message}`);
}