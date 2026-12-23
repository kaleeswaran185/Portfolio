import { useState } from 'react';
import { motion } from 'framer-motion';
import { Mail, Phone, MapPin, Send, CheckCircle2, Clock3, RotateCcw } from 'lucide-react';
import { apiRequest } from '../config/api';
import { GithubIcon, LinkedinIcon } from './BrandIcons';

const INITIAL_FORM = {
  name: '',
  email: '',
  subject: '',
  message: '',
  website: '',
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ease = [0.22, 1, 0.36, 1];

const fadeUp = {
  initial: { opacity: 0, y: 50 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-80px' },
  transition: { duration: 0.9, ease },
};

function validateForm(form) {
  const name = form.name.trim();
  const email = form.email.trim();
  const subject = form.subject.trim();
  const message = form.message.trim();

  if (name.length < 2 || name.length > 100) {
    return 'Please enter your name (2 to 100 characters).';
  }
  if (!EMAIL_PATTERN.test(email) || email.length > 160) {
    return 'Please enter a valid email address.';
  }
  if (subject.length > 150) {
    return 'Subject must be 150 characters or fewer.';
  }
  if (message.length < 10 || message.length > 3000) {
    return 'Please enter a message between 10 and 3000 characters.';
  }
  return null;
}

export default function Contact() {
  // status: idle | sending | sent | pending | error
  const [status, setStatus] = useState('idle');
  const [feedback, setFeedback] = useState('');
  const [form, setForm] = useState(INITIAL_FORM);

  const submit = async (e) => {
    e.preventDefault();
    if (status === 'sending') return;

    const validationError = validateForm(form);
    if (validationError) {
      setStatus('error');
      setFeedback(validationError);
      return;
    }

    setStatus('sending');
    setFeedback('');

    try {
      const response = await apiRequest('/api/contact', {
        method: 'POST',
        body: {
          name: form.name.trim(),
          email: form.email.trim(),
          subject: form.subject.trim(),
          message: form.message.trim(),
          website: form.website,
        },
      });

      if (response?.deliveryStatus === 'sent') {
        setStatus('sent');
        setFeedback(response.message || 'Email notification sent successfully.');
      } else {
        setStatus('pending');
        setFeedback(
          response?.message || 'Message received, but email notification is pending.'
        );
      }
      setForm(INITIAL_FORM);
    } catch (error) {
      setStatus('error');
      setFeedback(error?.message || 'Failed to send message. Please try again.');
    }
  };

  const resetForm = () => {
    setForm(INITIAL_FORM);
    setStatus('idle');
    setFeedback('');
  };

  const set = (k) => (e) => {
    if (status === 'error') {
      setStatus('idle');
      setFeedback('');
    }
    setForm((prev) => ({ ...prev, [k]: e.target.value }));
  };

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
              href="https://github.com/kaleeswaran185"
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
          {status === 'sent' || status === 'pending' ? (
            <div className="form-success" role="status" aria-live="polite">
              <div className={`fs-icon ${status === 'pending' ? 'pending' : ''}`}>
                {status === 'sent' ? <CheckCircle2 size={30} /> : <Clock3 size={30} />}
              </div>
              <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: 10 }}>
                {status === 'sent'
                  ? 'Email notification sent successfully'
                  : 'Message received'}
              </h3>
              <p style={{ color: 'var(--gray)', fontSize: '0.92rem', lineHeight: 1.6 }}>
                {feedback}
              </p>
              <button
                type="button"
                className="ghost-btn form-reset-btn"
                onClick={resetForm}
              >
                <RotateCcw size={15} /> Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={submit} noValidate>
              <div className="hp-field" aria-hidden="true">
                <label htmlFor="cf-website">Website</label>
                <input
                  id="cf-website"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={form.website}
                  onChange={set('website')}
                />
              </div>

              {status === 'error' && feedback && (
                <div className="form-feedback error" role="alert" aria-live="assertive">
                  {feedback}
                </div>
              )}

              <div className="form-row">
                <div className="form-field">
                  <label htmlFor="cf-name">Name</label>
                  <input
                    id="cf-name"
                    name="name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={100}
                    autoComplete="name"
                    value={form.name}
                    onChange={set('name')}
                    placeholder="Your name"
                    disabled={status === 'sending'}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="cf-email">Email</label>
                  <input
                    id="cf-email"
                    name="email"
                    type="email"
                    required
                    maxLength={160}
                    autoComplete="email"
                    value={form.email}
                    onChange={set('email')}
                    placeholder="you@example.com"
                    disabled={status === 'sending'}
                  />
                </div>
              </div>
              <div className="form-field">
                <label htmlFor="cf-subject">Subject</label>
                <input
                  id="cf-subject"
                  name="subject"
                  type="text"
                  maxLength={150}
                  value={form.subject}
                  onChange={set('subject')}
                  placeholder="What's this about?"
                  disabled={status === 'sending'}
                />
              </div>
              <div className="form-field">
                <label htmlFor="cf-message">Message</label>
                <textarea
                  id="cf-message"
                  name="message"
                  required
                  minLength={10}
                  maxLength={3000}
                  value={form.message}
                  onChange={set('message')}
                  placeholder="Tell me about your project or idea…"
                  disabled={status === 'sending'}
                />
              </div>
              <button
                type="submit"
                className="gold-btn form-submit"
                disabled={status === 'sending'}
                aria-busy={status === 'sending'}
              >
                {status === 'sending' ? 'Sending…' : 'Send Message'} <Send size={16} />
              </button>
            </form>
          )}
        </motion.div>
      </div>
    </section>
  );
}
