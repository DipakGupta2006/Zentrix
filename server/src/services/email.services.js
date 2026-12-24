import config from "../config/config.js";

// Function to send email
// const sendEmail = async (to, subject, text, html) => {
//     try {
//         const info = await transporter.sendMail({
//             from: `"Ledger Banking System" <${config.EMAIL_USER}>`,
//             to,
//             subject,
//             text,
//             html,
//         });

//         console.log("Message sent: %s", info.messageId);

//         const previewUrl = nodemailer.getTestMessageUrl(info);
//         if (previewUrl) {
//             console.log("Preview URL: %s", previewUrl);
//         }

//         return info;
//     } catch (error) {
//         console.error("Error sending email:", error);
//     }
// };


// const escapeHtml = (value = "") => String(value).replace(/[&<>"']/g, (char) => {
//     const entities = {
//         "&": "&amp;",
//         "<": "&lt;",
//         ">": "&gt;",
//         '"': "&quot;",
//         "'": "&#39;",
//     };
//     return entities[char];
// });

// const sendRegistrationEmail = async (userEmail, name) => {
//     const safeName = escapeHtml(name);
//     const subject = "Welcome to Ledger Banking System";
//     const text = `Hello ${name},\n\nThank you for registering at Ledger Banking System. We're excited to have you on board!\n\nBest regards,\nThe Ledger Banking System Team`;
//     const html = `
//         <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #222; max-width: 600px; margin: 0 auto;">
//             <h2 style="color: #1d4ed8;">Welcome to Ledger Banking System</h2>
//             <p>Hello <strong>${safeName}</strong>,</p>
//             <p>Thank you for registering at <strong>Ledger Banking System</strong>. Your account has been created successfully, and we're excited to have you on board!</p>
//             <p>If you did not create this account, please contact our support team immediately.</p>
//             <p style="margin-top: 24px;">Best regards,<br /><strong>The Ledger Banking System Team</strong></p>
//         </div>
//     `;

//     return await sendEmail(userEmail, subject, text, html);
// };



// const sendTransactionEmail = async (userEmail, name, amount, toAccount, currency = "INR") => {
//     const safeName = escapeHtml(name);
//     const safeToAccount = escapeHtml(toAccount);
//     const safeCurrency = escapeHtml(currency);
//     const formattedAmount = Number(amount).toFixed(2);

//     const subject = "Transaction Successful - Ledger Banking System";
//     const text = `Hello ${name},\n\nYour transaction of ${currency} ${formattedAmount} to account ${toAccount} was completed successfully.\n\nBest regards,\nThe Ledger Banking System Team`;
//     const html = `
//         <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #222; max-width: 600px; margin: 0 auto;">
//             <h2 style="color: #15803d;">Transaction Successful</h2>
//             <p>Hello <strong>${safeName}</strong>,</p>
//             <p>Your transaction of <strong>${safeCurrency} ${formattedAmount}</strong> to account <strong>${safeToAccount}</strong> has been completed successfully.</p>
//             <p>If you did not authorize this transaction, please contact our support team immediately.</p>
//             <p style="margin-top: 24px;">Best regards,<br /><strong>The Ledger Banking System Team</strong></p>
//         </div>
//     `;

//     return await sendEmail(userEmail, subject, text, html);
// };

// const sendTransactionFailureEmail = async (userEmail, name, amount, toAccount, currency = "INR") => {
//     const safeName = escapeHtml(name);
//     const safeToAccount = escapeHtml(toAccount);
//     const safeCurrency = escapeHtml(currency);
//     const formattedAmount = Number(amount).toFixed(2);

//     const subject = "Transaction Failed - Ledger Banking System";
//     const text = `Hello ${name},\n\nWe regret to inform you that your transaction of ${currency} ${formattedAmount} to account ${toAccount} has failed. Please try again later.\n\nBest regards,\nThe Ledger Banking System Team`;
//     const html = `
//         <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #222; max-width: 600px; margin: 0 auto;">
//             <h2 style="color: #b91c1c;">Transaction Failed</h2>
//             <p>Hello <strong>${safeName}</strong>,</p>
//             <p>We regret to inform you that your transaction of <strong>${safeCurrency} ${formattedAmount}</strong> to account <strong>${safeToAccount}</strong> could not be completed and has failed.</p>
//             <p>No funds were deducted. Please try again later or contact support if the issue persists.</p>
//             <p style="margin-top: 24px;">Best regards,<br /><strong>The Ledger Banking System Team</strong></p>
//         </div>
//     `;

//     return await sendEmail(userEmail, subject, text, html);
// };


// export default { sendEmail, sendRegistrationEmail, sendTransactionEmail, sendTransactionFailureEmail };