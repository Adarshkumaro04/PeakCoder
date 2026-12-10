import dotenv from 'dotenv';
dotenv.config();

export type emailData = {
    subject: string;
    to: string;
    code: string;
    name: string;
};

export const sendToEmailQueue = async (emailData: emailData) => {
    try {
        const apiKey = process.env.MAILJET_API_KEY;
        const secretKey = process.env.MAILJET_SECRET_KEY;
        const senderEmail = process.env.SENDER_EMAIL || process.env.EMAIL;

        if (!apiKey || !secretKey || !senderEmail) {
            throw new Error('Mailjet credentials or SENDER_EMAIL missing in env');
        }

        const auth = Buffer.from(`${apiKey}:${secretKey}`).toString('base64');

        const response = await fetch('https://api.mailjet.com/v3.1/send', {
            method: 'POST',
            headers: {
                Authorization: `Basic ${auth}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                Messages: [
                    {
                        From: {
                            Email: senderEmail,
                            Name: 'PeakCoder',
                        },
                        To: [
                            {
                                Email: emailData.to,
                                Name: emailData.name,
                            },
                        ],
                        Subject: emailData.subject,
                        TextPart: `Hi ${emailData.name}, your PeakCoder verification code is: ${emailData.code}`,
                        HTMLPart: `
                            <div style="font-family: Arial, sans-serif; padding: 20px;">
                                <h2>Welcome to PeakCoder, ${emailData.name}!</h2>
                                <p>Your verification code is:</p>
                                <h1 style="letter-spacing: 4px; color: #16a34a;">${emailData.code}</h1>
                                <p>Enter this code on the verification page to activate your account.</p>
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

        console.log(`Verification email sent to ${emailData.to}`);
    } catch (error) {
        console.error('Error sending verification email:', error);
    }
};