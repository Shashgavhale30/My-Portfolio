const nodemailer = require("nodemailer");
const Contact = require("../models/Contact");
const { getDbStatus } = require("../config/db");

const memoryContacts = [];

async function sendNotificationEmail({ name, email, message }) {
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASS;
  const to = process.env.NOTIFY_EMAIL || "gavhaleshashwati@gmail.com";

  if (!user || !pass) {
    return { sent: false, reason: "EMAIL_PASS not configured" };
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
  });

  await transporter.sendMail({
    from: `"Portfolio Contact" <${user}>`,
    to,
    replyTo: email,
    subject: `Portfolio Inquiry from ${name}`,
    text: `New message from your Resume Town Tour portfolio:\n\nName: ${name}\nEmail: ${email}\n\nMessage:\n${message}`,
    html: `
      <div style="font-family:sans-serif;padding:16px;background:#0c1022;color:#f8fafc;border-radius:12px;">
        <h2 style="color:#00f5d4;margin-top:0;">New Portfolio Message</h2>
        <p><strong>Name:</strong> ${name}</p>
        <p><strong>Email:</strong> ${email}</p>
        <p><strong>Message:</strong></p>
        <p style="background:#1e293b;padding:12px;border-radius:8px;white-space:pre-wrap;">${message}</p>
      </div>
    `,
  });

  return { sent: true };
}

exports.sendMessage = async (req, res) => {
  try {
    const { name, email, message } = req.body || {};
    if (!name || !email || !message) {
      return res
        .status(400)
        .json({ success: false, message: "Name, email, and message are required." });
    }

    let storage = "memory";
    if (getDbStatus()) {
      await Contact.create({ name, email, message });
      storage = "mongodb";
    } else {
      memoryContacts.push({
        name,
        email,
        message,
        createdAt: new Date().toISOString(),
      });
    }

    let emailSent = false;
    try {
      const mailResult = await sendNotificationEmail({ name, email, message });
      emailSent = mailResult.sent;
    } catch (mailErr) {
      console.warn("Email notification failed:", mailErr.message);
    }

    return res.status(201).json({
      success: true,
      storage,
      emailSent,
      message: emailSent
        ? "Saved and emailed to Shashwati!"
        : "Saved! You can also ping directly on WhatsApp or Email.",
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error" });
  }
};
