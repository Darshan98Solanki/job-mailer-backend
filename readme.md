// ============================================
// README.md
// ============================================

# Recruiter Email API

Backend API for sending emails to recruiters via SendGrid, Mailgun, or SMTP.

## Features

- ✅ Multiple email service support (SendGrid, Mailgun, SMTP)
- ✅ Single and batch email sending
- ✅ Rate limiting (100 requests per 15 minutes)
- ✅ Email validation
- ✅ CORS enabled
- ✅ TypeScript support
- ✅ Error handling and logging

## Installation

1. Clone the repository
2. Install dependencies:

```bash
npm install
```

3. Copy `.env.example` to `.env` and configure:

```bash
cp .env.example .env
```

4. Update `.env` with your credentials

## Running the Server

### Development Mode
```bash
npm run dev
```

### Production Mode
```bash
npm run build
npm start
```

The server will start on `http://localhost:3001`

## API Endpoints

### 1. Send Single Email

**POST** `/api/send-email`

**Request Body:**
```json
{
  "to": "recruiter@company.com",
  "toName": "John Smith",
  "from": "you@example.com",
  "fromName": "Your Name",
  "subject": "Application for Software Engineer Position",
  "body": "Email content here...",
  "service": "sendgrid",
  "apiKey": "your_api_key"
}
```

**For SMTP:**
```json
{
  "to": "recruiter@company.com",
  "toName": "John Smith",
  "from": "you@example.com",
  "fromName": "Your Name",
  "subject": "Application for Software Engineer Position",
  "body": "Email content here...",
  "service": "smtp",
  "smtpConfig": {
    "host": "smtp.gmail.com",
    "port": 587,
    "secure": false,
    "user": "your_email@gmail.com",
    "pass": "your_app_password"
  }
}
```

**Response:**
```json
{
  "success": true,
  "message": "Email sent successfully via SendGrid"
}
```

### 2. Send Batch Emails

**POST** `/api/send-batch-emails`

**Request Body:**
```json
{
  "service": "sendgrid",
  "apiKey": "your_api_key",
  "emails": [
    {
      "to": "recruiter1@company.com",
      "toName": "John Smith",
      "from": "you@example.com",
      "fromName": "Your Name",
      "subject": "Application for Position",
      "body": "Email content..."
    },
    {
      "to": "recruiter2@company.com",
      "toName": "Jane Doe",
      "from": "you@example.com",
      "fromName": "Your Name",
      "subject": "Application for Position",
      "body": "Email content..."
    }
  ]
}
```

**Response:**
```json
{
  "success": true,
  "message": "Batch complete: 2 sent, 0 failed",
  "results": [
    {
      "to": "recruiter1@company.com",
      "success": true,
      "message": "Email sent successfully via SendGrid"
    },
    {
      "to": "recruiter2@company.com",
      "success": true,
      "message": "Email sent successfully via SendGrid"
    }
  ]
}
```

### 3. Health Check

**GET** `/api/health`

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

## Email Service Setup

### SendGrid
1. Sign up at https://sendgrid.com
2. Navigate to Settings → API Keys
3. Create API key with "Mail Send" permissions
4. Verify sender email address
5. Use API key in requests or set `SENDGRID_API_KEY` in `.env`

### Mailgun
1. Sign up at https://mailgun.com
2. Add and verify your domain
3. Get API key from Settings → API Keys
4. Use API key and domain in requests or set in `.env`

### SMTP (Gmail)
1. Enable 2-Factor Authentication on your Google account
2. Generate App Password: Account → Security → App passwords
3. Use Gmail address and app password in SMTP config

### SMTP (Outlook)
1. Use your Outlook email and password
2. Host: `smtp-mail.outlook.com`
3. Port: `587`
4. Secure: `false`

## Deployment

### Vercel
```bash
npm install -g vercel
vercel
```

### Heroku
```bash
heroku create your-app-name
git push heroku main
heroku config:set PORT=3001
```

### Railway
1. Connect GitHub repository
2. Add environment variables
3. Deploy

### Docker
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
EXPOSE 3001
CMD ["npm", "start"]
```

## Rate Limiting

- 100 requests per 15 minutes per IP address
- Applies to all `/api/*` endpoints

## Error Handling

All endpoints return proper HTTP status codes:
- `200`: Success
- `400`: Bad request (validation error)
- `429`: Too many requests (rate limit)
- `500`: Server error

## Security Best Practices

1. Never commit `.env` file
2. Use environment variables for secrets
3. Enable CORS only for trusted origins
4. Use HTTPS in production
5. Implement authentication for production use
6. Monitor API usage and logs

## Testing

Test with cURL:

```bash
curl -X POST http://localhost:3001/api/send-email \
  -H "Content-Type: application/json" \
  -d '{
    "to": "test@example.com",
    "toName": "Test User",
    "from": "you@example.com",
    "fromName": "Your Name",
    "subject": "Test Email",
    "body": "This is a test email",
    "service": "sendgrid",
    "apiKey": "your_api_key"
  }'
```

## License

MIT