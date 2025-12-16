/**
 * Email Configuration Helper
 * 
 * Provides utilities for managing email provider configuration
 * and validating setup
 */

import * as functions from 'firebase-functions';
import { validateEmailConfig } from './emailService';

/**
 * Get email configuration from Firebase Functions config
 * Falls back to environment variables
 */
export function getEmailConfig() {
  const config = functions.config();
  
  return {
    provider: config.email?.provider || process.env.EMAIL_PROVIDER || 'console',
    sendgrid: {
      apiKey: config.sendgrid?.api_key || process.env.SENDGRID_API_KEY,
      fromEmail: config.sendgrid?.from_email || process.env.SENDGRID_FROM_EMAIL,
      fromName: config.sendgrid?.from_name || process.env.SENDGRID_FROM_NAME,
    },
    ses: {
      host: config.ses?.host || process.env.SES_HOST,
      port: config.ses?.port || process.env.SES_PORT,
      user: config.ses?.user || process.env.SES_USER,
      password: config.ses?.password || process.env.SES_PASSWORD,
      fromEmail: config.ses?.from_email || process.env.SES_FROM_EMAIL,
      fromName: config.ses?.from_name || process.env.SES_FROM_NAME,
    },
    generic: {
      from: config.email?.from || process.env.EMAIL_FROM,
      fromName: config.email?.from_name || process.env.EMAIL_FROM_NAME,
      replyTo: config.email?.reply_to || process.env.EMAIL_REPLY_TO,
    },
  };
}

/**
 * Validate email configuration and log warnings
 */
export function checkEmailConfiguration(): void {
  const validation = validateEmailConfig();
  
  if (!validation.valid) {
    console.warn('⚠️ [EmailConfig] Email provider configuration issues:');
    validation.issues.forEach(issue => {
      console.warn(`  - ${issue}`);
    });
    
    if (validation.provider === 'console') {
      console.log('ℹ️ [EmailConfig] Using console mode - emails will be logged only');
    }
  } else {
    console.log(`✅ [EmailConfig] Email provider configured: ${validation.provider}`);
  }
}

