'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import macchLogo from '@/asset/macch-logo.png';

export default function Header({ subtitle, navLinks }) {
  const { user, loading } = useAuth();

  return (
    <header className="app-header">
      <div className="header-left">
        <Link href="/" className="header-logo-link">
          <Image
            src={macchLogo}
            alt="MacToeic"
            width={44}
            height={44}
            className="header-logo-img"
            priority
          />
        </Link>
        <div>
          <h1 className="app-title">MacToeic</h1>
          <p className="app-subtitle">{subtitle}</p>
        </div>
      </div>

      <nav className="header-nav">
        {navLinks && navLinks.map((link) => (
          <Link key={link.href} href={link.href} className="nav-item">
            {link.text}
          </Link>
        ))}
        {!loading && user && (
          <Link href="/public" className="nav-item">
            Khám phá
          </Link>
        )}
      </nav>
    </header>
  );
}
