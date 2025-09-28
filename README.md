# Route Delay Notification Workflow

This project demonstrates a Temporal workflow that monitors a route for traffic delays. If a significant delay is detected, it uses AI to generate a notification message and sends it via email.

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
