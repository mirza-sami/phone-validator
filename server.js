const express = require('express');
const bcrypt = require('bcrypt');
const crypto = require('crypto');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static('public'));

// In-memory database
const users = [];
const requestLogs = [];

// Phone prefix dictionary (sorted by length for longest match)
const phonePrefixes = [
  { prefix: '+92', country: 'Pakistan', carrier: 'Mobilink' },
  { prefix: '+1', country: 'USA', carrier: 'AT&T' },
  { prefix: '+44', country: 'UK', carrier: 'Vodafone' },
  { prefix: '+91', country: 'India', carrier: 'Jio' },
  { prefix: '+86', country: 'China', carrier: 'China Mobile' }
];

// Middleware: authenticateKey
const authenticateKey = (req, res, next) => {
  const apiKey = req.header('x-api-key');
  if (!apiKey) {
    return res.status(401).json({ error: 'API key missing' });
  }
  
  const user = users.find(u => u.apiKey === apiKey);
  if (!user) {
    return res.status(401).json({ error: 'Invalid API key' });
  }
  
  req.user = user;
  next();
};

// Middleware: rateLimiter
const rateLimiter = (req, res, next) => {
  if (req.user.usageCount >= req.user.requestLimit) {
    return res.status(429).json({ error: 'Too Many Requests' });
  }
  next();
};

// Auth Endpoints
app.post('/register', async (req, res) => {
  const { email, password } = req.body;
  
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password required' });
  }
  
  const existingUser = users.find(u => u.email === email);
  if (existingUser) {
    return res.status(400).json({ error: 'User already exists' });
  }
  
  const hashedPassword = await bcrypt.hash(password, 10);
  const apiKey = crypto.randomBytes(32).toString('hex');
  
  const user = {
    id: Date.now().toString(),
    email,
    password: hashedPassword,
    apiKey,
    usageCount: 0,
    requestLimit: 5
  };
  
  users.push(user);
  res.json({ apiKey });
});

app.post('/login', async (req, res) => {
  const { email, password } = req.body;
  
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password required' });
  }
  
  const user = users.find(u => u.email === email);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  
  const validPassword = await bcrypt.compare(password, user.password);
  if (!validPassword) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  
  res.json({ apiKey: user.apiKey });
});

// Core Endpoints (Protected)
app.post('/validate', authenticateKey, rateLimiter, (req, res) => {
  const { phoneNumber } = req.body;
  
  if (!phoneNumber) {
    return res.status(400).json({ error: 'Phone number required' });
  }
  
  // Find longest matching prefix
  let match = null;
  for (const entry of phonePrefixes) {
    if (phoneNumber.startsWith(entry.prefix)) {
      if (!match || entry.prefix.length > match.prefix.length) {
        match = entry;
      }
    }
  }
  
  // Increment usage count
  req.user.usageCount++;
  
  // Log request
  requestLogs.push({
    userId: req.user.id,
    phoneNumber,
    timestamp: new Date().toISOString(),
    result: match || { prefix: null, country: 'Unknown', carrier: 'Unknown' }
  });
  
  if (match) {
    res.json({ valid: true, ...match });
  } else {
    res.json({ valid: false, prefix: null, country: 'Unknown', carrier: 'Unknown' });
  }
});

app.get('/usage', authenticateKey, (req, res) => {
  res.json({
    usageCount: req.user.usageCount,
    requestLimit: req.user.requestLimit
  });
});

// Export app for testing
module.exports = app;

// Start server only if not in test mode
if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}
