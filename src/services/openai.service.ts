import OpenAI from "openai";
import { MessageInput, MessageDetails } from "../shared";

export class OpenAIUnretriableError extends Error {
  constructor() {
    super('OpenAIUnretriableError');
  }
}

const DELAY_AGENT_DEFINITION = `You are an assistant that writes clear, empathetic freight delay notifications for customers. Keep it concise and actionable.`;


// This function connects with the openai api to generate a delay message 
// using the route details and delay duration
export async function generateDelayMessage(input: MessageInput): Promise<MessageDetails> {
  const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });
  const prompt = `
    Generate a professional email message to notify the customer "${input.customer.name}" 
    about a delay of ${input.delay} minutes on their route from ${input.route.origin.address} to ${input.route.destination.address}.
    The email should be concise and polite. 
    If the delay is more than 60 minutes, format it as hours and minutes.
    Your response must be only a json without any formatting so I can parse it.
    The json must have the fields "subject" and "html".
    The subject should show the route and the delay duration.
    The html should contains a message in html code and be signed by "Levity Team".
    Use bold text for important information like route and delay duration.`;

  let text;
  try {
    const res = await openai.responses.create({
      model: "gpt-4o-mini",
      input: [
        { role: "system", content: DELAY_AGENT_DEFINITION },
        { role: "user", content: prompt }
      ],
    });
    text = res.output_text;
    console.log("OpenAI response:", text);
  } catch (err) {
    console.error("Error calling OpenAI:", err);
    if (err instanceof OpenAI.APIError) {
      console.log(err.requestID);
      console.log(err.status); // 400
      console.log(err.name); // BadRequestError
      if (err.status < 429) {
        // retryable errors are handled by Temporal retries
        // for non-retryable errors we throw a special error type
        // so the workflow can handle it differently if needed
        console.log("Non-retryable OpenAI error, throwing OpenAIUnretriableError");
        throw new OpenAIUnretriableError();
      }
    } 
    throw new Error(`Error generating delay message: ${err}`);
  }
  
  if (!text) {
    throw new Error("No response from OpenAI");
  }
  return JSON.parse(text) as MessageDetails;
}