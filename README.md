# Phone Validator API

A full-stack REST API prototype for validating international phone numbers with carrier and region detection. Built with Express.js, featuring user authentication, rate limiting, and a clean web interface.

## Features

- **User Authentication**: Register and login with email/password (bcrypt hashed)
- **API Key Management**: Cryptographically generated API keys for secure access
- **Phone Validation**: Longest prefix matching algorithm for carrier/region detection
- **Rate Limiting**: Configurable request limits per user (default: 5 requests)
- **Web Interface**: Minimalist single-page application for testing the API
- **Test Coverage**: Jest/Supertest tests for happy path, auth failure, and rate limiting

## Tech Stack

- **Backend**: Node.js, Express.js
- **Frontend**: Vanilla HTML/CSS/JavaScript
- **Testing**: Jest, Supertest
- **Security**: bcrypt (password hashing), crypto (API key generation)
- **Database**: In-memory JavaScript arrays (prototype)

## Prerequisites

- Node.js (v14 or higher)
- npm (comes with Node.js)

## Installation

```bash
npm install
```

## Running the Server

Start the Express server:

```bash
npm start
```

The server will start on port 3000 (or the port specified by the `PORT` environment variable). You should see:

```
Server running on port 3000
```

## Accessing the Frontend

Open your browser and navigate to:

```
http://localhost:3000
```

This will load the single-page application with three views:
- **Auth**: Register and login forms
- **Playground**: Phone number validation interface
- **Usage**: API usage statistics

## Using the Application

### 1. Register a User
- Go to the Auth view
- Enter an email and password
- Click "Register"
- Your API key will be displayed and saved to localStorage

### 2. Validate Phone Numbers
- Switch to the Playground view
- Enter a phone number (e.g., `+923001234567`)
- Click "Validate"
- The result will show the country and carrier if matched

### 3. Check Usage
- Switch to the Usage view
- View your current usage count and request limit
- Click "Refresh" to update the display

## Running Tests

Run the Jest test suite:

```bash
npm test
```

### Test Coverage

The test suite includes three tests:

1. **Happy Path Test**
   - Registers a new user
   - Validates a phone number successfully
   - Expects HTTP 200 response

2. **Auth Failure Test**
   - Attempts validation with a fake API key
   - Expects HTTP 401 Unauthorized

3. **Rate Limit Test**
   - Makes 5 successful validation requests (at the limit)
   - Makes a 6th request
   - Expects HTTP 429 Too Many Requests

### Expected Test Output

```
PASS  ./server.test.js
  Phone Validator API
    ✓ Happy Path: Register, validate number successfully (XX ms)
    ✓ Auth Failure: Validate with fake API key returns 401 (XX ms)
    ✓ Rate Limit: 6th request returns 429 (XX ms)

Test Suites: 1 passed, 1 total
Tests:       3 passed, 3 total
```

## API Endpoints

### Authentication

#### Register
```http
POST /register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

Response:
```json
{
  "apiKey": "abc123..."
}
```

#### Login
```http
POST /login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

Response:
```json
{
  "apiKey": "abc123..."
}
```

### Protected Endpoints

All protected endpoints require the `x-api-key` header.

#### Validate Phone Number
```http
POST /validate
x-api-key: your-api-key
Content-Type: application/json

{
  "phoneNumber": "+923001234567"
}
```

Response (success):
```json
{
  "valid": true,
  "prefix": "+92",
  "country": "Pakistan",
  "carrier": "Mobilink"
}
```

Response (no match):
```json
{
  "valid": false,
  "prefix": null,
  "country": "Unknown",
  "carrier": "Unknown"
}
```

#### Get Usage
```http
GET /usage
x-api-key: your-api-key
```

Response:
```json
{
  "usageCount": 3,
  "requestLimit": 5
}
```

## Supported Phone Prefixes

| Prefix | Country | Carrier |
|--------|---------|---------|
| +92 | Pakistan | Mobilink |
| +1 | USA | AT&T |
| +44 | UK | Vodafone |
| +91 | India | Jio |
| +86 | China | China Mobile |

## Architecture Decisions

Detailed architecture decisions and design rationale are documented in [DECISIONS.md](DECISIONS.md).

## Troubleshooting

### Server won't start
- Check if port 3000 is already in use
- Try setting a different port: `PORT=3001 npm start`

### Tests fail
- Ensure all dependencies are installed: `npm install`
- Check that no other processes are interfering
- Verify Node.js version is 14 or higher

### Frontend not loading
- Confirm the server is running
- Check browser console for errors
- Verify you're accessing http://localhost:3000 (not https)

### API key issues
- Clear localStorage in your browser
- Register a new user
- Check that the API key is being sent in the `x-api-key` header

## Development Notes

- Data is stored in-memory and will be lost when the server restarts
- Default rate limit is 5 requests per user
- API keys are generated using crypto.randomBytes(32)
- Passwords are hashed using bcrypt with 10 salt rounds

## License

ISC
