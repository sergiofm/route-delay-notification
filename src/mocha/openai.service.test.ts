// Set a dummy API key before importing the service to avoid constructor errors.
process.env.OPENAI_API_KEY = 'dummy-key-for-testing';

import { describe, it, afterEach, before } from 'mocha';
import assert from 'assert';
import sinon from 'sinon';
import OpenAI, { APIError } from 'openai';
import * as openaiService from '../services/openai.service';
import { MessageInput } from '../shared';

describe('openai.service', () => {
  // It's a good practice to ensure the environment variable is set for all tests in this suite.
  before(() => {
    if (!process.env.OPENAI_API_KEY) process.env.OPENAI_API_KEY = 'dummy-key-for-testing';
  });

  afterEach(() => {
    sinon.restore();
  });

  const validInput: MessageInput = {
    route: {
      origin: { address: 'Berlin', location: { lat: 0, lng: 0 } },
      destination: { address: 'Valencia', location: { lat: 0, lng: 0 } },
    },
    customer: { name: 'Test Customer', email: 'test@example.com', phone: '' },
    delay: 75,
  };

  describe('generateDelayMessage', () => {
    it('should generate a message successfully on valid OpenAI response', async () => {
      const expectedDetails = {
        subject: 'Delay on your route',
        html: '<p>There is a delay.</p>',
      };
      const mockResponse = {
        output_text: JSON.stringify(expectedDetails),
      };

      const createStub = sinon.stub(OpenAI.Responses.prototype, 'create').resolves(mockResponse as any);

      const result = await openaiService.generateDelayMessage(validInput);

      assert.deepStrictEqual(result, expectedDetails);
      assert(createStub.calledOnce, 'Expected openai.responses.create to be called once');
    });

    it('should throw an error if OpenAI response has no text', async () => {
      const mockResponse = {
        output_text: '',
      };
      sinon.stub(OpenAI.Responses.prototype, 'create').resolves(mockResponse as any);

      await assert.rejects(
        openaiService.generateDelayMessage(validInput),
        /No response from OpenAI/
      );
    });

    it('should throw an error if OpenAI response is not valid JSON', async () => {
      const mockResponse = {
        output_text: 'this is not json',
      };
      sinon.stub(OpenAI.Responses.prototype, 'create').resolves(mockResponse as any);

      await assert.rejects(
        openaiService.generateDelayMessage(validInput),
        SyntaxError
      );
    });

    it('should throw OpenAIUnretriableError for non-retryable API errors (e.g. 400)', async () => {
      const apiError = new APIError(
        400,
        { error: { message: 'Bad Request' } },
        'Bad Request',
        new Headers()
      );
      sinon.stub(OpenAI.Responses.prototype, 'create').rejects(apiError);

      await assert.rejects(
        openaiService.generateDelayMessage(validInput),
        (err: any) => {
          assert(err instanceof openaiService.OpenAIUnretriableError, 'Error should be an instance of OpenAIUnretriableError');
          assert.strictEqual(err.message, 'OpenAIUnretriableError');
          return true;
        }
      );
    });

    it('should re-throw a generic error for retryable API errors (e.g. 500)', async () => {
      const apiError = new APIError(
        500,
        { error: { message: 'Internal Server Error' } },
        'Internal Server Error',
        new Headers()
      );
      sinon.stub(OpenAI.Responses.prototype, 'create').rejects(apiError);

      await assert.rejects(
        openaiService.generateDelayMessage(validInput),
        (err: any) => {
          assert.strictEqual(err.message, `Error generating delay message: ${apiError}`);
          assert.ok(!(err instanceof openaiService.OpenAIUnretriableError));
          return true;
        }
      );
    });

    it('should re-throw a generic error for other non-API errors', async () => {
      const genericError = new Error('Network issue');
      sinon.stub(OpenAI.Responses.prototype, 'create').rejects(genericError);

      await assert.rejects(
        openaiService.generateDelayMessage(validInput),
        (err: any) => {
          assert.strictEqual(err.message, `Error generating delay message: ${genericError}`);
          assert.ok(!(err instanceof openaiService.OpenAIUnretriableError));
          return true;
        }
      );
    });
  });
});