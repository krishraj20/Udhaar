import { Link } from 'react-router-dom';
import Button from '../components/Button';
import StampBadge from '../components/StampBadge';

/**
 * 404 Lost Ticket page in stamp-ticket aesthetic.
 */
export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center py-12 px-4">
      <div className="relative max-w-md w-full bg-white border-2 border-ink rounded-3xl p-8 shadow-sticker text-center select-none overflow-hidden">
        {/* Scallop-style perforation accents */}
        <div className="absolute top-0 inset-x-0 h-2 bg-[radial-gradient(circle,transparent_4px,#26301F_4px)] [background-size:12px_12px] opacity-20" />

        {/* Rubber stamp header */}
        <div className="inline-block mb-4">
          <div className="px-4 py-1 border-2 border-danger text-danger font-heading font-black text-xs tracking-widest uppercase rotate-[-6deg] bg-danger/5 shadow-xs">
            ★ UNREGISTERED TICKET ★
          </div>
        </div>

        {/* Big 404 Heading */}
        <h1 className="font-heading text-6xl font-black text-ink tracking-tight mb-2">
          404
        </h1>

        <div className="mb-4">
          <StampBadge status="overdue">
            ROUTE NOT FOUND
          </StampBadge>
        </div>

        <p className="font-body text-ink/75 text-sm mb-6 leading-relaxed max-w-xs mx-auto">
          The page or record you are looking for has either expired, been relocated, or never existed in the ledger.
        </p>

        {/* Return Button */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link to="/dashboard">
            <Button variant="primary" size="md">
              Return to Dashboard
            </Button>
          </Link>
          <Link to="/">
            <Button variant="secondary" size="md">
              Home
            </Button>
          </Link>
        </div>

        {/* Bottom receipt footer */}
        <div className="mt-8 pt-4 border-t border-dashed border-ink/20 text-[10px] text-ink/50 uppercase tracking-widest font-mono">
          Ref: ERR_404_VOID • VendorLoan Tracker
        </div>
      </div>
    </div>
  );
}

