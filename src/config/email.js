// Sends email through Brevo's HTTP API instead of SMTP.
// Render's free plan blocks outbound SMTP ports (25, 465, 587), so nodemailer
// with Gmail times out there. The HTTP API runs over normal HTTPS and works.
//
// Drop-in replacement: callers still do `transporter.sendMail({ from, to, subject, html })`.

const BREVO_URL = "https://api.brevo.com/v3/smtp/email"

const sendMail = async ({ from, to, subject, html, text }) => {
    const apiKey = process.env.BREVO_API_KEY
    const senderEmail = process.env.EMAIL_USER || from

    if (!apiKey) {
        throw new Error("BREVO_API_KEY is not set")
    }

    if (!senderEmail) {
        throw new Error("EMAIL_USER (verified sender email) is not set")
    }

    const recipients = (Array.isArray(to) ? to : [to]).map((email) => ({ email }))

    const response = await fetch(BREVO_URL, {
        method: "POST",
        headers: {
            "api-key": apiKey,
            "content-type": "application/json",
            accept: "application/json"
        },
        body: JSON.stringify({
            sender: { name: "SkillSync", email: senderEmail },
            to: recipients,
            subject,
            htmlContent: html,
            textContent: text
        }),
        signal: AbortSignal.timeout(15000)
    })

    if (!response.ok) {
        const details = await response.text()
        throw new Error(`Brevo email failed (${response.status}): ${details}`)
    }

    return response.json()
}

module.exports = { sendMail }
