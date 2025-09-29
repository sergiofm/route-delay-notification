import { TestWorkflowEnvironment } from '@temporalio/testing';
import { after, before, it, describe } from 'mocha';
import { Worker } from '@temporalio/worker';
import { notifyDelay } from '../workflows';
import assert from 'assert';
import { DelayNotificationInput, MessageDetails } from '../shared';
import { OpenAIUnretriableError } from '../services/openai.service';
import { ApplicationFailure } from '@temporalio/common';

describe('notifyDelay Workflow', function () {
  // Set a 10-second timeout for all tests and hooks in this suite
  this.timeout(10000);

  let testEnv: TestWorkflowEnvironment;

  before(async () => {
    testEnv = await TestWorkflowEnvironment.createLocal();
  });

  after(async () => {
    await testEnv?.teardown();
  });

  const baseInput: DelayNotificationInput = {
    route: {
      origin: { address: 'Berlin', location: { lat: 0, lng: 0 } },
      destination: { address: 'Valencia', location: { lat: 0, lng: 0 } },
    },
    customer: { name: 'Test Customer', email: 'test@example.com', phone: '' },
    delayThresholdMinutes: 20,
  };

  it('successfully notifies when delay is above threshold', async () => {
    const { client, nativeConnection } = testEnv;
    const taskQueue = 'test-success';

    const worker = await Worker.create({
      connection: nativeConnection,
      taskQueue,
      workflowsPath: require.resolve('../workflows'),
      activities: {
        calculateRouteDelay: async () => 30,
        generateDelayMessageLLM: async (): Promise<MessageDetails> => ({
          to: 'test@example.com',
          from: 'onboarding@resend.dev',
          subject: 'AI Subject',
          html: '<p>AI HTML</p>',
        }),
        sendNotification: async () => 'mock-email-id',
        generateDelayMessageTemplate: async () => {
          throw new Error('Fallback should not be called');
        },
      },
    });

    const result = await worker.runUntil(
      client.workflow.execute(notifyDelay, {
        args: [baseInput],
        workflowId: 'test-workflow-success',
        taskQueue,
      })
    );

    const expectedResult =
      `Delay notification with id mock-email-id sent to ${baseInput.customer.email} for route from ${baseInput.route.origin.address} to ${baseInput.route.destination.address} with a delay of 30 minutes.`;
    assert.strictEqual(
      result,
      expectedResult
    );
  });

  it('completes without notification if delay is below threshold', async () => {
    const { client, nativeConnection } = testEnv;
    const taskQueue = 'test-no-delay';

    const worker = await Worker.create({
      connection: nativeConnection,
      taskQueue,
      workflowsPath: require.resolve('../workflows'),
      activities: {
        calculateRouteDelay: async () => 10, // Below threshold
        generateDelayMessageLLM: async () => {
          throw new Error('AI should not be called');
        },
        sendNotification: async () => {
          throw new Error('Notification should not be called');
        },
        generateDelayMessageTemplate: async () => {
          throw new Error('Fallback should not be called');
        },
      },
    });

    const result = await worker.runUntil(
      client.workflow.execute(notifyDelay, {
        args: [baseInput],
        workflowId: 'test-workflow-no-delay',
        taskQueue,
      })
    );

    assert.ok(result.includes('Delay (10m) below the threshold'));
  });

  it('uses fallback message when AI generation fails', async () => {
    const { client, nativeConnection } = testEnv;
    const taskQueue = 'test-fallback';

    const worker = await Worker.create({
      connection: nativeConnection,
      taskQueue,
      workflowsPath: require.resolve('../workflows'),
      activities: {
        calculateRouteDelay: async () => 45,
        generateDelayMessageLLM: async () => {
          throw new Error('AI service unavailable');
        },
        generateDelayMessageTemplate: async (): Promise<MessageDetails> => ({
          to: 'test@example.com',
          from: 'onboarding@resend.dev',
          subject: 'Fallback Subject',
          html: '<p>Fallback HTML</p>',
        }),
        sendNotification: async () => 'mock-email-id',
      },
    });

    const result = await worker.runUntil(
      client.workflow.execute(notifyDelay, {
        args: [baseInput],
        workflowId: 'test-workflow-fallback',
        taskQueue,
      })
    );

    const expectedResult =
      `Delay notification with id mock-email-id sent to ${baseInput.customer.email} for route from ${baseInput.route.origin.address} to ${baseInput.route.destination.address} with a delay of 45 minutes.`;
    assert.strictEqual(
      result,
      expectedResult
    );
  });

  it('uses fallback on non-retryable AI error', async () => {
    const { client, nativeConnection } = testEnv;
    const taskQueue = 'test-non-retryable';

    const worker = await Worker.create({
      connection: nativeConnection,
      taskQueue,
      workflowsPath: require.resolve('../workflows'),
      activities: {
        calculateRouteDelay: async () => 45,
        generateDelayMessageLLM: async () => {
          throw new OpenAIUnretriableError();
        },
        generateDelayMessageTemplate: async (): Promise<MessageDetails> => ({
          to: 'test@example.com',
          from: 'onboarding@resend.dev',
          subject: 'Fallback Subject',
          html: '<p>Fallback HTML</p>',
        }),
        sendNotification: async () => 'mock-email-id',
      },
    });

    const result = await worker.runUntil(
      client.workflow.execute(notifyDelay, {
        args: [baseInput],
        workflowId: 'test-workflow-non-retryable',
        taskQueue,
      })
    );
    const expectedResult =
      `Delay notification with id mock-email-id sent to ${baseInput.customer.email} for route from ${baseInput.route.origin.address} to ${baseInput.route.destination.address} with a delay of 45 minutes.`;
    assert.strictEqual(
      result,
      expectedResult
    );
  });

  it('fails if both AI and fallback message generation fail', async () => {
    const { client, nativeConnection } = testEnv;
    const taskQueue = 'test-gen-fail';

    const worker = await Worker.create({
      connection: nativeConnection,
      taskQueue,
      workflowsPath: require.resolve('../workflows'),
      activities: {
        calculateRouteDelay: async () => 45,
        generateDelayMessageLLM: async () => {
          throw new Error('AI service unavailable');
        },
        generateDelayMessageTemplate: async () => {
          throw new Error('Fallback service also unavailable');
        },
        sendNotification: async () => {
          /* should not be called */
        },
      },
    });

    await assert.rejects(
      worker.runUntil(
        client.workflow.execute(notifyDelay, {
          args: [baseInput],
          workflowId: 'test-workflow-gen-fail',
          taskQueue,
        })
      ),
      (err: any) => {
        assert(err.cause instanceof ApplicationFailure, 'Error cause should be an ApplicationFailure');
        assert.ok(err.cause.message.includes('Error generating the delay message fallback'));
        return true;
      }
    );
  });

  it('fails if sending the notification fails', async () => {
    const { client, nativeConnection } = testEnv;
    const taskQueue = 'test-send-fail';

    const worker = await Worker.create({
      connection: nativeConnection,
      taskQueue,
      workflowsPath: require.resolve('../workflows'),
      activities: {
        calculateRouteDelay: async () => 45,
        generateDelayMessageLLM: async (): Promise<MessageDetails> => ({
          to: 'test@example.com',
          from: 'onboarding@resend.dev',
          subject: 'AI Subject',
          html: '<p>AI HTML</p>',
        }),
        sendNotification: async () => {
          throw new Error('Notification service down');
        },
        generateDelayMessageTemplate: async () => {
          throw new Error('Fallback should not be called');
        },
      },
    });

    await assert.rejects(
      worker.runUntil(
        client.workflow.execute(notifyDelay, {
          args: [baseInput],
          workflowId: 'test-workflow-send-fail',
          taskQueue,
        })
      ),
      (err: any) => {
        assert(err.cause instanceof ApplicationFailure, 'Error cause should be an ApplicationFailure');
        assert.ok(err.cause.message.includes('Error sending the notification'));
        return true;
      }
    );
  });

  it('fails if delay calculation fails', async () => {
    const { client, nativeConnection } = testEnv;
    const taskQueue = 'test-delay-calc-fail';

    const worker = await Worker.create({
      connection: nativeConnection,
      taskQueue,
      workflowsPath: require.resolve('../workflows'),
      activities: {
        calculateRouteDelay: async () => {
          // Throw an ApplicationFailure to simulate a non-retryable activity failure.
          // This is what the workflow would see after retries are exhausted.
          throw ApplicationFailure.create({ message: 'HERE API unavailable', nonRetryable: true });
        },
      },
    });

    await assert.rejects(
      worker.runUntil(
        client.workflow.execute(notifyDelay, { args: [baseInput], workflowId: 'test-workflow-delay-calc-fail', taskQueue })
      ),
      (err: any) => {
        assert(err.cause instanceof ApplicationFailure, 'Error cause should be an ApplicationFailure');
        assert.ok(err.cause.message.includes('Error calculating the route delay'));
        return true;
      }
    );
  });
});