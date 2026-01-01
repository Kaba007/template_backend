// fe/src/pages/DashboardPage.jsx
import { useState } from 'react';
import { Button, Card } from 'flowbite-react';
import { useNavigate } from 'react-router-dom';
import { HiChartBar, HiViewGrid, HiCog } from 'react-icons/hi';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';

// Dashboard components
import { StatsGrid } from '../components/Dashboard/StatsGrid';
import { SimpleChart } from '../components/Dashboard/SimpleChart';
import { ActivityFeed } from '../components/Dashboard/ActivityFeed';
import { QuickLinksSection } from '../components/Dashboard/QuickLinksSection';

export const DashboardPage = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState(0);

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      showToast('error', 'Chyba při odhlašování');
    }
  };

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            Vítejte, {user?.client_id}
          </p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" color="light" onClick={() => navigate('/settings')}>
            <HiCog className="mr-2 h-4 w-4" />
            Nastavení
          </Button>
          <Button size="sm" color="failure" onClick={handleLogout}>
            Odhlásit se
          </Button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200 dark:border-gray-700 mb-6">
        <nav className="flex gap-4">
          <button
            onClick={() => setActiveTab(0)}
            className={`px-4 py-2 font-medium border-b-2 transition-colors ${
              activeTab === 0
                ? 'border-blue-600 text-blue-600 dark:border-blue-500 dark:text-blue-500'
                : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            <div className="flex items-center gap-2">
              <HiViewGrid className="w-5 h-5" />
              <span>Přehled</span>
            </div>
          </button>
          <button
            onClick={() => setActiveTab(1)}
            className={`px-4 py-2 font-medium border-b-2 transition-colors ${
              activeTab === 1
                ? 'border-blue-600 text-blue-600 dark:border-blue-500 dark:text-blue-500'
                : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            <div className="flex items-center gap-2">
              <HiChartBar className="w-5 h-5" />
              <span>Analýzy</span>
            </div>
          </button>
        </nav>
      </div>

      {/* Tab Content - Přehled */}
      {activeTab === 0 && (
        <div className="space-y-6">
          {/* KPI Cards - prvních 8 */}
          <StatsGrid />

          {/* Rychlé odkazy - personalizované zkratky */}
          <QuickLinksSection />
        </div>
      )}

      {/* Tab Content - Analýzy */}
      {activeTab === 1 && (
        <div className="space-y-6">
          {/* Revenue Trends - Časové řady tržeb */}
          <Card>
            <h3 className="text-lg font-semibold mb-4">Vývoj tržeb - Časové řady</h3>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <SimpleChart
                type="revenue-trend"
                title="Tržby - měsíční pohled"
                params={{ granularity: 'month', date_range: '12m' }}
              />
              <SimpleChart
                type="revenue-trend"
                title="Tržby - týdenní pohled"
                params={{ granularity: 'week', date_range: '3m' }}
              />
            </div>
          </Card>

          {/* Pipeline & VAT Analysis */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Pipeline Funnel */}
            <SimpleChart
              type="pipeline-funnel"
              title="Pipeline Funnel"
            />

            {/* Revenue by VAT Mode */}
            <SimpleChart
              type="revenue-by-vat"
              title="Tržby podle DPH režimu"
              params={{ date_range: '1m' }}
            />
          </div>

          {/* Detailed daily view */}
          <SimpleChart
            type="revenue-trend"
            title="Tržby - denní pohled (poslední měsíc)"
            params={{ granularity: 'day', date_range: '30d' }}
          />

          {/* Activity Feed */}
          <Card>
            <h3 className="text-lg font-semibold mb-4">Poslední aktivity</h3>
            <ActivityFeed limit={15} />
          </Card>
        </div>
      )}

      {/* Quick Actions - Create new entities (always visible) */}
      {activeTab === 0 && (
        <Card className="mt-6">
          <h3 className="text-lg font-semibold mb-4">Vytvořit nový</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Button onClick={() => navigate('/leads')} color="blue" size="sm">
              + Nový lead
            </Button>
            <Button onClick={() => navigate('/deals')} color="green" size="sm">
              + Nový obchod
            </Button>
            <Button onClick={() => navigate('/invoices')} color="purple" size="sm">
              + Nová faktura
            </Button>
            <Button onClick={() => navigate('/companies')} color="gray" size="sm">
              + Nová firma
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
};
