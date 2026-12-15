import { useState } from 'react';
import { motion } from 'framer-motion';
import { Mail, Phone, MapPin, Send, CheckCircle2 } from 'lucide-react';

const LinkedinIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.47-.9 1.63-1.85 3.36-1.85 3.6 0 4.27 2.37 4.27 5.45v6.29zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.55V9h3.57v11.45z" />
  </svg>
);

const GithubIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56v-2c-3.2.7-3.87-1.54-3.87-1.54-.53-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.71.08-.71 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.23-1.28-5.23-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.8 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.68.8.56A11.52 11.52 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" />
  </svg>
);

const ease = [0.22, 1, 0.36, 1];

const fadeUp = {
  initial: { opacity: 0, y: 50 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-80px' },
  transition: { duration: 0.9, ease },
};

export default function Contact() {
  const [status, setStatus] = useState('idle'); // idle | sending | sent
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });

  const submit = async (e) => {
    e.preventDefault();
    setStatus('sending');
    try {
      const res = await fetch('https://formsubmit.co/ajax/Kaleeswaran.m185@gmail.com', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          _subject: form.subject || `Portfolio enquiry from ${form.name}`,
          _captcha: 'false',
          name: form.name,
          email: form.email,
          subject: form.subject,
          message: form.message,
        }),
      });
      if (!res.ok) throw new Error('submit failed');
      setStatus('sent');
    } catch {
      const subject = encodeURIComponent(form.subject || `Portfolio enquiry from ${form.name}`);
      const body = encodeURIComponent(
        `Name: ${form.name}\nEmail: ${form.email}\n\n${form.message}`
      );
      window.location.href = `mailto:Kaleeswaran.m185@gmail.com?subject=${subject}&body=${body}`;
      setStatus('sent');
    }
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <section className="section" id="contact">
      <motion.div className="section-label" {...fadeUp}>Get In Touch</motion.div>
      <motion.h2 className="section-title" {...fadeUp}>
        Let's Create Something <em>Meaningful.</em>
      </motion.h2>
      <motion.p className="section-sub" style={{ marginBottom: 60 }} {...fadeUp}>
        Have an opportunity, an idea, or just want to connect? I'd love to hear from you.
      </motion.p>

      <div className="contact-grid">
        <div>
          <div className="contact-cards">
            <motion.div className="contact-card" {...fadeUp}>
              <div className="cc-icon"><Mail size={22} /></div>
              <div>
                <div className="cc-label">Email</div>
                <a className="cc-value" href="mailto:Kaleeswaran.m185@gmail.com">
                  Kaleeswaran.m185@gmail.com
                </a>
              </div>
            </motion.div>

            <motion.div className="contact-card" {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.1 }}>
              <div className="cc-icon"><Phone size={22} /></div>
              <div>
                <div className="cc-label">Phone</div>
                <a className="cc-value" href="tel:+919361521695">+91-9361521695</a>
              </div>
            </motion.div>

            <motion.div className="contact-card" {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.2 }}>
              <div className="cc-icon"><MapPin size={22} /></div>
              <div>
                <div className="cc-label">Location</div>
                <div className="cc-value">Oddanchatram, Dindigul, Tamil Nadu, India</div>
              </div>
            </motion.div>
          </div>

          <motion.div className="social-row" {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.3 }}>
            <a
              className="social-btn"
              href="https://www.linkedin.com/in/kaleeswaran-m-630a62330/"
              target="_blank"
              rel="noreferrer"
              aria-label="LinkedIn"
            >
              <LinkedinIcon />
            </a>
            <a
              className="social-btn"
              href="https://github.com/kaleeswaran185/kaleeswaran185"
              target="_blank"
              rel="noreferrer"
              aria-label="GitHub"
            >
              <GithubIcon />
            </a>
          </motion.div>
        </div>

        <motion.div
          className="contact-form"
          initial={{ opacity: 0, y: 60 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.9, ease }}
        >
          {status === 'sent' ? (
            <div className="form-success">
              <div className="fs-icon"><CheckCircle2 size={30} /></div>
              <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: 10 }}>Message sent</h3>
              <p style={{ color: 'var(--gray)', fontSize: '0.9rem' }}>
                Thank you — your message has been delivered to my inbox.
                I'll get back to you soon.
              </p>
            </div>
          ) : (
            <form onSubmit={submit}>
              <div className="form-row">
                <div className="form-field">
                  <label htmlFor="cf-name">Name</label>
                  <input id="cf-name" type="text" required value={form.name} onChange={set('name')} placeholder="Your name" />
                </div>
                <div className="form-field">
                  <label htmlFor="cf-email">Email</label>
                  <input id="cf-email" type="email" required value={form.email} onChange={set('email')} placeholder="you@example.com" />
                </div>
              </div>
              <div className="form-field">
                <label htmlFor="cf-subject">Subject</label>
                <input id="cf-subject" type="text" value={form.subject} onChange={set('subject')} placeholder="What's this about?" />
              </div>
              <div className="form-field">
                <label htmlFor="cf-message">Message</label>
                <textarea id="cf-message" required value={form.message} onChange={set('message')} placeholder="Tell me about your project or idea…" />
              </div>
              <button type="submit" className="gold-btn form-submit" disabled={status === 'sending'}>
                {status === 'sending' ? 'Sending…' : 'Send Message'} <Send size={16} />
              </button>
            </form>
          )}
        </motion.div>
      </div>
    </section>
  );
}
