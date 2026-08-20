// Jio ISP resolves MongoDB Atlas SRV records unreliably; force Google DNS
// before any Mongo connection is attempted.
const dns = require('dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const cookieParser = require('cookie-parser');

const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');
const { verifyMailer } = require('./services/mailer.service');
const videoGenerationCron = require('./cron/videoGenerationCron');

connectDB();
verifyMailer();
videoGenerationCron.start();

const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, please try again later.' },
});
app.use('/api', apiLimiter);

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/generations', require('./routes/generation.routes'));
app.use('/api/credits', require('./routes/credit.routes'));
app.use('/api/profile', require('./routes/profile.routes'));
app.use('/api/billing', require('./routes/billing.routes'));
app.use('/api/jvzoo', require('./routes/jvzoo.routes'));

app.get('/api/health', (req, res) => res.json({ success: true, status: 'ok' }));

app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT} [${process.env.NODE_ENV}]`));
