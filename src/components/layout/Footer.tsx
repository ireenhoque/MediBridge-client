import { HeartPulse, ShieldAlert } from 'lucide-react';
import Link from 'next/link';

export function Footer() {
  return (
    <footer className="border-t bg-muted/30">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="space-y-3 md:col-span-2">
            <Link href="/" className="inline-flex items-center gap-2.5 font-semibold">
              <span className="flex size-8 items-center justify-center rounded-lg bg-teal-600 text-white">
                <HeartPulse className="size-4" />
              </span>
              <span className="text-base text-foreground">
                Medi<span className="text-teal-600">Bridge</span>
              </span>
            </Link>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
              A role-based healthcare appointment booking and telehealth coordination platform
              connecting patients with medical specialists and clinics.
            </p>
            <div className="flex items-start gap-2 rounded-lg border bg-background p-3 text-xs text-muted-foreground">
              <ShieldAlert className="mt-0.5 size-4 shrink-0 text-amber-600" />
              <span>
                Medical Disclaimer: MediBridge supports appointment scheduling and informational
                guidance. It does not provide emergency medical services or replace in-person
                clinical diagnosis.
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-foreground">Platform</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/specialists" className="hover:text-foreground">
                  Find Specialists
                </Link>
              </li>
              <li>
                <Link href="/departments" className="hover:text-foreground">
                  Departments
                </Link>
              </li>
              <li>
                <Link href="/how-it-works" className="hover:text-foreground">
                  How It Works
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-foreground">
                  About Us
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-foreground">Support & Access</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/contact" className="hover:text-foreground">
                  Contact Support
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-foreground">
                  Sign In
                </Link>
              </li>
              <li>
                <Link href="/register" className="hover:text-foreground">
                  Create Account
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t pt-6 text-xs text-muted-foreground sm:flex-row">
          <p>© 2026 MediBridge Healthcare Platform. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <a
              href="https://x.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="MediBridge on X"
              className="inline-flex items-center gap-1.5 hover:text-foreground"
            >
              <svg className="size-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
              <span>Follow updates</span>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
