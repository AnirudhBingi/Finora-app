/**
 * Email Service Provider Abstraction
 * 
 * Supports multiple email providers:
 * - SendGrid (recommended for production)
 * - AWS SES (via nodemailer)
 * - Console logging (development fallback)
 */

export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text: string;
  from?: string;
  fromName?: string;
  replyTo?: string;
}

export interface EmailResult {
  success: boolean;
  messageId?: string;
  provider?: string;
  error?: string;
}

export type EmailProvider = 'sendgrid' | 'ses' | 'console';

/**
 * Get configured email provider from environment or Firebase config
 */
function getEmailProvider(): EmailProvider {
  // Try Firebase Functions config first
  try {
    const functions = require('firebase-functions');
    const config = functions.config();
    const provider = (config.email?.provider || process.env.EMAIL_PROVIDER || 'console').toLowerCase();
    
    if (provider === 'sendgrid' || provider === 'ses' || provider === 'console') {
      return provider as EmailProvider;
    }
  } catch {
    // Fallback to environment variable if Firebase config not available
    const provider = (process.env.EMAIL_PROVIDER || 'console').toLowerCase();
    
    if (provider === 'sendgrid' || provider === 'ses' || provider === 'console') {
      return provider as EmailProvider;
    }
  }
  
  return 'console';
}

/**
 * Send email via SendGrid
 */
async function sendViaSendGrid(options: EmailOptions): Promise<EmailResult> {
  try {
    const sendgridApiKey = process.env.SENDGRID_API_KEY;
    
    if (!sendgridApiKey) {
      throw new Error('SENDGRID_API_KEY environment variable not set');
    }

    // Dynamic import to avoid loading SendGrid if not used
    const sgMail = await import('@sendgrid/mail');
    sgMail.setApiKey(sendgridApiKey);

    const fromEmail = options.from || process.env.SENDGRID_FROM_EMAIL || 'noreply@finora.app';
    const fromName = options.fromName || process.env.SENDGRID_FROM_NAME || 'Finora';

    const msg = {
      to: options.to,
      from: {
        email: fromEmail,
        name: fromName,
      },
      subject: options.subject,
      text: options.text,
      html: options.html,
      replyTo: options.replyTo || fromEmail,
    };

    const [response] = await sgMail.send(msg);

    return {
      success: true,
      messageId: response.headers['x-message-id'] || `sg_${Date.now()}`,
      provider: 'sendgrid',
    };
  } catch (error: any) {
    console.error('❌ [EmailService] SendGrid error:', error);
    return {
      success: false,
      provider: 'sendgrid',
      error: error.message || 'SendGrid send failed',
    };
  }
}

/**
 * Send email via AWS SES (using nodemailer)
 */
async function sendViaSES(options: EmailOptions): Promise<EmailResult> {
  try {
    const nodemailer = await import('nodemailer');
    
    const sesConfig = {
      host: process.env.SES_HOST || 'email-smtp.us-east-1.amazonaws.com',
      port: parseInt(process.env.SES_PORT || '587', 10),
      secure: false, // true for 465, false for other ports
      auth: {
        user: process.env.SES_USER || process.env.AWS_ACCESS_KEY_ID,
        pass: process.env.SES_PASSWORD || process.env.AWS_SECRET_ACCESS_KEY,
      },
    };

    const transporter = nodemailer.createTransport(sesConfig);

    const fromEmail = options.from || process.env.SES_FROM_EMAIL || 'noreply@finora.app';
    const fromName = options.fromName || process.env.SES_FROM_NAME || 'Finora';

    const mailOptions = {
      from: `${fromName} <${fromEmail}>`,
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html,
      replyTo: options.replyTo || fromEmail,
    };

    const info = await transporter.sendMail(mailOptions);

    return {
      success: true,
      messageId: info.messageId || `ses_${Date.now()}`,
      provider: 'ses',
    };
  } catch (error: any) {
    console.error('❌ [EmailService] AWS SES error:', error);
    return {
      success: false,
      provider: 'ses',
      error: error.message || 'AWS SES send failed',
    };
  }
}

/**
 * Log email to console (development fallback)
 */
async function sendViaConsole(options: EmailOptions): Promise<EmailResult> {
  console.log('📧 [EmailService] Console Mode - Email would be sent:');
  console.log('  To:', options.to);
  console.log('  Subject:', options.subject);
  console.log('  Text:', options.text.substring(0, 100) + '...');
  console.log('  HTML:', options.html.substring(0, 100) + '...');

  return {
    success: true,
    messageId: `console_${Date.now()}`,
    provider: 'console',
  };
}

/**
 * Send email using the configured provider
 */
export async function sendEmail(options: EmailOptions): Promise<EmailResult> {
  const provider = getEmailProvider();
  
  console.log(`📧 [EmailService] Sending email via ${provider} to ${options.to}`);

  switch (provider) {
    case 'sendgrid':
      return await sendViaSendGrid(options);
    
    case 'ses':
      return await sendViaSES(options);
    
    case 'console':
    default:
      return await sendViaConsole(options);
  }
}

/**
 * Validate email provider configuration
 */
export function validateEmailConfig(): { valid: boolean; provider: EmailProvider; issues: string[] } {
  const provider = getEmailProvider();
  const issues: string[] = [];

  if (provider === 'sendgrid') {
    if (!process.env.SENDGRID_API_KEY) {
      issues.push('SENDGRID_API_KEY environment variable not set');
    }
    if (!process.env.SENDGRID_FROM_EMAIL) {
      issues.push('SENDGRID_FROM_EMAIL environment variable not set (optional, defaults to noreply@finora.app)');
    }
  } else if (provider === 'ses') {
    if (!process.env.SES_USER && !process.env.AWS_ACCESS_KEY_ID) {
      issues.push('SES_USER or AWS_ACCESS_KEY_ID environment variable not set');
    }
    if (!process.env.SES_PASSWORD && !process.env.AWS_SECRET_ACCESS_KEY) {
      issues.push('SES_PASSWORD or AWS_SECRET_ACCESS_KEY environment variable not set');
    }
    if (!process.env.SES_FROM_EMAIL) {
      issues.push('SES_FROM_EMAIL environment variable not set (optional, defaults to noreply@finora.app)');
    }
  }

  return {
    valid: issues.length === 0,
    provider,
    issues,
  };
}

