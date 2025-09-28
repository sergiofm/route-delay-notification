// Set a dummy API key before importing the service to avoid constructor errors.
process.env.HERE_API_KEY = 'dummy-key-for-testing';

import { describe, it, afterEach, before } from 'mocha';
import assert from 'assert';
import sinon from 'sinon';
import * as hereService from '../services/here.service';
import { Route } from '../shared';

describe('here.service', () => {
  // It's a good practice to ensure the environment variable is set for all tests in this suite.
  before(() => {
    if (!process.env.HERE_API_KEY) {
      process.env.HERE_API_KEY = 'dummy-key-for-testing';
    }
  });

  afterEach(() => {
    sinon.restore();
  });

  const validRoute: Route = {
    origin: { address: 'Berlin', location: { lat: 52.52, lng: 13.40 } },
    destination: { address: 'Hamburg', location: { lat: 53.55, lng: 9.99 } },
  };

  describe('getHereDelay', () => {
    it('should calculate the correct delay from a successful API response', async () => {
      const mockApiResponse = {
        routes: [
          {
            sections: [
              {
                travelSummary: {
                  duration: 3600, // 60 minutes
                  typicalDuration: 3000, // 50 minutes
                },
                departure: { place: { location: { lat: 0, lng: 0 } } },
                arrival: { place: { location: { lat: 0, lng: 0 } } },
              },
              {
                travelSummary: {
                  duration: 1800, // 30 minutes
                  typicalDuration: 1200, // 20 minutes
                },
                departure: { place: { location: { lat: 0, lng: 0 } } },
                arrival: { place: { location: { lat: 0, lng: 0 } } },
              },
            ],
          },
        ],
      };

      const fetchStub = sinon.stub(global, 'fetch').resolves({
        ok: true,
        status: 200,
        json: async () => mockApiResponse,
      } as Response);

      const delay = await hereService.getHereDelay(validRoute);

      // (60 - 50) + (30 - 20) = 10 + 10 = 20 minutes
      assert.strictEqual(delay, 20);
      assert(fetchStub.calledOnce, 'Expected fetch to be called once');
    });

    it('should throw an error if the HERE API request fails', async () => {
      const fetchStub = sinon.stub(global, 'fetch').resolves({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
      } as Response);

      await assert.rejects(
        hereService.getHereDelay(validRoute),
        /HERE routing failed: 500 Internal Server Error/
      );
      assert(fetchStub.calledOnce, 'Expected fetch to be called once');
    });

    it('should return a delay of 0 if the API response has no routes', async () => {
      const mockApiResponse = {
        routes: [],
      };

      sinon.stub(global, 'fetch').resolves({
        ok: true,
        status: 200,
        json: async () => mockApiResponse,
      } as Response);

      const delay = await hereService.getHereDelay(validRoute);
      assert.strictEqual(delay, 0);
    });

    it('should return a delay of 0 if a route has no sections', async () => {
      const mockApiResponse = {
        routes: [{ sections: [] }],
      };

      sinon.stub(global, 'fetch').resolves({
        ok: true,
        status: 200,
        json: async () => mockApiResponse,
      } as Response);

      const delay = await hereService.getHereDelay(validRoute);
      assert.strictEqual(delay, 0);
    });
  });
});