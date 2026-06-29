import { Route } from 'wouter';
import { LoginPage } from './pages/login';
import { DashboardPage } from './pages/dashboard';
import { CompaniesPage } from './pages/companies';
import { ParticipantsPage } from './pages/participants';
import { FinancePage } from './pages/finance';
import { TemplatesPage } from './pages/templates';
import { CampaignsPage } from './pages/campaigns';

export default function App() {
  return (
    <div className="min-h-screen">
      <Route path="/" component={LoginPage} />
      <Route path="/dashboard" component={DashboardPage} />
      <Route path="/companies" component={CompaniesPage} />
      <Route path="/participants" component={ParticipantsPage} />
      <Route path="/finance" component={FinancePage} />
      <Route path="/templates" component={TemplatesPage} />
      <Route path="/campaigns" component={CampaignsPage} />
    </div>
  );
}
