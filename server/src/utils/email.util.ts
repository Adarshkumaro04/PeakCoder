import dotenv from "dotenv";
dotenv.config();

export type emailData = {
    subject: string;
    to: string;
    code: string;
    name: string;
};

export const sendToEmailQueue = async (emailData: emailData) => {
    const apiKey = process.env.MAILJET_API_KEY;
    const secretKey = process.env.MAILJET_SECRET_KEY;
    const senderEmail = process.env.SENDER_EMAIL;
    const backendUrl = process.env.BACKEND_URL;

    if (!apiKey || !secretKey || !senderEmail || !backendUrl) {
        throw new Error("MAILJET_API_KEY, MAILJET_SECRET_KEY, SENDER_EMAIL, and BACKEND_URL must be configured");
    }

    const verificationLink = `${backendUrl.replace(/\/$/, "")}/auth/verify/${emailData.code}`;
    const auth = Buffer.from(`${apiKey}:${secretKey}`).toString("base64");

    const response = await fetch("https://api.mailjet.com/v3.1/send", {
        method: "POST",
        headers: {
            Authorization: `Basic ${auth}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            Messages: [
                {
                    From: {
                        Email: senderEmail,
                        Name: "PeakCoder",
                    },
                    To: [
                        {
                            Email: emailData.to,
                            Name: emailData.name,
                        },
                    ],
                    Subject: emailData.subject,
                    TextPart: `Hi ${emailData.name}, verify your PeakCoder account here: ${verificationLink}`,
                    HTMLPart: `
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
                },
            ],
        }),
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Mailjet failed (${response.status}): ${errorText}`);
    }

    console.log(`Verification email sent to ${emailData.to} -> ${verificationLink}`);
};