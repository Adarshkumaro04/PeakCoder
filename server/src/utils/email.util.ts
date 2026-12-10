import dotenv from "dotenv";
dotenv.config();

export type emailData = {
    subject: string;
    to: string;
    code: string;
    name: string;
};

export const sendToEmailQueue = async (emailData: emailData) => {
    try {
        const webhookUrl = process.env.EMAIL_WEBHOOK_URL;
        if (!webhookUrl) {
            throw new Error("EMAIL_WEBHOOK_URL is missing in env");
        }

        // CHANGED: strips a trailing "/api/v1" or "/" so a wrong BACKEND_URL can't break the link
        const baseUrl = (process.env.BACKEND_URL || "https://peakcoder-server.onrender.com")
            .replace(/\/api\/v1\/?$/, "")
            .replace(/\/$/, "");
        const verificationLink = `${baseUrl}/auth/verify/${emailData.code}`;

        const response = await fetch(webhookUrl, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            redirect: "follow",
            body: JSON.stringify({
                to: emailData.to,
                subject: emailData.subject,
                html: `
                    <div style="font-family: Arial, sans-serif; padding: 20px; line-height: 1.6;">
                        <h2>Welcome to PeakCoder, ${emailData.name}!</h2>
                        <p>Click the button below to verify your email address:</p>
                        <p>
                            <a href="${verificationLink}" style="display: inline-block; padding: 12px 24px; background-color: #16a34a; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: bold;">
                                Verify Account
                            </a>
                        </p>
                        <p>Or copy and paste this link:</p>
                        <p><a href="${verificationLink}">${verificationLink}</a></p>
                    </div>
                `,
            }),
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Email webhook failed (${response.status}): ${errorText}`);
        }

        console.log(`Verification email sent to ${emailData.to} -> ${verificationLink}`);
    } catch (error) {
        console.error("Error sending verification email:", error);
    }
};