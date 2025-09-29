# Route Delay Notification Workflow

Freight delay notification demo using Temporal.
It computes live route delay (HERE), generates a customer-facing delay message (OpenAI) with a fallback path if AI generation fails, and sends the email (Resend).

##What it does

* Delay calculation (HERE Routing v8): compares duration (with traffic) vs baseDuration (no traffic) to compute the delay in minutes.
* Message generation (OpenAI): crafts the notification text.
* Fallback strategy: if the OpenAI activity fails after Temporal retries, the workflow falls back to a deterministic/template message.
* Email delivery (Resend): sends the final message to the recipient.

## Prerequisites

- Node.js (v18 or later)
- Temporal CLI

## External Services

This project relies on the following external services. You will need to create an account and obtain API keys for each of them to run the application.

-   **[HERE API](https://developer.here.com/)**: Used to fetch real-time and typical travel duration to calculate route delays.
-   **[OpenAI API](https://platform.openai.com/)**: Used to dynamically generate a human-like notification message when a delay is detected.
-   **[Resend](https://resend.com/)**: Used to send the final notification via email.

## Setup

1.  **Install Dependencies:**

    ```bash
    npm install
    ```

2.  **Set Up Environment Variables:**

    Create a `.env` file in the root of the project and add the API keys obtained from the services listed above. This file is loaded automatically by the services.

    ```env
    # Get your key from https://platform.openai.com/api-keys
    OPENAI_API_KEY="sk-..."

    # Get your key from https://resend.com/api-keys
    RESEND_API_KEY="re_..."

    # Get your key from https://developer.here.com/
    HERE_API_KEY="..."
    ```

## Running the Application

You will need three separate terminal windows to run the full application.

### 1. Start the Temporal Server

In your first terminal, start the local Temporal development server:

```bash
temporal server start-dev
```

### 2. Start the Worker

In your second terminal, start the Temporal Worker. It will connect to the server, listen for tasks on the `route-delay-notification` task queue, and execute the Workflows and Activities.

```bash
npm run start.watch
```

### 3. Run the Client

In your third terminal, run the client to start a new Workflow execution. This will trigger the `notifyDelay` workflow.

```bash
npm run workflow
```
To test different scenarios, you can edit the inputs object in the src/client.ts file before running the command. The comments in the file explain the different properties you can modify, such as changing the route or the delay threshold.

## Development

### Running Tests

To run the full suite of unit and integration tests, use:

```bash
npm test
```

### Formatting and Linting

- To format your code according to the rules in `.prettierrc`:
  ```bash
  npm run format
  ```
- To lint your code according to the rules in `eslintrc.js`:
  ```bash
  npm run lint
  ```

## Design notes

**Workflow:** `notifyDelay(input: DelayNotificationInput)`

* **Activities (proxied via `proxyActivities`)**

  * `calculateRouteDelay(route)`: returns the delay (in minutes) for the given route.
  * `generateDelayMessage({ route, customer, delay })`: primary message generation (AI).
  * `sendNotification(messageDetails)`: sends the final email.

* **Retry policy (applies to activities via `proxyActivities`)**

  * `initialInterval`: **1 second**
  * `maximumInterval`: **1 minute**
  * `backoffCoefficient`: **2**
  * `maximumAttempts`: **3**
  * `startToCloseTimeout`: **1 minute**

* **Delay threshold short-circuit**

  * If `delay <= input.delayThresholdMinutes`, the workflow **returns early** with a “no delay identified” message and **does not** generate or send a notification.

* **Error handling**

  * Failures in `calculateRouteDelay`, `generateDelayMessage`, or `sendNotification` are **caught** and re-thrown as `ApplicationFailure` with a clear error message.
  * Temporal automatically retries the failed **activity** according to the retry policy above (e.g., transient network errors).

* **Message generation fallback**

  * If the primary AI-based message generation **still fails after Temporal retries**, the workflow **falls back** to a deterministic/template message path so a notification can still be produced.
  * The fallback path **does not depend on external AI** and uses the available `route`, `customer`, and `delay` inputs to produce a concise message.

* **Email delivery**

  * `sendNotification(messageDetails)` is invoked only when a delay above the threshold is detected and a message (AI or fallback) has been produced.

* **Delay computation (HERE Routing v8)**

  * The delay is derived from HERE’s summary fields:

    * **`typicalDuration`** = estimated travel time **without** traffic
    * **`duration`** = travel time **with** current/typical traffic
  * **Formula:** `delay = Math.floor((duration − typicalDuration) / 60)`
  * **Obs:** All sections of the route are considered.

