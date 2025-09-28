// Set a dummy API key before importing the service to avoid constructor errors.
process.env.RESEND_API_KEY = 'dummy-key-for-testing';

import { describe, it, afterEach, before } from 'mocha';
import assert from 'assert';
import sinon from 'sinon';
import proxyquire from 'proxyquire';
import { MessageDetails } from '../shared';
describe('resend.service', () => {
  // It's a good practice to ensure the environment variable is set for all tests in this suite.
  before(() => {
    if (!process.env.RESEND_API_KEY) {
      process.env.RESEND_API_KEY = 'dummy-key-for-testing';
    }
  });

  afterEach(() => {
    sinon.restore();
  });

  const validMessageDetails: MessageDetails = {
    to: 'test@example.com',
    from: 'onboarding@resend.dev',
    subject: 'Test Subject',
    html: '<p>Test HTML</p>',
  };

  describe('sendEmail', () => {
    it('should send an email successfully and return the ID', async () => {
      const expectedId = 'resend-id-123';
      const mockResponse = {
        data: { id: expectedId },
        error: null,
      };

      const sendStub = sinon.stub().resolves(mockResponse);
      const resendMock = {
        Resend: sinon.stub().returns({
          emails: { send: sendStub },
        }),
      };

      const resendService = proxyquire('../services/resend.service', {
        resend: resendMock,
      });

      const result = await resendService.sendEmail(validMessageDetails);

      assert.strictEqual(result, expectedId);
      assert(sendStub.calledOnceWith(validMessageDetails), 'Expected resend.emails.send to be called with the message details');
    });

    it('should throw an error if the Resend API returns an error', async () => {
      const errorMessage = 'Failed to send';
      const mockResponse = {
        data: null,
        error: {
          name: 'validation_error' as const,
          message: errorMessage,
        },
      };

      const sendStub = sinon.stub().resolves(mockResponse);
      const resendMock = {
        Resend: sinon.stub().returns({
          emails: { send: sendStub },
        }),
      };

      const resendService = proxyquire('../services/resend.service', {
        resend: resendMock,
      });
      await assert.rejects(
        resendService.sendEmail(validMessageDetails),
        new Error(`Error sending email: ${errorMessage}`)
      );
    });
  });
});