// Backend API for Email Sending Service
// This can be deployed to Node.js/Express, Vercel, Netlify Functions, etc.

import express, { Request, Response } from 'express';
import nodemailer from 'nodemailer';
import sgMail from '@sendgrid/mail';
import Mailgun from 'mailgun.js';
import formData from 'form-data';
import cors from 'cors';
import rateLimit from 'express-rate-limit';

const app = express();

// Middleware
app.use(express.json());
app.use(cors({
  origin: '*',
  credentials: true
}));
app.set("trust proxy", 1);

// Rate limiting: 100 requests per 15 minutes per IP
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: 'Too many requests from this IP, please try again later.'
});

app.use('/api/', limiter);

// Types
interface EmailRequest {
  to: string;
  toName: string;
  from: string;
  fromName: string;
  subject: string;
  body: string;
  service: 'sendgrid' | 'mailgun' | 'smtp';
  apiKey?: string;
  smtpConfig?: {
    host: string;
    port: number;
    secure: boolean;
    user: string;
    pass: string;
  };
  mailgunDomain?: string;
}

// Validation helper
const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

// SendGrid email sending
const sendViaSendGrid = async (data: EmailRequest): Promise<{ success: boolean; message: string }> => {
  try {
    if (!data.apiKey) {
      return { success: false, message: 'SendGrid API key is required' };
    }

    sgMail.setApiKey(data.apiKey);

    const msg = {
      to: { email: data.to, name: data.toName },
      from: { email: data.from, name: data.fromName },
      subject: data.subject,
      text: data.body,
      html: data.body.replace(/\n/g, '<br>'),
    };

    await sgMail.send(msg);
    return { success: true, message: 'Email sent successfully via SendGrid' };
  } catch (error: any) {
    console.error('SendGrid Error:', error.response?.body || error);
    return { 
      success: false, 
      message: error.response?.body?.errors?.[0]?.message || 'Failed to send via SendGrid' 
    };
  }
};

// Mailgun email sending
const sendViaMailgun = async (data: EmailRequest): Promise<{ success: boolean; message: string }> => {
  try {
    if (!data.apiKey) {
      return { success: false, message: 'Mailgun API key is required' };
    }

    if (!data.mailgunDomain) {
      return { success: false, message: 'Mailgun domain is required' };
    }

    const mailgun = new Mailgun(formData);
    const mg = mailgun.client({ 
      username: 'api', 
      key: data.apiKey 
    });

    const messageData = {
      from: `${data.fromName} <${data.from}>`,
      to: `${data.toName} <${data.to}>`,
      subject: data.subject,
      text: data.body,
      html: data.body.replace(/\n/g, '<br>')
    };

    await mg.messages.create(data.mailgunDomain, messageData);
    return { success: true, message: 'Email sent successfully via Mailgun' };
  } catch (error: any) {
    console.error('Mailgun Error:', error);
    return { 
      success: false, 
      message: error.message || 'Failed to send via Mailgun' 
    };
  }
};

// SMTP email sending (Gmail, Outlook, etc.)
const sendViaSMTP = async (data: EmailRequest): Promise<{ success: boolean; message: string }> => {
  try {
    if (!data.smtpConfig) {
      return { success: false, message: 'SMTP configuration is required' };
    }

    const transporter = nodemailer.createTransport({
      host: data.smtpConfig.host,
      port: data.smtpConfig.port,
      secure: data.smtpConfig.secure,
      auth: {
        user: data.smtpConfig.user,
        pass: data.smtpConfig.pass,
      },
    });

    // Verify connection
    await transporter.verify();

     const htmlBody = `${data.body}`;

    const mailOptions = {
      from: `"${data.fromName}" <${data.from}>`,
      to: `"${data.toName}" <${data.to}>`,
      subject: data.subject,
      text: data.body,
      html: htmlBody,
    };

    const info = await transporter.sendMail(mailOptions);
    return { 
      success: true, 
      message: `Email sent successfully via SMTP. Message ID: ${info.messageId}` 
    };
  } catch (error: any) {
    console.error('SMTP Error:', error);
    return { 
      success: false, 
      message: error.message || 'Failed to send via SMTP' 
    };
  }
};

// Main email sending endpoint
app.post('/api/send-email', async (req: Request, res: Response) => {
  try {
    const emailData: EmailRequest = req.body;

    // Validation
    if (!emailData.to || !emailData.from || !emailData.subject || !emailData.body) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: to, from, subject, body'
      });
    }

    if (!validateEmail(emailData.to) || !validateEmail(emailData.from)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid email address format'
      });
    }

    if (!['sendgrid', 'mailgun', 'smtp'].includes(emailData.service)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid service. Must be sendgrid, mailgun, or smtp'
      });
    }

    // Send email based on service
    let result: { success: boolean; message: string };

    switch (emailData.service) {
      case 'sendgrid':
        result = await sendViaSendGrid(emailData);
        break;
      case 'mailgun':
        result = await sendViaMailgun(emailData);
        break;
      case 'smtp':
        result = await sendViaSMTP(emailData);
        break;
      default:
        return res.status(400).json({
          success: false,
          message: 'Unsupported email service'
        });
    }

    // Return result
    if (result.success) {
      return res.status(200).json(result);
    } else {
      return res.status(500).json(result);
    }
  } catch (error: any) {
    console.error('API Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error: ' + error.message
    });
  }
});

// Batch email sending endpoint
app.post('/api/send-batch-emails', async (req: Request, res: Response) => {
  try {
    const { emails, service, apiKey, smtpConfig, mailgunDomain } = req.body;

    if (!Array.isArray(emails) || emails.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'emails must be a non-empty array'
      });
    }

    if (emails.length > 50) {
      return res.status(400).json({
        success: false,
        message: 'Maximum 50 emails per batch request'
      });
    }

    const results = [];

    for (const email of emails) {
      const emailData: EmailRequest = {
        ...email,
        service,
        apiKey,
        smtpConfig,
        mailgunDomain
      };

      let result: { success: boolean; message: string };

      switch (service) {
        case 'sendgrid':
          result = await sendViaSendGrid(emailData);
          break;
        case 'mailgun':
          result = await sendViaMailgun(emailData);
          break;
        case 'smtp':
          result = await sendViaSMTP(emailData);
          break;
        default:
          result = { success: false, message: 'Invalid service' };
      }

      results.push({
        to: email.to,
        ...result
      });

      // Add delay between emails to respect rate limits
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    const successCount = results.filter(r => r.success).length;
    const failureCount = results.length - successCount;

    return res.status(200).json({
      success: true,
      message: `Batch complete: ${successCount} sent, ${failureCount} failed`,
      results
    });
  } catch (error: any) {
    console.error('Batch API Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error: ' + error.message
    });
  }
});

// Health check endpoint
app.get('/api/health', (req: Request, res: Response) => {
  res.status(200).json({ 
    status: 'ok', 
    timestamp: new Date().toISOString() 
  });
});

// Start server
const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Email API server running on port ${PORT}`);
});

export default app;