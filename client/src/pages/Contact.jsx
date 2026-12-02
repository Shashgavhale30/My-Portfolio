import { useState } from "react";
import { resumeData } from "../data/resumeData";

const WHATSAPP_NUMBER = "918265079381";

function buildWhatsAppUrl(name, email, message) {
  const lines = [
    "Hi Shashwati! I visited your Resume Town Tour portfolio.",
    name ? `Name: ${name}` : null,
    email ? `Email: ${email}` : null,
    message ? `Message: ${message}` : null,
  ].filter(Boolean);
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join("\n"))}`;
}

function buildMailtoUrl(name, email, message) {
  const subject = encodeURIComponent(
    name ? `Portfolio Inquiry from ${name}` : "Portfolio Inquiry"
  );
  const body = encodeURIComponent(
    `${message || "Hi Shashwati,"}\n\nFrom: ${name || ""} (${email || ""})`
  );
  return `mailto:${resumeData.email}?subject=${subject}&body=${body}`;
}

function Contact() {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [lastPayload, setLastPayload] = useState(null);
  const [status, setStatus] = useState({ type: "idle", text: "" });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const submitHandler = async (e) => {
    e.preventDefault();
    setStatus({ type: "loading", text: "Sending signal..." });

    const apiBase = process.env.REACT_APP_API_URL || "http://localhost:5000";
    const snapshot = { ...form };

    try {
      const res = await fetch(`${apiBase}/api/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(snapshot),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || "Server returned an error");
      }

      setLastPayload(snapshot);
      setStatus({
        type: "success",
        text: data.emailSent
          ? "Saved & emailed to gavhaleshashwati@gmail.com!"
          : "Saved to portfolio inbox! Ping on WhatsApp or Email below for instant reply:",
      });
      setForm({ name: "", email: "", message: "" });
    } catch (err) {
      setLastPayload(snapshot);
      setStatus({
        type: "fallback",
        text: "Direct send — choose WhatsApp or Email below:",
      });
    }
  };

  const payload = lastPayload || form;
  const whatsappUrl = buildWhatsAppUrl(payload.name, payload.email, payload.message);
  const mailtoUrl = buildMailtoUrl(payload.name, payload.email, payload.message);

  return (
    <form className="dossier-contact-form" onSubmit={submitHandler}>
      <div className="form-row">
        <input
          name="name"
          placeholder="Your Name"
          value={form.name}
          onChange={handleChange}
          required
        />
        <input
          name="email"
          type="email"
          placeholder="Your Email"
          value={form.email}
          onChange={handleChange}
          required
        />
      </div>

      <textarea
        name="message"
        rows={3}
        placeholder="Role, project idea, or interview invite..."
        value={form.message}
        onChange={handleChange}
        required
      />

      <div className="form-actions">
        <button type="submit" className="btn-submit" disabled={status.type === "loading"}>
          {status.type === "loading" ? "SENDING..." : "⚡ SEND MESSAGE"}
        </button>

        <a
          href={buildWhatsAppUrl(form.name, form.email, form.message)}
          target="_blank"
          rel="noreferrer"
          className="btn-whatsapp"
        >
          💬 WhatsApp (+91 82650 79381)
        </a>

        <a
          href={buildMailtoUrl(form.name, form.email, form.message)}
          className="btn-email-direct"
        >
          ✉ Email
        </a>
      </div>

      {status.type !== "idle" && status.type !== "loading" && (
        <div className={`form-status ${status.type}`}>
          <span>{status.text}</span>
          <div className="quick-ping-links">
            <a href={whatsappUrl} target="_blank" rel="noreferrer" className="wa-link">
              💬 Send on WhatsApp ↗
            </a>
            <a href={mailtoUrl} className="mailto-link">
              ✉ Open Email App ↗
            </a>
          </div>
        </div>
      )}
    </form>
  );
}

export default Contact;
