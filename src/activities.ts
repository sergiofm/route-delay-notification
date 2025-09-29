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
export async function generateDelayMessageLLM(messageInput: MessageInput): Promise<MessageDetails> {
  const messageDetails = await openaiservice.generateDelayMessage(messageInput);
  messageDetails.to = messageInput.customer.email;
  messageDetails.from = "onboarding@resend.dev";
  return messageDetails;
}

export async function generateDelayMessageTemplate(messageInput: MessageInput): Promise<MessageDetails> {
  //fixed message for now
  return {
    to: messageInput.customer.email,
    from: "onboarding@resend.dev",
    subject: `Delay of ${messageInput.delay} on your route from ${messageInput.route.origin.address} to ${messageInput.route.destination.address}`,
    html: `<p>Dear ${messageInput.customer.name},</p>
      <p>There is a delay of <strong>${messageInput.delay}</strong> minutes on your route from 
      <strong>${messageInput.route.origin.address}</strong> to <strong>${messageInput.route.destination.address}</strong>.</p>
      <p>Safe travels!</p>
      <p>Levity Team</p>`
  }
}

// This function connects with the resend api to send the notification via email
export async function sendNotification(messageDetails: MessageDetails): Promise<string> {
  return resendservice.sendEmail(messageDetails);
}