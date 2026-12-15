import { motion } from 'framer-motion';

export default function Footer() {
  const year = new Date().getFullYear();
  const links = [
    { label: 'Home', href: '#home' },
    { label: 'About', href: '#about' },
    { label: 'Projects', href: '#projects' },
    { label: 'Contact', href: '#contact' },
  ];
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div>
          <div className="footer-brand">KALEESWARAN<em>.</em></div>
          <div className="footer-tag">Design · AI · Engineering — crafted with intent.</div>
        </div>
        <ul className="footer-links">
          {links.map((l) => (
            <li key={l.href}>
              <a
                href={l.href}
                onClick={(e) => {
                  e.preventDefault();
                  document.querySelector(l.href)?.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <div className="footer-copy">© {year} Kaleeswaran M. All rights reserved.</div>
      </div>
    </footer>
  );
}
