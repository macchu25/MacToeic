'use client';

import Link from 'next/link';
import { useTheme } from '@/hooks/useTheme';

export default function Header({ subtitle, navLink, navText, navLinks }) {
  const { toggleTheme } = useTheme();

  return (
    <header className="app-header">
      <div className="header-left">
        <div className="logo-circle">T</div>
        <div>
          <h1 className="app-title">TOEIC Flashcards</h1>
          <p className="app-subtitle">{subtitle}</p>
        </div>
      </div>
      <div className="header-right">
        {navLinks && navLinks.length > 0 ? (
          navLinks.map((link, idx) => (
            <Link key={idx} href={link.href} className="ghost-button nav-link">
              {link.text}
            </Link>
          ))
        ) : (
          navLink && (
            <Link href={navLink} className="ghost-button nav-link">
              {navText}
            </Link>
          )
        )}
        <button onClick={toggleTheme} className="ghost-button">
          Chế độ sáng/tối
        </button>
      </div>
    </header>
  );
}
