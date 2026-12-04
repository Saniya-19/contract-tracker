import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  IndianRupee,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import Logo from '../components/common/Logo';
import Button from '../components/ui/Button';

const HIGHLIGHTS = [
  {
    icon: FileText,
    title: 'Structured Contracts & Milestones',
    description:
      'Break every engagement into clear, ordered milestones with fixed budgets and due dates before work begins.',
  },
  {
    icon: ClipboardCheck,
    title: 'Deliverables & Approvals',
    description:
      'Submit files or links per revision round, request changes with clear notes, and approve completed work in one click.',
  },
  {
    icon: IndianRupee,
    title: 'Payment Tracking & Audit Trail',
    description:
      'Track paid vs. awaiting amounts in INR alongside an immutable activity log and real-time notifications.',
  },
];

export function Landing() {
  const { isAuthenticated, isLoading } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
          >
            <Logo />
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            {!isLoading && isAuthenticated ? (
              <Link to="/dashboard">
                <Button size="sm" className="sm:h-10 sm:px-4 sm:text-sm">
                  Go to Dashboard
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm" className="sm:h-10 sm:px-4 sm:text-sm">
                    Login
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm" className="sm:h-10 sm:px-4 sm:text-sm">
                    Get started
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-20 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Built for Freelancers & Clients
            </span>

            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              Contracts, milestones, deliverables, approvals, and payments in one place.
            </h1>

            <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg">
              Keep every project transparent from draft to final payout. Define scoped
              milestones, share deliverables, collect client sign-off, and record payments
              without scattered threads or spreadsheets.
            </p>

            <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
              {!isLoading && isAuthenticated ? (
                <Link to="/dashboard">
                  <Button size="lg" className="w-full sm:w-auto">
                    Open Dashboard
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </Link>
              ) : (
                <>
                  <Link to="/register">
                    <Button size="lg" className="w-full sm:w-auto">
                      Get started free
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </Link>
                  <Link to="/login">
                    <Button variant="secondary" size="lg" className="w-full sm:w-auto">
                      Log in to your account
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* Feature Highlights */}
          <div className="mt-14 grid gap-6 sm:mt-20 md:grid-cols-3">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition-shadow hover:shadow-md"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h2 className="mt-4 text-lg font-semibold text-slate-900">
                    {item.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-6">
        <div className="mx-auto max-w-7xl px-4 text-center text-xs text-slate-500 sm:px-6 lg:px-8">
          Contract Tracker — Clear milestone workflows for freelancers and clients.
        </div>
      </footer>
    </div>
  );
}

export default Landing;
