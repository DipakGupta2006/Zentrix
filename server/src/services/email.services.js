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

export default { sendEmail, sendRegistrationEmail };