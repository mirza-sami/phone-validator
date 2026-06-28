const request = require('supertest');
const app = require('./server');

describe('Phone Validator API', () => {
  let apiKey;

  // Happy Path: Register, get key, and successfully validate a number
  test('Happy Path: Register, validate number successfully', async () => {
    // Register a new user
    const registerRes = await request(app)
      .post('/register')
      .send({ email: 'test@example.com', password: 'password123' });
    
    expect(registerRes.status).toBe(200);
    expect(registerRes.body).toHaveProperty('apiKey');
    apiKey = registerRes.body.apiKey;

    // Validate a phone number
    const validateRes = await request(app)
      .post('/validate')
      .set('x-api-key', apiKey)
      .send({ phoneNumber: '+923001234567' });
    
    expect(validateRes.status).toBe(200);
    expect(validateRes.body).toHaveProperty('valid', true);
    expect(validateRes.body).toHaveProperty('country', 'Pakistan');
    expect(validateRes.body).toHaveProperty('carrier', 'Mobilink');
  });

  // Auth Failure: Attempt to validate with a fake API key
  test('Auth Failure: Validate with fake API key returns 401', async () => {
    const validateRes = await request(app)
      .post('/validate')
      .set('x-api-key', 'fakeapikey123456789')
      .send({ phoneNumber: '+923001234567' });
    
    expect(validateRes.status).toBe(401);
    expect(validateRes.body).toHaveProperty('error', 'Invalid API key');
  });

  // Rate Limit: Hit validate endpoint 6 times, 6th should be rejected
  test('Rate Limit: 6th request returns 429', async () => {
    // Register a new user for this test
    const registerRes = await request(app)
      .post('/register')
      .send({ email: 'ratelimit@example.com', password: 'password123' });
    
    const testApiKey = registerRes.body.apiKey;

    // Make 5 successful requests (limit is 5)
    for (let i = 0; i < 5; i++) {
      const res = await request(app)
        .post('/validate')
        .set('x-api-key', testApiKey)
        .send({ phoneNumber: '+923001234567' });
      expect(res.status).toBe(200);
    }

    // 6th request should be rate limited
    const rateLimitRes = await request(app)
      .post('/validate')
      .set('x-api-key', testApiKey)
      .send({ phoneNumber: '+923001234567' });
    
    expect(rateLimitRes.status).toBe(429);
    expect(rateLimitRes.body).toHaveProperty('error', 'Too Many Requests');
  });
});
