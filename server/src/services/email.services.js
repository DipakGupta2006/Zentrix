import axios from "axios";
import config from "../config/config.js";

const BREVO_API_URL = "https://api.brevo.com/v3/smtp/email";

const escapeHtml = (value = "") =>
    String(value).replace(/[&<>"']/g, (char) => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;",
        };
        return entities[char];
    });

const sendEmail = async (to, subject, text, html) => {
    try {
        const response = await axios.post(
            BREVO_API_URL,
            {
                sender: {
                    name: config.SENDER_NAME,
                    email: config.SENDER_EMAIL,
                },
                to: [{ email: to }],
                subject,
                textContent: text,
                htmlContent: html,
            },
            {
                headers: {
                    accept: "application/json",
                    "content-type": "application/json",
                    "api-key": config.BREVO_API_KEY,
                },
                timeout: 10000,
            }
        );

        console.log("Email sent via Brevo:", response.data.messageId);
        return response.data;
    } catch (error) {
        console.error(
            "Error sending email:",
            error.response?.status,
            error.response?.data || error.message
        );
        return null;
    }
};

const sendRegistrationEmail = async (userEmail, name) => {
    const safeName = escapeHtml(name);
    const subject = "Welcome to ZENTRIX";
    const text = `Hello ${name},\n\nWelcome to ZENTRIX! Your account has been created successfully.\n\nBest regards,\nThe ZENTRIX Team`;
    const html = `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #222; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #1d4ed8;">Welcome to ZENTRIX</h2>
            <p>Hello <strong>${safeName}</strong>,</p>
            <p>Thank you for registering at <strong>ZENTRIX</strong>. Your account has been created successfully, and we're excited to have you on board!</p>
            <p>If you did not create this account, please contact our support team immediately.</p>
            <p style="margin-top: 24px;">Best regards,<br /><strong>The ZENTRIX Team</strong></p>
        </div>
    `;

    return await sendEmail(userEmail, subject, text, html);
};

const sendDepositRequestEmail = async (
    userEmail,
    name,
    amount,
    accountId,
    depositId,
    currency = "INR"
) => {
    const safeName = escapeHtml(name);
    const safeAccountId = escapeHtml(accountId);
    const safeDepositId = escapeHtml(depositId);
    const safeCurrency = escapeHtml(currency);
    const formattedAmount = Number(amount).toFixed(2);

    const subject = "Deposit Request Received - ZENTRIX";
    const text = `Hello ${name},\n\nWe have received your deposit request of ${currency} ${formattedAmount} for account ${accountId}.\n\nRequest ID: ${depositId}\nStatus: PENDING (awaiting admin approval)\n\nIf you did not initiate this request, please secure your account and contact support immediately.\n\nBest regards,\nThe ZENTRIX Team`;
    const html = `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #222; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #1d4ed8;">Deposit Request Received</h2>
            <p>Hello <strong>${safeName}</strong>,</p>
            <p>We have received your deposit request of <strong>${safeCurrency} ${formattedAmount}</strong> for account <strong>${safeAccountId}</strong>.</p>
            <p>
                <strong>Request ID:</strong> ${safeDepositId}<br />
                <strong>Status:</strong> PENDING (awaiting admin approval)
            </p>
            <p>If you did not initiate this request, please change your password and contact our support team immediately.</p>
            <p style="margin-top: 24px;">Best regards,<br /><strong>The ZENTRIX Team</strong></p>
        </div>
    `;

    return await sendEmail(userEmail, subject, text, html);
};

const sendDepositApprovedEmail = async (
    userEmail,
    name,
    amount,
    accountId,
    depositId,
    transactionId,
    currency = "INR"
) => {
    const safeName = escapeHtml(name);
    const safeAccountId = escapeHtml(accountId);
    const safeDepositId = escapeHtml(depositId);
    const safeTransactionId = escapeHtml(transactionId);
    const safeCurrency = escapeHtml(currency);
    const formattedAmount = Number(amount).toFixed(2);

    const subject = "Deposit Request Approved - ZENTRIX";
    const text = `Hello ${name},\n\nGreat news! Your deposit request of ${currency} ${formattedAmount} for account ${accountId} has been approved and credited.\n\nRequest ID: ${depositId}\nTransaction ID: ${transactionId}\nStatus: APPROVED\n\nBest regards,\nThe ZENTRIX Team`;
    const html = `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #222; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #15803d;">Deposit Request Approved</h2>
            <p>Hello <strong>${safeName}</strong>,</p>
            <p>Great news! Your deposit request of <strong>${safeCurrency} ${formattedAmount}</strong> for account <strong>${safeAccountId}</strong> has been approved and credited to your account.</p>
            <p>
                <strong>Request ID:</strong> ${safeDepositId}<br />
                <strong>Transaction ID:</strong> ${safeTransactionId}<br />
                <strong>Status:</strong> APPROVED
            </p>
            <p>If you did not authorize this request, please contact our support team immediately.</p>
            <p style="margin-top: 24px;">Best regards,<br /><strong>The ZENTRIX Team</strong></p>
        </div>
    `;

    return await sendEmail(userEmail, subject, text, html);
};

const sendDepositRejectedEmail = async (
    userEmail,
    name,
    amount,
    accountId,
    depositId,
    reason = "",
    currency = "INR"
) => {
    const safeName = escapeHtml(name);
    const safeAccountId = escapeHtml(accountId);
    const safeDepositId = escapeHtml(depositId);
    const safeCurrency = escapeHtml(currency);
    const safeReason = escapeHtml(reason);
    const formattedAmount = Number(amount).toFixed(2);

    const reasonText = reason ? `\nReason: ${reason}` : "";
    const reasonHtml = reason ? `<br /><strong>Reason:</strong> ${safeReason}` : "";

    const subject = "Deposit Request Rejected - ZENTRIX";
    const text = `Hello ${name},\n\nYour deposit request of ${currency} ${formattedAmount} for account ${accountId} has been rejected.\n\nRequest ID: ${depositId}\nStatus: REJECTED${reasonText}\n\nNo funds were credited. If you have questions, please contact our support team.\n\nBest regards,\nThe ZENTRIX Team`;
    const html = `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #222; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #b91c1c;">Deposit Request Rejected</h2>
            <p>Hello <strong>${safeName}</strong>,</p>
            <p>We're sorry to let you know that your deposit request of <strong>${safeCurrency} ${formattedAmount}</strong> for account <strong>${safeAccountId}</strong> has been rejected.</p>
            <p>
                <strong>Request ID:</strong> ${safeDepositId}<br />
                <strong>Status:</strong> REJECTED${reasonHtml}
            </p>
            <p>No funds were credited. If you have any questions, please contact our support team.</p>
            <p style="margin-top: 24px;">Best regards,<br /><strong>The ZENTRIX Team</strong></p>
        </div>
    `;

    return await sendEmail(userEmail, subject, text, html);
};

const sendAccountCreatedEmail = async (
    userEmail,
    name,
    accountId,
    currency = "INR"
) => {
    const safeName = escapeHtml(name);
    const safeAccountId = escapeHtml(accountId);
    const safeCurrency = escapeHtml(currency);

    const subject = "Your ZENTRIX Account Is Ready";
    const text = `Hello ${name},\n\nThank you for choosing ZENTRIX! Your new ${currency} bank account has been created successfully.\n\nAccount ID: ${accountId}\nCurrency: ${currency}\nStatus: ACTIVE\n\nWe are committed to keeping your finances secure with an immutable double-entry ledger and strict transaction safeguards.\n\nIf you did not create this account, please contact our support team immediately.\n\nBest regards,\nThe ZENTRIX Team`;
    const html = `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #222; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #1d4ed8;">Your ZENTRIX Account Is Ready</h2>
            <p>Hello <strong>${safeName}</strong>,</p>
            <p>Thank you for choosing <strong>ZENTRIX</strong>! Your new <strong>${safeCurrency}</strong> bank account has been created successfully.</p>
            <p>
                <strong>Account ID:</strong> ${safeAccountId}<br />
                <strong>Currency:</strong> ${safeCurrency}<br />
                <strong>Status:</strong> ACTIVE
            </p>
            <p>We are committed to keeping your finances safe and secure on our side with an immutable double-entry ledger and strong transaction protection.</p>
            <p>If you did not create this account, please contact our support team immediately.</p>
            <p style="margin-top: 24px;">Best regards,<br /><strong>The ZENTRIX Team</strong></p>
        </div>
    `;

    return await sendEmail(userEmail, subject, text, html);
};

const sendTransactionEmail = async (
    userEmail,
    name,
    amount,
    toAccount,
    currency = "INR"
) => {
    const safeName = escapeHtml(name);
    const safeToAccount = escapeHtml(toAccount);
    const safeCurrency = escapeHtml(currency);
    const formattedAmount = Number(amount).toFixed(2);

    const subject = "Transaction Successful - ZENTRIX";
    const text = `Hello ${name},\n\nYour transaction of ${currency} ${formattedAmount} to account ${toAccount} has been completed successfully.\n\nIf you did not authorize this transaction, please contact our support team immediately.\n\nBest regards,\nThe ZENTRIX Team`;
    const html = `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #222; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #15803d;">Transaction Successful</h2>
            <p>Hello <strong>${safeName}</strong>,</p>
            <p>Your transaction of <strong>${safeCurrency} ${formattedAmount}</strong> to account <strong>${safeToAccount}</strong> has been completed successfully.</p>
            <p>If you did not authorize this transaction, please contact our support team immediately.</p>
            <p style="margin-top: 24px;">Best regards,<br /><strong>The ZENTRIX Team</strong></p>
        </div>
    `;

    return await sendEmail(userEmail, subject, text, html);
};

const sendTransactionFailureEmail = async (
    userEmail,
    name,
    amount,
    toAccount,
    currency = "INR"
) => {
    const safeName = escapeHtml(name);
    const safeToAccount = escapeHtml(toAccount);
    const safeCurrency = escapeHtml(currency);
    const formattedAmount = Number(amount).toFixed(2);

    const subject = "Transaction Failed - ZENTRIX";
    const text = `Hello ${name},\n\nWe regret to inform you that your transaction of ${currency} ${formattedAmount} to account ${toAccount} could not be completed and has failed.\n\nNo funds were deducted. Please try again later or contact support if the issue persists.\n\nBest regards,\nThe ZENTRIX Team`;
    const html = `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #222; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #b91c1c;">Transaction Failed</h2>
            <p>Hello <strong>${safeName}</strong>,</p>
            <p>We regret to inform you that your transaction of <strong>${safeCurrency} ${formattedAmount}</strong> to account <strong>${safeToAccount}</strong> could not be completed and has failed.</p>
            <p>No funds were deducted. Please try again later or contact support if the issue persists.</p>
            <p style="margin-top: 24px;">Best regards,<br /><strong>The ZENTRIX Team</strong></p>
        </div>
    `;

    return await sendEmail(userEmail, subject, text, html);
};

export default {
    sendEmail,
    sendRegistrationEmail,
    sendAccountCreatedEmail,
    sendDepositRequestEmail,
    sendDepositApprovedEmail,
    sendDepositRejectedEmail,
    sendTransactionEmail,
    sendTransactionFailureEmail,
};