import { describe, it, afterEach } from 'mocha';
import assert from 'assert';
import sinon from 'sinon';

// Import the modules to be mocked
import * as openaiservice from '../services/openai.service';
import * as resendservice from '../services/resend.service';
import * as hereservice from '../services/here.service';

// Import the module to be tested
import * as activities from '../activities';

import { Route, MessageInput, MessageDetails } from '../shared';

describe('activities', () => {
  afterEach(() => {
    sinon.restore();
  });

  describe('calculateRouteDelay', () => {
    it('should call hereservice.getHereDelay and return its result', async () => {
      const route: Route = {
        origin: { address: 'A', location: { lat: 0, lng: 0 } },
        destination: { address: 'B', location: { lat: 1, lng: 1 } },
      };
      const expectedDelay = 15;

      const getHereDelayStub = sinon.stub(hereservice, 'getHereDelay').resolves(expectedDelay);

      const result = await activities.calculateRouteDelay(route);

      assert.strictEqual(result, expectedDelay);
      assert(getHereDelayStub.calledOnceWith(route), 'Expected hereservice.getHereDelay to be called with the route');
    });
  });

  describe('generateDelayMessageLLM', () => {
    it('should call openaiservice.generateDelayMessage and enrich the result', async () => {
      const messageInput: MessageInput = {
        route: {
          origin: { address: 'A', location: { lat: 0, lng: 0 } },
          destination: { address: 'B', location: { lat: 1, lng: 1 } },
        },
        customer: { name: 'Test Customer', email: 'test@example.com', phone: '' },
        delay: 30,
      };

      const aiMessageDetails: Omit<MessageDetails, 'to' | 'from'> = {
        subject: 'AI Subject',
        html: '<p>AI HTML</p>',
      };

      const generateMessageStub = sinon.stub(openaiservice, 'generateDelayMessage').resolves(aiMessageDetails as MessageDetails);

      const result = await activities.generateDelayMessageLLM(messageInput);

      const expectedDetails: MessageDetails = {
        ...aiMessageDetails,
        to: messageInput.customer.email,
        from: 'onboarding@resend.dev',
      };

      assert.deepStrictEqual(result, expectedDetails);
      assert(generateMessageStub.calledOnceWith(messageInput), 'Expected openaiservice.generateDelayMessage to be called with the messageInput');
    });
  });

  describe('generateDelayMessageTemplate', () => {
    it('should generate a static, correctly formatted message', async () => {
      const messageInput: MessageInput = {
        route: {
          origin: { address: 'Origin City', location: { lat: 0, lng: 0 } },
          destination: { address: 'Destination City', location: { lat: 1, lng: 1 } },
        },
        customer: { name: 'Test Customer', email: 'test@example.com', phone: '' },
        delay: 45,
      };

      const result = await activities.generateDelayMessageTemplate(messageInput);

      assert.strictEqual(result.to, 'test@example.com');
      assert.strictEqual(result.from, 'onboarding@resend.dev');
      assert.ok(result.subject.includes('Delay of 45'));
      assert.ok(result.html.includes('Dear Test Customer'));
      assert.ok(result.html.includes('<strong>45</strong> minutes'));
      assert.ok(result.html.includes('<strong>Origin City</strong> to <strong>Destination City</strong>'));
    });
  });

  describe('sendNotification', () => {
    it('should call resendservice.sendEmail and return the resulting ID', async () => {
      const messageDetails: MessageDetails = {
        to: 'test@example.com',
        from: 'onboarding@resend.dev',
        subject: 'Test Subject',
        html: '<p>Test HTML</p>',
      };
      const expectedId = 'email-id-123';

      const sendEmailStub = sinon.stub(resendservice, 'sendEmail').resolves(expectedId);

      const result = await activities.sendNotification(messageDetails);

      assert.strictEqual(result, expectedId, 'Expected the activity to return the email ID');
      assert(sendEmailStub.calledOnceWith(messageDetails), 'Expected resendservice.sendEmail to be called with the message details');
    });
  });
});