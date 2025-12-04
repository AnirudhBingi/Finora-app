"use strict";
/**
 * Email Service Cloud Functions
 *
 * Handles transactional email sending for notifications, reminders, and settlements
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendTransactionalEmail = void 0;
const functions = __importStar(require("firebase-functions"));
const admin = __importStar(require("firebase-admin"));
const REGION = 'us-central1';
if (!admin.apps.length) {
    admin.initializeApp();
}
/**
 * Send transactional email via external email service
 *
 * This function integrates with email providers (SendGrid, AWS SES, etc.)
 * For now, it logs the email and can be extended to use actual email service
 */
exports.sendTransactionalEmail = functions
    .region(REGION)
    .https.onCall(async (data, context) => {
    var _a, _b;
    try {
        // Verify authentication
        if (!context.auth) {
            throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated to send emails');
        }
        const { userId, recipientName, email, subject, body, context: emailContext, metadata } = data;
        // Validate input
        if (!userId || !email || !subject || !body) {
            throw new functions.https.HttpsError('invalid-argument', 'Missing required fields: userId, email, subject, body');
        }
        // Verify user exists and has email opt-in
        const userDoc = await admin.firestore().collection('users').doc(userId).get();
        if (!userDoc.exists) {
            throw new functions.https.HttpsError('not-found', 'User not found');
        }
        const userData = userDoc.data();
        // Check email opt-in preferences
        if (((_b = (_a = userData === null || userData === void 0 ? void 0 : userData.preferences) === null || _a === void 0 ? void 0 : _a.notifications) === null || _b === void 0 ? void 0 : _b.email) === false) {
            console.log(`📧 [EmailService] Email opt-out for user ${userId}`);
            return { success: false, reason: 'user_opted_out' };
        }
        // Verify email matches user's email (security check)
        if ((userData === null || userData === void 0 ? void 0 : userData.email) && userData.email !== email) {
            console.warn(`⚠️ [EmailService] Email mismatch for user ${userId}`);
            // Still allow if email is provided in request (for flexibility)
        }
        // Format email content
        const htmlBody = formatEmailBody(body, recipientName);
        const textBody = body;
        // Log email sending attempt
        const logRef = await admin.firestore().collection('email_logs').add({
            userId,
            recipientName,
            email,
            subject,
            body: textBody,
            htmlBody,
            context: emailContext || 'transactional',
            metadata: metadata || {},
            status: 'pending',
            provider: process.env.EMAIL_PROVIDER || 'console',
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        // Send email via configured provider
        const { sendEmail } = await Promise.resolve().then(() => __importStar(require('./emailService')));
        const emailResult = await sendEmail({
            to: email,
            subject,
            html: htmlBody,
            text: textBody,
            from: process.env.EMAIL_FROM || undefined,
            fromName: process.env.EMAIL_FROM_NAME || undefined,
            replyTo: process.env.EMAIL_REPLY_TO || undefined,
        });
        // Update email log with result
        if (emailResult.success) {
            await logRef.update({
                status: 'sent',
                messageId: emailResult.messageId,
                provider: emailResult.provider,
                sentAt: admin.firestore.FieldValue.serverTimestamp(),
            });
            console.log(`✅ [EmailService] Email sent successfully via ${emailResult.provider}: ${emailResult.messageId}`);
        }
        else {
            await logRef.update({
                status: 'failed',
                error: emailResult.error,
                provider: emailResult.provider,
                failedAt: admin.firestore.FieldValue.serverTimestamp(),
            });
            console.error(`❌ [EmailService] Email send failed via ${emailResult.provider}: ${emailResult.error}`);
            // Don't throw error - allow function to return success=false
            // This prevents breaking the calling code while still logging the failure
        }
        return {
            success: emailResult.success,
            messageId: emailResult.messageId,
            provider: emailResult.provider,
            timestamp: admin.firestore.Timestamp.now().toMillis(),
        };
    }
    catch (error) {
        console.error('❌ [EmailService] Failed to send email:', error);
        if (error instanceof functions.https.HttpsError) {
            throw error;
        }
        throw new functions.https.HttpsError('internal', 'Failed to send email', error.message);
    }
});
/**
 * Format email body with HTML template
 */
function formatEmailBody(body, recipientName) {
    return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
          }
          .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 20px;
            border-radius: 8px 8px 0 0;
            text-align: center;
          }
          .content {
            background: #ffffff;
            padding: 30px;
            border: 1px solid #e5e7eb;
            border-top: none;
            border-radius: 0 0 8px 8px;
          }
          .footer {
            margin-top: 20px;
            padding-top: 20px;
            border-top: 1px solid #e5e7eb;
            font-size: 12px;
            color: #6b7280;
            text-align: center;
          }
          .button {
            display: inline-block;
            padding: 12px 24px;
            background: #667eea;
            color: white;
            text-decoration: none;
            border-radius: 6px;
            margin: 20px 0;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Finora</h1>
        </div>
        <div class="content">
          <p>Hi ${recipientName},</p>
          <p>${body.replace(/\n/g, '</p><p>')}</p>
        </div>
        <div class="footer">
          <p>This is an automated message from Finora. Please do not reply to this email.</p>
          <p>&copy; ${new Date().getFullYear()} Finora. All rights reserved.</p>
        </div>
      </body>
    </html>
  `;
}
//# sourceMappingURL=emailFunctions.js.map