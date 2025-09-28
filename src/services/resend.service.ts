import { Resend, CreateEmailResponse } from 'resend';
import { MessageDetails } from "../shared";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendEmail(messageDetails: MessageDetails): Promise<CreateEmailResponse> {
  console.log("Sending email with Resend:", messageDetails);
  const res = await resend.emails.send(messageDetails);
  console.log("Resend response:", res);
  if (res.error) {
    throw new Error(`Error sending email: ${res.error.message}`);
  }
  return res;
}