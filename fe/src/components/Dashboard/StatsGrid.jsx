// fe/src/components/Dashboard/StatsGrid.jsx
import {
  HiCurrencyDollar,
  HiTrendingUp,
  HiUserGroup,
  HiExclamationCircle,
  HiBriefcase,
  HiChartBar,
  HiClipboardList,
} from 'react-icons/hi';
import { KPICard } from './KPICard';
import { useRevenueMetrics, usePipelineMetrics, useFinancialMetrics } from '../../hooks/useDashboard';

export const StatsGrid = () => {
  const { data: revenue, loading: revenueLoading } = useRevenueMetrics();
  const { data: pipeline, loading: pipelineLoading } = usePipelineMetrics();
  const { data: financial, loading: financialLoading } = useFinancialMetrics();

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Revenue This Month */}
      <KPICard
        title="Tržby tento měsíc"
        value={revenue?.monthly_revenue?.value}
        formattedValue={revenue?.monthly_revenue?.formatted_value}
        trend={revenue?.monthly_revenue?.trend}
        trendDirection={revenue?.monthly_revenue?.trend_direction}
        loading={revenueLoading}
        icon={HiCurrencyDollar}
        color="green"
      />

      {/* Revenue This Quarter */}
      <KPICard
        title="Tržby čtvrtletí"
        value={revenue?.quarterly_revenue?.value}
        formattedValue={revenue?.quarterly_revenue?.formatted_value}
        trend={revenue?.quarterly_revenue?.trend}
        trendDirection={revenue?.quarterly_revenue?.trend_direction}
        loading={revenueLoading}
        icon={HiChartBar}
        color="blue"
      />

      {/* Active Leads */}
      <KPICard
        title="Aktivní leady"
        value={pipeline?.total_leads}
        loading={pipelineLoading}
        icon={HiUserGroup}
        color="purple"
      />

      {/* Overdue Invoices */}
      <KPICard
        title="Po splatnosti"
        value={financial?.overdue_invoices_value_czk}
        formattedValue={
          financial?.overdue_invoices_value_czk
            ? `${financial.overdue_invoices_value_czk.toLocaleString('cs-CZ')} Kč`
            : '0 Kč'
        }
        loading={financialLoading}
        icon={HiExclamationCircle}
        color="red"
      />

      {/* Weighted Pipeline Value */}
      <KPICard
        title="Vážená hodnota pipeline"
        value={pipeline?.weighted_pipeline_value}
        formattedValue={
          pipeline?.weighted_pipeline_value
            ? `${pipeline.weighted_pipeline_value.toLocaleString('cs-CZ')} Kč`
            : '0 Kč'
        }
        loading={pipelineLoading}
        icon={HiTrendingUp}
        color="yellow"
      />

      {/* Conversion Rate */}
      <KPICard
        title="Konverzní poměr"
        value={pipeline?.conversion_rate}
        formattedValue={
          pipeline?.conversion_rate !== null && pipeline?.conversion_rate !== undefined
            ? `${pipeline.conversion_rate.toFixed(1)}%`
            : '0%'
        }
        loading={pipelineLoading}
        icon={HiChartBar}
        color="blue"
      />

      {/* Active Deals */}
      <KPICard
        title="Aktivní obchody"
        value={pipeline?.total_deals}
        loading={pipelineLoading}
        icon={HiBriefcase}
        color="green"
      />

      {/* Accounts Receivable */}
      <KPICard
        title="Pohledávky"
        value={financial?.accounts_receivable_czk}
        formattedValue={
          financial?.accounts_receivable_czk
            ? `${financial.accounts_receivable_czk.toLocaleString('cs-CZ')} Kč`
            : '0 Kč'
        }
        loading={financialLoading}
        icon={HiClipboardList}
        color="purple"
      />
    </div>
  );
};
