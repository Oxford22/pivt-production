import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppModeProvider } from "@/contexts/AppModeContext";
import { DealProvider } from "@/contexts/DealContext";
import { DemoProvider } from "@/contexts/DemoContext";
import { AppShell } from "@/components/shell/AppShell";
import { AppLayout } from "./components/AppLayout";
import LandingPage from "./pages/LandingPage";
import Dashboard from "./pages/Dashboard";
import Deals from "./pages/Deals";
import NewDeal from "./pages/NewDeal";
import Waterfall from "./pages/Waterfall";
import PaymentExecution from "./pages/PaymentExecution";
import Payments from "./pages/Payments";
import PaymentAnalytics from "./pages/PaymentAnalytics";
import KYC from "./pages/KYC";
import DealKYC from "./pages/DealKYC";
import Liquidity from "./pages/Liquidity";
import Audit from "./pages/Audit";
import Messages from "./pages/Messages";
import Newton from "./pages/Newton";
import Agents from "./pages/Agents";
import AgentBuilder from "./pages/AgentBuilder";
import SetupDemo from "./pages/SetupDemo";
import KYCOnboarding from "./pages/KYCOnboarding";
import RecipientDashboard from "./pages/RecipientDashboard";
import DocumentIngestion from "./pages/DocumentIngestion";
import Disbursement from "./pages/Disbursement";
import CommandCenter from "./pages/CommandCenter";
import Auth from "./pages/Auth";
import AuthCallback from "./pages/AuthCallback";
import ForgotPassword from "./pages/ForgotPassword";
import InviteAccept from "./pages/InviteAccept";
import DealDetail from "./pages/DealDetail";
import NotFound from "./pages/NotFound";
import { ClosingOS } from "./pages/ClosingOS";
import { ClosingOSDealView } from "./pages/ClosingOSDealView";
import DealIntelligence from "./pages/DealIntelligence";
import Ontology from "./pages/Ontology";
import ExtractionResults from "./pages/ExtractionResults";
import ClosingCenter from "./pages/ClosingCenter";
import Portfolio from "./pages/Portfolio";
import LPReports from "./pages/LPReports";
import OperationsDashboard from "./pages/OperationsDashboard";
import TreasuryOrchestration from "./pages/TreasuryOrchestration";
import PlaceholderPage from "./pages/PlaceholderPage";
import TrialSignup from "./pages/trial/TrialSignup";
import TrialWizard from "./pages/trial/TrialWizard";
import TrialDemo from "./pages/trial/TrialDemo";
import { LiveDemo } from "./pages/demo/LiveDemo";
import { DemoDashboard } from "./pages/DemoDashboard";
import { Integrations } from "./pages/Integrations";
import { ComplianceAudit } from "./pages/ComplianceAudit";
import DemoLiveRealtime from "./pages/DemoLive";
import Demo from "./pages/Demo";
import PlatformDashboard from "./pages/PlatformDashboard";
import DealManagement from "./pages/DealManagement";
import CreditDashboard from "./pages/credit/CreditDashboard";
import CreditFacilities from "./pages/credit/CreditFacilities";
import CreditFacilityDetail from "./pages/credit/CreditFacilityDetail";
import CovenantMonitoring from "./pages/credit/CovenantMonitoring";
import LPPortal from "./pages/treasury/LPPortal";
import TreasuryDashboard from "./pages/treasury/TreasuryDashboard";
import CreditImportWizard from "./pages/credit/import/CreditImportWizard";
import TreasuryImportWizard from "./pages/treasury/import/TreasuryImportWizard";
import CreditAnalytics from "./pages/credit/analytics/CreditAnalytics";
import TreasuryAnalytics from "./pages/treasury/analytics/TreasuryAnalytics";
import AlertCenter from "./pages/AlertCenter";
import Reports from "./pages/Reports";
import CompanyXRay from "./pages/CompanyXRay";
import InsightsBuilder from "./pages/InsightsBuilder";
import StatusPage from "./pages/StatusPage";
import { SMBLanding, SMBDashboard, SMBDealDetail, SMBAuth } from "./pages/smb";

// Admin components (now integrated in AppShell)
import {
  AdminDashboard,
  AdminIntegrations,
  AdminAPIKeys,
  AdminWebhooks,
  AdminLogs,
  AdminSettings,
} from "./pages/admin";

const queryClient = new QueryClient();

const App = () => (
  <ThemeProvider attribute="class" defaultTheme="dark">
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AppModeProvider>
          <DealProvider>
            <DemoProvider>
              <Toaster />
          <Sonner />
          <BrowserRouter>
            <Routes>
              {/* Landing/Marketing page */}
              <Route path="/landing" element={<LandingPage />} />
              
              {/* Auth & onboarding */}
              <Route path="/auth" element={<Auth />} />
              <Route path="/auth/callback" element={<AuthCallback />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/invite/:token" element={<InviteAccept />} />
              <Route path="/setup" element={<SetupDemo />} />
              <Route path="/kyc-onboarding" element={<KYCOnboarding />} />
              <Route path="/recipient" element={<RecipientDashboard />} />
              
              {/* Trial routes */}
              <Route path="/trial" element={<TrialSignup />} />
              <Route path="/trial/new" element={<TrialWizard />} />
              <Route path="/trial/demo" element={<TrialDemo />} />
              
              {/* SMB Edition */}
              <Route path="/smb" element={<SMBLanding />} />
              <Route path="/smb/login" element={<SMBAuth mode="login" />} />
              <Route path="/smb/signup" element={<SMBAuth mode="signup" />} />
              <Route path="/smb/dashboard" element={<SMBDashboard />} />
              <Route path="/smb/deal/:dealId" element={<SMBDealDetail />} />
              
              {/* Live Demo */}
              <Route path="/demo" element={<Demo />} />
              <Route path="/demo/live" element={<LiveDemo />} />
              <Route path="/demo/dashboard" element={<DemoDashboard />} />
              <Route path="/demo/integrations" element={<Integrations />} />
              <Route path="/demo/realtime" element={<DemoLiveRealtime />} />
              <Route path="/demo/audit" element={<ComplianceAudit />} />
              
              {/* Platform Dashboard */}
              <Route path="/platform" element={<PlatformDashboard />} />
              
              {/* Newton (standalone) */}
              <Route path="/newton" element={<Newton />} />
              
              {/* Document flows (standalone) */}
              <Route path="/new-deal" element={<NewDeal />} />
              <Route path="/document-upload" element={<Navigate to="/new-deal" replace />} />
              <Route path="/agent-builder" element={<AgentBuilder />} />
              <Route path="/deal-intelligence" element={<DealIntelligence />} />
              <Route path="/ontology" element={<Ontology />} />
              <Route path="/ontology-graph" element={<Ontology />} />
              <Route path="/extraction-results" element={<ExtractionResults />} />
              <Route path="/deal-intelligence/:dealId" element={<DealIntelligence />} />
              <Route path="/company-xray" element={<CompanyXRay />} />
              <Route path="/company-xray/:fundId" element={<CompanyXRay />} />
              <Route path="/insights-builder" element={<InsightsBuilder />} />
              <Route path="/status" element={<StatusPage />} />
              <Route path="/command" element={<CommandCenter />} />
              <Route path="/command/:dealId" element={<CommandCenter />} />
              <Route path="/closing/:dealId" element={<ClosingCenter />} />
              <Route path="/disbursement" element={<Disbursement />} />
              
              {/* Closing OS routes */}
              <Route path="/closing-os" element={<ClosingOS />} />
              <Route path="/closing-os/:dealId" element={<ClosingOSDealView />} />
              <Route path="/closing-os/:dealId/:tab" element={<ClosingOSDealView />} />
              
              {/* Redirects for old routes */}
              <Route path="/lineage" element={<Navigate to="/deal-intelligence" replace />} />
              <Route path="/lineage/:dealId" element={<Navigate to="/deal-intelligence" replace />} />
              <Route path="/ontology" element={<Navigate to="/deal-intelligence" replace />} />
              <Route path="/ontology/:dealId" element={<Navigate to="/deal-intelligence" replace />} />
              <Route path="/palantir" element={<Navigate to="/deal-intelligence" replace />} />
              
              {/* Main app with new shell - ALL MODULE ROUTES */}
              <Route element={<AppShell />}>
                {/* M&A Module */}
                <Route path="/" element={<Dashboard />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/deals" element={<Deals />} />
                <Route path="/deals/:id" element={<DealDetail />} />
                <Route path="/deal-management" element={<DealManagement module="manda" />} />
                <Route path="/waterfall" element={<Waterfall />} />
                <Route path="/payment-execution" element={<PaymentExecution />} />
                <Route path="/payments" element={<Payments />} />
                <Route path="/payment-analytics" element={<PaymentAnalytics />} />
                <Route path="/kyc" element={<KYC />} />
                <Route path="/deals/:dealId/kyc" element={<DealKYC />} />
                <Route path="/liquidity" element={<Liquidity />} />
                <Route path="/audit" element={<Audit />} />
                <Route path="/messages" element={<Messages />} />
                <Route path="/document-ingestion" element={<DocumentIngestion />} />
                <Route path="/document-ingestion/:dealId" element={<DocumentIngestion />} />
                <Route path="/agents" element={<Agents />} />
                <Route path="/portfolio" element={<Portfolio />} />
                <Route path="/lp-reports" element={<LPReports />} />
                
                {/* Credit Module - Private Credit */}
                <Route path="/credit/dashboard" element={<CreditDashboard />} />
                <Route path="/credit/facilities" element={<CreditFacilities />} />
                <Route path="/credit/facility/:facilityId" element={<CreditFacilityDetail />} />
                <Route path="/credit/covenants" element={<CovenantMonitoring />} />
                <Route path="/credit/deal-management" element={<DealManagement module="credit" />} />
                <Route path="/credit/import" element={<CreditImportWizard />} />
                <Route path="/credit/analytics" element={<CreditAnalytics />} />
                
                {/* Treasury Module */}
                <Route path="/treasury/dashboard" element={<TreasuryDashboard />} />
                <Route path="/treasury/lp-portal" element={<LPPortal />} />
                <Route path="/treasury/lp-portal/:lpId" element={<LPPortal />} />
                <Route path="/treasury/deal-management" element={<DealManagement module="treasury" />} />
                <Route path="/treasury/import" element={<TreasuryImportWizard />} />
                <Route path="/treasury/analytics" element={<TreasuryAnalytics />} />
                
                {/* Operations */}
                <Route path="/operations" element={<OperationsDashboard />} />
                <Route path="/operations/treasury" element={<TreasuryOrchestration />} />
                <Route path="/operations/treasury/calls" element={<TreasuryOrchestration />} />
                <Route path="/operations/treasury/distributions" element={<PlaceholderPage title="Distributions" />} />
                <Route path="/operations/treasury/sublines" element={<PlaceholderPage title="Sub-Line Manager" />} />
                
                {/* Platform-wide */}
                <Route path="/alerts" element={<AlertCenter />} />
                <Route path="/reports" element={<Reports />} />
                
                {/* Admin Module - now inside AppShell like other modules */}
                <Route path="/admin" element={<AdminDashboard />} />
                <Route path="/admin/integrations" element={<AdminIntegrations />} />
                <Route path="/admin/api-keys" element={<AdminAPIKeys />} />
                <Route path="/admin/webhooks" element={<AdminWebhooks />} />
                <Route path="/admin/logs" element={<AdminLogs />} />
                <Route path="/admin/settings" element={<AdminSettings />} />
                
                {/* Legacy redirects */}
                <Route path="/settings" element={<Navigate to="/admin/settings" replace />} />
                <Route path="/integrations" element={<Navigate to="/admin/integrations" replace />} />
              </Route>
              
              <Route path="*" element={<NotFound />} />
            </Routes>
            </BrowserRouter>
            </DemoProvider>
          </DealProvider>
        </AppModeProvider>
      </TooltipProvider>
    </QueryClientProvider>
  </ThemeProvider>
);

export default App;
