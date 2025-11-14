import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: "De Jongh's Panelbeating Centre | Digital Assistant",
  description: 'Trusted auto body repair and spray-painting in your corner.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="container">
          <header className="header">
            <div className="logo" aria-hidden>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M3 15l3-6h12l3 6" stroke="#ff7849" strokeWidth="1.6"/>
                <circle cx="7" cy="16" r="2.5" stroke="#e8eef7"/>
                <circle cx="17" cy="16" r="2.5" stroke="#e8eef7"/>
              </svg>
            </div>
            <div className="brand">
              <h1>De Jongh?s Panelbeating Centre</h1>
              <span>Family-run. Honest. Professional body repair & spray-painting.</span>
            </div>
          </header>
          {children}
        </div>
      </body>
    </html>
  );
}
