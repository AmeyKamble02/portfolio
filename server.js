const path = require("path");
const express = require("express");
const nodemailer = require("nodemailer");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname)));

const requiredEnvVars = ["SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASS", "MAIL_TO"];
for (const key of requiredEnvVars) {
    if (!process.env[key]) {
        console.warn(`Missing environment variable: ${key}`);
    }
}

const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
    }
});

transporter.verify((error) => {
    if (error) {
        console.error("SMTP configuration check failed:", error.message);
    } else {
        console.log("SMTP transporter ready.");
    }
});

app.post("/api/task-request", async (req, res) => {
    const { requestType, fields } = req.body || {};

    if (!requestType || !fields || typeof fields !== "object") {
        return res.status(400).json({ message: "requestType and fields are required" });
    }

    try {
        const mailTo = process.env.MAIL_TO;
        if (!mailTo || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
            return res.status(500).json({
                message: "Mail server is not configured. Check SMTP env variables."
            });
        }

        const subject = `New ${requestType} - Portfolio Website`;
        const labels = {
            "client-name": "Name",
            "client-email": "Email",
            "project-type": "Project Type",
            "project-details": "Project Details",
            budget: "Budget",
            "task-client-name": "Name",
            "task-client-email": "Email",
            "task-type": "Task Type",
            "task-deadline": "Deadline",
            "task-budget": "Budget",
            "task-details": "Task Details"
        };

        const lines = [
            "You received a new request from your portfolio website.",
            "",
            `Request Type: ${requestType}`,
            ""
        ];

        for (const [key, value] of Object.entries(fields)) {
            const label = labels[key] || key;
            lines.push(`${label}: ${value || "Not provided"}`);
        }

        const replyToEmail = fields["client-email"] || fields["task-client-email"] || process.env.SMTP_USER;
        const text = lines.join("\n");

        await transporter.sendMail({
            from: process.env.MAIL_FROM || process.env.SMTP_USER,
            to: mailTo,
            replyTo: replyToEmail,
            subject,
            text
        });

        return res.status(200).json({ message: "Task request sent" });
    } catch (error) {
        console.error("Failed to send email:", error);
        if (error && error.code === "EAUTH") {
            return res.status(500).json({
                message: "SMTP authentication failed. Check SMTP_USER/SMTP_PASS for your provider (Brevo SMTP key or Gmail App Password)."
            });
        }
        return res.status(500).json({ message: "Failed to send task request due to server mail error" });
    }
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
