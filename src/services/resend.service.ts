import { Resend } from 'resend';
import { MessageDetails } from "../shared";

export async function sendEmail(messageDetails: MessageDetails): Promise<string> {
  const resend = new Resend(process.env.RESEND_API_KEY);
  console.log("Sending email with Resend:", messageDetails);
  const { data, error } = await resend.emails.send(messageDetails);
  if (error) {
    throw new Error(`Error sending email: ${error.message}`);
  }
  return data.id;
}