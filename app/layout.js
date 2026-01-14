import './globals.css';
import { Inter } from 'next/font/google';
import AuthButton from '@/components/AuthButton';

const inter = Inter({ subsets: ['latin'] });

export const metadata = {
  title: 'MacToeic Flashcards',
  description: 'Web học từ vựng TOEIC cá nhân với flashcard',
  viewport: 'width=device-width, initial-scale=1.0, maximum-scale=5.0',
  icons: {
    icon: '/api/icon'
  }
};

export default function RootLayout({ children }) {
  return (
    <html lang="vi">
      <body className={inter.className}>
        {children}
        <AuthButton />
      </body>
    </html>
  );
}
