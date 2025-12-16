"use strict";
/**
 * Email Configuration Helper
 *
 * Provides utilities for managing email provider configuration
 * and validating setup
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
exports.checkEmailConfiguration = exports.getEmailConfig = void 0;
const functions = __importStar(require("firebase-functions"));
const emailService_1 = require("./emailService");
/**
 * Get email configuration from Firebase Functions config
 * Falls back to environment variables
 */
function getEmailConfig() {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o;
    const config = functions.config();
    return {
        provider: ((_a = config.email) === null || _a === void 0 ? void 0 : _a.provider) || process.env.EMAIL_PROVIDER || 'console',
        sendgrid: {
            apiKey: ((_b = config.sendgrid) === null || _b === void 0 ? void 0 : _b.api_key) || process.env.SENDGRID_API_KEY,
            fromEmail: ((_c = config.sendgrid) === null || _c === void 0 ? void 0 : _c.from_email) || process.env.SENDGRID_FROM_EMAIL,
            fromName: ((_d = config.sendgrid) === null || _d === void 0 ? void 0 : _d.from_name) || process.env.SENDGRID_FROM_NAME,
        },
        ses: {
            host: ((_e = config.ses) === null || _e === void 0 ? void 0 : _e.host) || process.env.SES_HOST,
            port: ((_f = config.ses) === null || _f === void 0 ? void 0 : _f.port) || process.env.SES_PORT,
            user: ((_g = config.ses) === null || _g === void 0 ? void 0 : _g.user) || process.env.SES_USER,
            password: ((_h = config.ses) === null || _h === void 0 ? void 0 : _h.password) || process.env.SES_PASSWORD,
            fromEmail: ((_j = config.ses) === null || _j === void 0 ? void 0 : _j.from_email) || process.env.SES_FROM_EMAIL,
            fromName: ((_k = config.ses) === null || _k === void 0 ? void 0 : _k.from_name) || process.env.SES_FROM_NAME,
        },
        generic: {
            from: ((_l = config.email) === null || _l === void 0 ? void 0 : _l.from) || process.env.EMAIL_FROM,
            fromName: ((_m = config.email) === null || _m === void 0 ? void 0 : _m.from_name) || process.env.EMAIL_FROM_NAME,
            replyTo: ((_o = config.email) === null || _o === void 0 ? void 0 : _o.reply_to) || process.env.EMAIL_REPLY_TO,
        },
    };
}
exports.getEmailConfig = getEmailConfig;
/**
 * Validate email configuration and log warnings
 */
function checkEmailConfiguration() {
    const validation = (0, emailService_1.validateEmailConfig)();
    if (!validation.valid) {
        console.warn('⚠️ [EmailConfig] Email provider configuration issues:');
        validation.issues.forEach(issue => {
            console.warn(`  - ${issue}`);
        });
        if (validation.provider === 'console') {
            console.log('ℹ️ [EmailConfig] Using console mode - emails will be logged only');
        }
    }
    else {
        console.log(`✅ [EmailConfig] Email provider configured: ${validation.provider}`);
    }
}
exports.checkEmailConfiguration = checkEmailConfiguration;
//# sourceMappingURL=emailConfig.js.map