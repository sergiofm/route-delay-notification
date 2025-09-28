import { Route, MessageInput, MessageDetails } from "./shared";
import * as openaiservice from "./services/openai.service";
import * as resendservice from "./services/resend.service";
import * as hereservice from "./services/here.service";

// This function connects with the traffic api to calculate the delay 
// for a given route and returns the delay in minutes
export async function calculateRouteDelay(route: Route): Promise<number> {
    return hereservice.getHereDelay(route);
}

// This function connects with the openai api to generate a delay message 
export async function generateDelayMessage(messageInput: MessageInput): Promise<MessageDetails> {
  const messageDetails = await openaiservice.generateDelayMessage(messageInput);
  messageDetails.to = messageInput.driver.email;
  messageDetails.from = "onboarding@resend.dev";
  return messageDetails;
}

// This function connects with the resend api to send the notification via email
export async function sendNotification(messageDetails: MessageDetails): Promise<void> {
  resendservice.sendEmail(messageDetails);
}