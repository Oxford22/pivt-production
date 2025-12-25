import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { 
  CheckCircle, 
  Upload, 
  FileCheck, 
  Download,
  ArrowRight,
  Shield,
  Clock,
  AlertTriangle,
  Zap
} from 'lucide-react';

export default function SMBLanding() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="border-b">
        <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
          <Link to="/smb" className="text-2xl font-bold text-blue-600">PIVT</Link>
          <div className="flex gap-4">
            <Button variant="ghost" onClick={() => navigate('/smb/login')}>
              Login
            </Button>
            <Button onClick={() => navigate('/smb/signup')}>
              Start Free <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-5xl font-bold text-gray-900 mb-6">
            Stop Wire Errors<br />Before They Happen
          </h1>
          <p className="text-xl text-gray-600 mb-8">
            Upload your cap table and payout schedule.<br />
            Get verified wire instructions in 15 minutes.
          </p>
          <Button 
            size="lg" 
            className="text-lg px-8 py-6"
            onClick={() => navigate('/smb/signup')}
          >
            Start Free - No Credit Card
          </Button>
          <div className="flex justify-center gap-8 mt-8 text-sm text-gray-600">
            <span className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-500" />
              First deal free
            </span>
            <span className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-500" />
              Works with Excel & PDF
            </span>
            <span className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-500" />
              Bank-ready output
            </span>
          </div>
        </div>
      </section>

      {/* Problem Statement */}
      <section className="py-16 px-4 bg-gray-50">
        <div className="max-w-4xl mx-auto">
          <div className="bg-red-50 border border-red-200 rounded-lg p-8">
            <div className="flex items-start gap-4">
              <AlertTriangle className="h-8 w-8 text-red-500 flex-shrink-0" />
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-4">
                  Wire errors cost $400B annually
                </h2>
                <p className="text-gray-700 mb-4">
                  In M&A transactions, a single typo in a wire instruction can delay closing by days 
                  or send money to the wrong account. Manual verification takes hours and still misses errors.
                </p>
                <ul className="space-y-2 text-gray-700">
                  <li>• Name mismatches between cap table and payout schedule</li>
                  <li>• Amount variances that don't add up</li>
                  <li>• Missing or incorrect bank details</li>
                  <li>• Recipients in one document but not the other</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 px-4">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-12">How It Works</h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Upload className="h-8 w-8 text-blue-600" />
              </div>
              <h3 className="text-xl font-semibold mb-2">1. Upload Documents</h3>
              <p className="text-gray-600">
                Drop your cap table and payout schedule. Excel, PDF, or CSV - we handle it all.
              </p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <FileCheck className="h-8 w-8 text-blue-600" />
              </div>
              <h3 className="text-xl font-semibold mb-2">2. Review Issues</h3>
              <p className="text-gray-600">
                We cross-validate every recipient and surface discrepancies. Resolve with one click.
              </p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Download className="h-8 w-8 text-blue-600" />
              </div>
              <h3 className="text-xl font-semibold mb-2">3. Download Wire PDF</h3>
              <p className="text-gray-600">
                Get bank-ready wire instructions with verified details. Send to your bank with confidence.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16 px-4 bg-gray-50">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-12">Why PIVT?</h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-lg border">
              <Zap className="h-8 w-8 text-blue-600 mb-4" />
              <h3 className="text-xl font-semibold mb-2">60-Second Verification</h3>
              <p className="text-gray-600">
                AI-powered extraction and cross-validation. What used to take hours now takes a minute.
              </p>
            </div>
            <div className="bg-white p-6 rounded-lg border">
              <Shield className="h-8 w-8 text-blue-600 mb-4" />
              <h3 className="text-xl font-semibold mb-2">Catch Every Error</h3>
              <p className="text-gray-600">
                Fuzzy name matching, amount variance detection, missing recipient alerts. Nothing slips through.
              </p>
            </div>
            <div className="bg-white p-6 rounded-lg border">
              <Clock className="h-8 w-8 text-blue-600 mb-4" />
              <h3 className="text-xl font-semibold mb-2">Close Faster</h3>
              <p className="text-gray-600">
                No more last-minute scrambles. Verified wire instructions ready before closing.
              </p>
            </div>
            <div className="bg-white p-6 rounded-lg border">
              <CheckCircle className="h-8 w-8 text-blue-600 mb-4" />
              <h3 className="text-xl font-semibold mb-2">Bank-Ready Output</h3>
              <p className="text-gray-600">
                Professional PDF with all details formatted exactly how banks need them.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="py-20 px-4">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-12">Simple Pricing</h2>
          <div className="grid md:grid-cols-2 gap-8 max-w-2xl mx-auto">
            <div className="border rounded-lg p-8">
              <h3 className="text-xl font-semibold mb-2">Pay Per Deal</h3>
              <div className="text-4xl font-bold mb-4">$499<span className="text-lg text-gray-500">/deal</span></div>
              <ul className="space-y-3 mb-6">
                <li className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  First deal free
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  Unlimited recipients
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  Wire PDF download
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  Email support
                </li>
              </ul>
              <Button className="w-full" variant="outline" onClick={() => navigate('/smb/signup')}>
                Start Free
              </Button>
            </div>
            <div className="border-2 border-blue-600 rounded-lg p-8 relative">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-blue-600 text-white px-3 py-1 rounded-full text-sm">
                Best Value
              </div>
              <h3 className="text-xl font-semibold mb-2">Pro Subscription</h3>
              <div className="text-4xl font-bold mb-4">$499<span className="text-lg text-gray-500">/month</span></div>
              <ul className="space-y-3 mb-6">
                <li className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  10 deals per month
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  Unlimited recipients
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  Priority support
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  Cancel anytime
                </li>
              </ul>
              <Button className="w-full" onClick={() => navigate('/smb/signup')}>
                Start Free
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4 bg-blue-600">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            Ready to eliminate wire errors?
          </h2>
          <p className="text-blue-100 mb-8">
            Your first deal is free. No credit card required.
          </p>
          <Button 
            size="lg" 
            variant="secondary"
            className="text-lg px-8"
            onClick={() => navigate('/smb/signup')}
          >
            Get Started Free <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-4 border-t">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div className="text-gray-600">© 2024 PIVT. All rights reserved.</div>
          <div className="flex gap-6 text-gray-600">
            <a href="#" className="hover:text-gray-900">Privacy</a>
            <a href="#" className="hover:text-gray-900">Terms</a>
            <a href="#" className="hover:text-gray-900">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
