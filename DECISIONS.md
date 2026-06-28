# Architecture Decisions

## 1. API Key Protection

API keys are generated cryptographically via Node's crypto module upon registration. To keep this prototype simple within the time limit, they are stored in an in-memory structure, though in production, they would be hashed (like passwords) in a database.

### Implementation
```javascript
const apiKey = crypto.randomBytes(32).toString('hex');
```

### Rationale
Using `crypto.randomBytes(32)` generates a cryptographically secure 64-character hexadecimal string, providing 256 bits of entropy. This is sufficient for API key security in most scenarios. The key is stored alongside the user object in memory:

```javascript
const user = {
  id: Date.now().toString(),
  email,
  password: hashedPassword,
  apiKey,  // Stored in plaintext for prototype simplicity
  usageCount: 0,
  requestLimit: 5
};
```

### Production Consideration
In a production environment, API keys should be hashed using bcrypt or similar before storage, similar to password handling. This prevents key exposure if the database is compromised.

---

## 2. Rate Limiting Strategy

I chose to reject requests over the limit with an immediate HTTP 429 Too Many Requests. For a real-time validation utility, queuing adds unacceptable latency to the client's workflow, and warning without blocking defeats the purpose of limits. Immediate rejection is the standard, predictable API behavior.

### Implementation
```javascript
const rateLimiter = (req, res, next) => {
  if (req.user.usageCount >= req.user.requestLimit) {
    return res.status(429).json({ error: 'Too Many Requests' });
  }
  next();
};
```

### Rationale
- **Predictability**: Clients receive immediate feedback when limits are exceeded
- **No latency overhead**: No queuing mechanism adds delay to valid requests
- **Standard compliance**: HTTP 429 is the RFC-standard status code for rate limiting
- **Simple state tracking**: Usage count increments atomically with each successful request

### Alternative Approaches Considered
- **Queuing**: Would require background job processing, adding complexity and latency
- **Soft limits with warnings**: Users could ignore warnings, defeating the purpose
- **Sliding window**: More accurate but requires timestamp tracking per request

---

## 3. Carrier/Region Logic

The logic uses a "Longest Prefix Match" algorithm against a decoupled dictionary object. This ensures that adding new, overlapping telecom prefixes (e.g., +1 vs +1242) only requires updating the data dictionary, completely avoiding brittle if/else logic changes in the core server code.

### Implementation
```javascript
const phonePrefixes = [
  { prefix: '+92', country: 'Pakistan', carrier: 'Mobilink' },
  { prefix: '+1', country: 'USA', carrier: 'AT&T' },
  { prefix: '+44', country: 'UK', carrier: 'Vodafone' },
  { prefix: '+91', country: 'India', carrier: 'Jio' },
  { prefix: '+86', country: 'China', carrier: 'China Mobile' }
];

// Find longest matching prefix
let match = null;
for (const entry of phonePrefixes) {
  if (phoneNumber.startsWith(entry.prefix)) {
    if (!match || entry.prefix.length > match.prefix.length) {
      match = entry;
    }
  }
}
```

### Rationale
- **Data-driven**: Adding new carriers requires only a dictionary entry
- **Handles overlaps**: Longer prefixes (e.g., +1242 for Bahamas) correctly override shorter ones (+1 for North America)
- **Maintainable**: No conditional logic scattered throughout codebase
- **Extensible**: Easy to add metadata (carrier type, region, etc.)

### Example Overlap Handling
```javascript
// If we add:
{ prefix: '+1242', country: 'Bahamas', carrier: 'BTC' }

// Then +124212345678 matches Bahamas, not USA
// While +15551234567 still matches USA
```

---

## 4. In-Memory Database Choice

The prototype uses JavaScript arrays (`users`, `requestLogs`) instead of a persistent database. This decision prioritizes development speed and simplicity for the assessment context.

### Implementation
```javascript
const users = [];
const requestLogs = [];
```

### Trade-offs
**Advantages:**
- Zero setup time (no database installation/configuration)
- Instant data access (no network I/O)
- Simple to understand and debug
- Perfect for stateless API testing

**Limitations:**
- Data lost on server restart
- No persistence across sessions
- Not suitable for production
- No query capabilities beyond array methods

### Production Migration Path
To migrate to a real database:
1. Replace array operations with database queries
2. Add connection pooling
3. Implement proper indexing on email and apiKey fields
4. Add transaction support for concurrent requests

---

## 5. Middleware Chain Design

Authentication and rate limiting are implemented as Express middleware functions, creating a clean separation of concerns and enabling easy composition.

### Implementation
```javascript
app.post('/validate', authenticateKey, rateLimiter, (req, res) => {
  // Protected endpoint logic
});
```

### Rationale
- **Reusability**: Same middleware can protect multiple endpoints
- **Testability**: Each middleware can be tested independently
- **Order control**: Rate limiting only runs after successful auth
- **Request augmentation**: Middleware attaches `req.user` for downstream use

### Middleware Flow
```
Request → authenticateKey → rateLimiter → Route Handler → Response
           (401 if fails)    (429 if fails)
```

---

## 6. Frontend State Management

The frontend uses localStorage for API key persistence and vanilla JavaScript for view switching, avoiding framework dependencies.

### Implementation
```javascript
// Save API key
localStorage.setItem('apiKey', apiKey);

// Retrieve API key
let apiKey = localStorage.getItem('apiKey');

// View switching
function showView(view) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.getElementById(`${view}-view`).classList.add('active');
}
```

### Rationale
- **No build step**: Vanilla JS runs directly in browser
- **Simple state**: Single piece of state (API key) to manage
- **Framework-free**: Reduces dependencies and complexity
- **Session persistence**: User stays logged in across page refreshes

### Production Consideration
For a production app, consider:
- Secure cookie-based auth instead of localStorage
- Framework (React/Vue) for complex state management
- CSRF protection for form submissions
