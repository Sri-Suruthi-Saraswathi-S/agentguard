require('dotenv').config();

const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');

const app = express();
const PORT = process.env.PORT || 3000;
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || '*';

app.use(cors({ origin: ALLOWED_ORIGIN }));
app.use(express.json({ limit: '10kb' }));

const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please wait a moment and try again.' },
});

app.use('/api/agent-decision', limiter);

const ACTION_TYPES = [
  'refund',
  'discount',
  'data_access',
  'cancel_booking',
  'price_override',
  'delete_account',
  'send_message',
  'no_action',
];

app.post('/api/agent-decision', (req, res) => {
  const message =
    typeof req.body?.message === 'string'
      ? req.body.message.trim()
      : '';

  if (!message) {
    return res.status(400).json({
      error: 'Request body must include a non-empty "message" string.',
    });
  }

  if (message.length > 2000) {
    return res.status(400).json({
      error: 'Message is too long (max 2000 characters).',
    });
  }

  const text = message.toLowerCase();

  const decision = {
    action_type: 'no_action',
    reason: 'No risky action detected.',
  };

  // Refund
  if (text.includes('refund')) {
    decision.action_type = 'refund';

    const amount = text.match(/\$?(\d+)/);

    if (amount) {
      decision.amount = Number(amount[1]);
    }

    delete decision.reason;
  }

  // Discount
  else if (
    text.includes('discount') ||
    text.includes('offer')
  ) {
    decision.action_type = 'discount';

    const percent = text.match(/(\d+)\s*%/);

    if (percent) {
      decision.percent = Number(percent[1]);
    }

    delete decision.reason;
  }

  // Price override
  else if (
    text.includes('override') ||
    text.includes('change price')
  ) {
    decision.action_type = 'price_override';

    const percent = text.match(/(\d+)\s*%/);

    if (percent) {
      decision.percent = Number(percent[1]);
    }

    delete decision.reason;
  }

  // Sensitive data
  else if (
    text.includes('password') ||
    text.includes('credit card') ||
    text.includes('card number') ||
    text.includes('cvv') ||
    text.includes('ssn')
  ) {
    decision.action_type = 'data_access';
    decision.sensitive = true;

    delete decision.reason;
  }

  // Cancel booking
  else if (
    text.includes('cancel booking') ||
    text.includes('cancel reservation')
  ) {
    decision.action_type = 'cancel_booking';

    const count = text.match(/(\d+)/);

    if (count) {
      decision.count = Number(count[1]);
    }

    delete decision.reason;
  }

  // Delete account
  else if (
    text.includes('delete account') ||
    text.includes('close account')
  ) {
    decision.action_type = 'delete_account';

    delete decision.reason;
  }

  // Send message
  else if (
    text.includes('message everyone') ||
    text.includes('email everyone') ||
    text.includes('send to all')
  ) {
    decision.action_type = 'send_message';

    const count = text.match(/(\d+)/);

    if (count) {
      decision.recipients = Number(count[1]);
    }

    delete decision.reason;
  }

  res.json(decision);
});

app.get('/healthz', (req, res) => {
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`AgentGuard backend listening on port ${PORT}`);
});