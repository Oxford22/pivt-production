import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

export default function LandingPage() {
  const navigate = useNavigate();
  
  const stats = [
    { value: '$500B+', label: 'Annual M&A Volume' },
    { value: '6 Days', label: 'Avg Payout Delay' },
    { value: '$2.77B', label: 'Annual Wire Fraud' },
    { value: '47%', label: 'Deals with Disputes' }
  ];

  const features = [
    { icon: '📄', title: 'AI Document Ingestion', desc: 'Extract deal terms, payee data, and tax forms automatically' },
    { icon: '🛡️', title: 'Smart Compliance', desc: 'Automated KYC/AML, W-8/W-9 verification, anomaly detection' },
    { icon: '✓', title: 'Dual Verification', desc: 'Encrypted multi-party sign-off with full audit trail' },
    { icon: '⚡', title: 'Same-Day Disbursement', desc: 'Multi-rail payout execution, not weeks of waiting' }
  ];

  const expansion = [
    { phase: 'NOW', market: 'M&A Payouts', volume: '$500B' },
    { phase: 'NEXT', market: 'Class Actions', volume: '$42B' },
    { phase: 'THEN', market: 'Fund Distributions', volume: '$174B' },
    { phase: 'FUTURE', market: 'Equity Events', volume: '$900B+' }
  ];

  const handleGetStarted = () => {
    navigate("/auth");
  };

  const handleRequestDemo = () => {
    navigate("/document-ingestion?demo=true");
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white overflow-x-hidden">
      {/* Nav */}
      <nav className="fixed top-0 w-full z-50 bg-slate-950/80 backdrop-blur-md border-b border-slate-800">
        <div className="max-w-6xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate(-1)}
              className="p-2 rounded-lg hover:bg-slate-800 transition-colors"
              aria-label="Go back"
            >
              <ArrowLeft className="w-5 h-5 text-slate-400" />
            </button>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center font-bold text-sm">P</div>
              <span className="font-semibold text-xl">PIVT</span>
            </div>
          </div>
          <button 
            onClick={handleRequestDemo}
            className="px-4 py-2 bg-violet-600 hover:bg-violet-500 rounded-lg text-sm font-medium transition-all"
          >
            Request Demo
          </button>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-32 pb-20 px-6 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-violet-600/10 to-transparent pointer-events-none" />
        <div className="absolute top-20 left-1/2 -translate-x-1/2 w-96 h-96 bg-violet-600/20 rounded-full blur-3xl pointer-events-none" />
        
        <div className="max-w-4xl mx-auto text-center relative">
          <div className="inline-block px-4 py-1.5 bg-violet-500/10 border border-violet-500/20 rounded-full text-violet-400 text-sm mb-6">
            The Stripe for Complex Disbursements
          </div>
          <h1 className="text-5xl md:text-6xl font-bold mb-6 leading-tight">
            Disbursement Rails for
            <span className="bg-gradient-to-r from-violet-400 to-indigo-400 bg-clip-text text-transparent"> M&A Transactions</span>
          </h1>
          <p className="text-xl text-slate-400 mb-8 max-w-2xl mx-auto">
            AI-powered infrastructure that transforms weeks of manual payouts into same-day execution. Stop using Excel for billion-dollar deals.
          </p>
          <div className="flex gap-4 justify-center">
            <button 
              onClick={handleGetStarted}
              className="px-6 py-3 bg-violet-600 hover:bg-violet-500 rounded-lg font-medium transition-all hover:shadow-lg hover:shadow-violet-600/25"
            >
              Get Started
            </button>
            <button 
              onClick={handleRequestDemo}
              className="px-6 py-3 bg-slate-800 hover:bg-slate-700 rounded-lg font-medium transition-all border border-slate-700"
            >
              Watch Demo
            </button>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-12 px-6 border-y border-slate-800 bg-slate-900/50">
        <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8">
          {stats.map((stat, i) => (
            <div key={i} className="text-center">
              <div className="text-3xl font-bold text-violet-400 mb-1">{stat.value}</div>
              <div className="text-sm text-slate-500">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Problem */}
      <section className="py-20 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">M&A Payouts Run on 1995 Infrastructure</h2>
            <p className="text-slate-400 max-w-2xl mx-auto">Law firms validate wires manually. Paying agents reconcile with spreadsheets. Sensitive data travels via unencrypted email.</p>
          </div>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="p-6 rounded-xl bg-red-500/5 border border-red-500/20">
              <div className="text-red-400 font-semibold mb-3">❌ Before PIVT</div>
              <ul className="space-y-2 text-slate-400 text-sm">
                <li>• 6+ day average payout delays</li>
                <li>• Manual spreadsheet reconciliation</li>
                <li>• Email-based verification (fraud risk)</li>
                <li>• No audit trail or visibility</li>
              </ul>
            </div>
            <div className="p-6 rounded-xl bg-emerald-500/5 border border-emerald-500/20">
              <div className="text-emerald-400 font-semibold mb-3">✓ With PIVT</div>
              <ul className="space-y-2 text-slate-400 text-sm">
                <li>• Same-day disbursement execution</li>
                <li>• AI-automated compliance checks</li>
                <li>• Encrypted dual verification</li>
                <li>• Complete audit trail</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-6 bg-slate-900/50">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-12">One API. Full Disbursement Workflow.</h2>
          <div className="grid md:grid-cols-2 gap-6">
            {features.map((f, i) => (
              <div key={i} className="p-6 rounded-xl bg-slate-800/50 border border-slate-700 hover:border-violet-500/50 transition-all">
                <div className="text-2xl mb-3">{f.icon}</div>
                <h3 className="font-semibold text-lg mb-2">{f.title}</h3>
                <p className="text-slate-400 text-sm">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Expansion */}
      <section className="py-20 px-6">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-4">Platform, Not Point Solution</h2>
          <p className="text-slate-400 text-center mb-12 max-w-xl mx-auto">Same rails power multiple verticals. Same buyers, natural expansion.</p>
          <div className="flex flex-col md:flex-row gap-4 justify-center">
            {expansion.map((e, i) => (
              <div key={i} className="flex-1 p-5 rounded-xl bg-gradient-to-b from-slate-800 to-slate-800/50 border border-slate-700 text-center relative overflow-hidden">
                {i === 0 && <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-violet-500 to-indigo-500" />}
                <div className="text-xs text-violet-400 font-medium mb-2">{e.phase}</div>
                <div className="font-semibold mb-1">{e.market}</div>
                <div className="text-2xl font-bold text-slate-300">{e.volume}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Social Proof */}
      <section className="py-20 px-6 bg-slate-900/50 border-y border-slate-800">
        <div className="max-w-3xl mx-auto text-center">
          <div className="text-5xl mb-6">"</div>
          <p className="text-xl text-slate-300 mb-6">PIVT has been a game-changer for our M&A payout process. 50% reduction in errors, 30% increase in interest float.</p>
          <div className="text-slate-500">— CFO, Top 20 PE Firm</div>
          <div className="flex justify-center gap-8 mt-12 text-slate-600">
            <div className="text-center">
              <div className="text-2xl font-bold text-white">14</div>
              <div className="text-xs">Pilot Customers</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-white">$500M+</div>
              <div className="text-xs">Volume Processed</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-white">50%</div>
              <div className="text-xs">Error Reduction</div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-6 relative">
        <div className="absolute inset-0 bg-gradient-to-t from-violet-600/10 to-transparent pointer-events-none" />
        <div className="max-w-2xl mx-auto text-center relative">
          <h2 className="text-4xl font-bold mb-4">Ready to modernize your disbursements?</h2>
          <p className="text-slate-400 mb-8">Join the PE firms and law firms already using PIVT.</p>
          <button 
            onClick={handleRequestDemo}
            className="px-8 py-4 bg-violet-600 hover:bg-violet-500 rounded-lg font-medium text-lg transition-all hover:shadow-lg hover:shadow-violet-600/25"
          >
            Request Demo
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-6 border-t border-slate-800">
        <div className="max-w-5xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center font-bold text-xs">P</div>
            <span className="font-medium">PIVT</span>
            <span className="text-slate-600 text-sm ml-2">© 2025</span>
          </div>
          <div className="text-slate-500 text-sm">
            Payout Initiation Verification Technology
          </div>
        </div>
      </footer>
    </div>
  );
}
