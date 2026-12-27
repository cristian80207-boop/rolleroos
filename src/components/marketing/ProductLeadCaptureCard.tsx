import { FormEvent, useState } from 'react';
import { CheckCircle2, Mail } from 'lucide-react';
import { ingestLeadIntoOutbound } from '../../data/outboundSalesStore';
import { formatProductInterestLabel, LEAD_PRODUCT_OPTIONS } from '../../data/roleFeatureAccess';
import { submitPublicMarketingLead } from '../../services/governanceStore';
import { LeadProductInterest } from '../../types/governance';
import { MarketingPageId } from './LandingHeader';

interface ProductLeadCaptureCardProps {
  activePage: MarketingPageId;
  defaultEmail?: string;
}

function mapPageToProduct(page: MarketingPageId): LeadProductInterest {
  switch (page) {
    case 'davi-ecosystem':
      return 'Davi Ecosystem';
    case 'omni-flow':
      return 'OmniFlow AI Studio';
    case 'relay-studio':
      return 'Relay Studio';
    case 'rollero-os':
      return 'Rollero OS';
    case 'rollero-news':
      return 'Rollero Magazine';
    default:
      return 'Full Suite / General';
  }
}

export function ProductLeadCaptureCard({
  activePage,
  defaultEmail = '',
}: ProductLeadCaptureCardProps) {
  const defaultProduct = mapPageToProduct(activePage);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState(defaultEmail);
  const [company, setCompany] = useState('');
  const [productInterest, setProductInterest] = useState<LeadProductInterest>(defaultProduct);
  const [message, setMessage] = useState('');
  const [consentGiven, setConsentGiven] = useState(false);
  const [websiteHoneypot, setWebsiteHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sync default product whenever the user navigates between product pages
  const displayProduct = productInterest || defaultProduct;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (websiteHoneypot.trim().length > 0) {
      setSubmitted(true);
      return;
    }

    const cleanName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (cleanName.length < 2) {
      setError('Please enter your name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!consentGiven) {
      setError('Please check the box confirming you would like our team to reach out.');
      return;
    }

    setSubmitting(true);
    try {
      await submitPublicMarketingLead({
        fullName: cleanName,
        email: cleanEmail,
        company: company.trim(),
        productInterest: displayProduct,
        sourcePage: activePage,
        message: message.trim(),
        consentGiven: true,
      });
      ingestLeadIntoOutbound({
        fullName: cleanName,
        email: cleanEmail,
        company: company.trim(),
        productInterest: displayProduct,
        sourcePage: activePage,
        message: message.trim(),
      });
      setSubmitted(true);
      setFullName('');
      setCompany('');
      setMessage('');
      setConsentGiven(false);
    } catch {
      setError(
        'We could not submit your request right now. Please email customerservice@rolleroassets.com directly.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      id="request-info"
      aria-label="Optional product inquiry form"
      className="bg-slate-900 text-white border-t border-slate-800"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-3">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-blue-300">
            <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Completely Optional · Direct to Sales</span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-white">
            Want a live demo or early access for {defaultProduct === 'Full Suite / General' ? 'ROLLERO Assets' : defaultProduct}?
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Leave your contact details only if you want us to follow up. We never auto-enroll visitors,
            never sell your info, and send inquiries straight to our Sales &amp; Onboarding team in Denver.
          </p>
        </div>

        <div className="lg:col-span-7 bg-white text-slate-900 rounded-lg p-5 sm:p-6 border border-slate-200">
          {submitted ? (
            <div className="py-6 text-center space-y-3">
              <CheckCircle2 className="w-8 h-8 text-emerald-700 mx-auto" aria-hidden="true" />
              <h3 className="font-display text-base font-semibold text-slate-900">
                Thanks—your inquiry is in our sales queue.
              </h3>
              <p className="text-xs text-slate-600 max-w-md mx-auto">
                A ROLLERO Assets team member will reach out shortly about {displayProduct}.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="text-xs font-medium text-blue-700 hover:text-blue-800 underline underline-offset-2 cursor-pointer"
              >
                Send another inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Hidden spam trap */}
              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={websiteHoneypot}
                onChange={(e) => setWebsiteHoneypot(e.target.value)}
                aria-hidden="true"
                className="hidden"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="lead-name" className="block text-xs font-medium text-slate-700 mb-1">
                    Full Name
                  </label>
                  <input
                    id="lead-name"
                    type="text"
                    required
                    maxLength={120}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md focus:outline-2 focus:outline-blue-700"
                  />
                </div>
                <div>
                  <label htmlFor="lead-email" className="block text-xs font-medium text-slate-700 mb-1">
                    Work or Personal Email
                  </label>
                  <input
                    id="lead-email"
                    type="email"
                    required
                    maxLength={160}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex@company.com"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md focus:outline-2 focus:outline-blue-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="lead-company" className="block text-xs font-medium text-slate-700 mb-1">
                    Company / Organization (optional)
                  </label>
                  <input
                    id="lead-company"
                    type="text"
                    maxLength={120}
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Front Range Holdings"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md focus:outline-2 focus:outline-blue-700"
                  />
                </div>
                <div>
                  <label htmlFor="lead-product" className="block text-xs font-medium text-slate-700 mb-1">
                    Product You’re Curious About
                  </label>
                  <select
                    id="lead-product"
                    value={displayProduct}
                    onChange={(e) => setProductInterest(e.target.value as LeadProductInterest)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md focus:outline-2 focus:outline-blue-700"
                  >
                    {LEAD_PRODUCT_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {formatProductInterestLabel(opt)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="lead-message" className="block text-xs font-medium text-slate-700 mb-1">
                  What would you like to see or automate? (optional)
                </label>
                <textarea
                  id="lead-message"
                  rows={2}
                  maxLength={500}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell us about your team, workflow, or questions..."
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md focus:outline-2 focus:outline-blue-700"
                />
              </div>

              <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentGiven}
                  onChange={(e) => setConsentGiven(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-blue-700 focus:ring-blue-700"
                />
                <span>
                  I voluntarily agree for ROLLERO Assets to contact me about my inquiry.
                </span>
              </label>

              {error && (
                <p role="alert" className="text-xs text-red-700 font-medium">
                  {error}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className="text-[11px] text-slate-500">
                  No spam · Reply directly or call (720) 900-4751
                </span>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-md cursor-pointer whitespace-nowrap"
                >
                  {submitting ? 'Sending...' : 'Request Demo / Updates'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
