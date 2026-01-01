// fe/src/components/Dashboard/DashboardWidget.jsx
import { useState } from 'react';
import { Card, Button, Spinner } from 'flowbite-react';
import { HiX, HiCog } from 'react-icons/hi';
import { KPICard } from './KPICard';
import { SimpleChart } from './SimpleChart';
import { EnhancedChart } from './EnhancedChart';
import { ActivityFeed } from './ActivityFeed';
import { WidgetConfigModal } from './WidgetConfigModal';
import { useRevenueMetrics, usePipelineMetrics, useFinancialMetrics, useChartData, useActivityFeed } from '../../hooks/useDashboard';
import { formatCzechNumber, formatCzechPercentage, formatCzechDays } from '../../utils/czechLocalization';

/**
 * Universal dashboard widget wrapper
 * Renders different widget types based on config
 */
export const DashboardWidget = ({ widget, onRemove, onUpdate, editMode = false }) => {
  const { id, type, config } = widget;
  const [showConfigModal, setShowConfigModal] = useState(false);

  // Render based on widget type
  const renderWidget = () => {
    switch (type) {
      case 'kpi_card':
        return <KPIWidget config={config} />;

      case 'chart':
        return <ChartWidget config={config} />;

      case 'activity_feed':
        return <ActivityFeedWidget config={config} />;

      case 'quick_links':
        return <QuickLinksWidget config={config} />;

      default:
        return (
          <Card>
            <p className="text-gray-500">Unknown widget type: {type}</p>
          </Card>
        );
    }
  };

  const handleSaveConfig = (updatedWidget) => {
    if (onUpdate) {
      onUpdate(updatedWidget);
    }
  };

  return (
    <div className="h-full relative group">
      {renderWidget()}

      {/* Edit buttons in edit mode */}
      {editMode && (
        <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-10">
          <Button
            size="xs"
            color="light"
            onClick={() => setShowConfigModal(true)}
          >
            <HiCog className="h-3 w-3" />
          </Button>
          {onRemove && (
            <Button
              size="xs"
              color="failure"
              onClick={() => onRemove(id)}
            >
              <HiX className="h-3 w-3" />
            </Button>
          )}
        </div>
      )}

      {/* Widget Config Modal */}
      <WidgetConfigModal
        widget={widget}
        open={showConfigModal}
        onClose={() => setShowConfigModal(false)}
        onSave={handleSaveConfig}
      />
    </div>
  );
};

/**
 * KPI Card Widget - displays a single metric
 */
const KPIWidget = ({ config }) => {
  const { metric, title, currency = 'CZK', show_trend = true } = config;

  // Always call hooks at top level
  const { data: revenue, loading: revenueLoading } = useRevenueMetrics();
  const { data: pipeline, loading: pipelineLoading } = usePipelineMetrics();
  const { data: financial, loading: financialLoading } = useFinancialMetrics();

  // Map metric names to data sources
  const getMetricData = () => {

    if (metric === 'monthly_revenue') {
      return {
        value: revenue?.monthly_revenue?.value,
        formattedValue: revenue?.monthly_revenue?.formatted_value,
        trend: show_trend ? revenue?.monthly_revenue?.trend : null,
        trendDirection: revenue?.monthly_revenue?.trend_direction,
        loading: revenueLoading,
      };
    }

    if (metric === 'quarterly_revenue') {
      return {
        value: revenue?.quarterly_revenue?.value,
        formattedValue: revenue?.quarterly_revenue?.formatted_value,
        trend: show_trend ? revenue?.quarterly_revenue?.trend : null,
        trendDirection: revenue?.quarterly_revenue?.trend_direction,
        loading: revenueLoading,
      };
    }

    if (metric === 'yearly_revenue') {
      return {
        value: revenue?.yearly_revenue?.value,
        formattedValue: revenue?.yearly_revenue?.formatted_value,
        trend: show_trend ? revenue?.yearly_revenue?.trend : null,
        trendDirection: revenue?.yearly_revenue?.trend_direction,
        loading: revenueLoading,
      };
    }

    if (metric === 'total_leads') {
      return {
        value: pipeline?.total_leads,
        loading: pipelineLoading,
      };
    }

    if (metric === 'total_deals') {
      return {
        value: pipeline?.total_deals,
        loading: pipelineLoading,
      };
    }

    if (metric === 'conversion_rate') {
      const value = pipeline?.conversion_rate;
      return {
        value: value,
        formattedValue: value !== null && value !== undefined
          ? formatCzechPercentage(value, 1)
          : '0 %',
        loading: pipelineLoading,
      };
    }

    if (metric === 'weighted_pipeline') {
      return {
        value: pipeline?.weighted_pipeline_value,
        formattedValue: pipeline?.weighted_pipeline_value ? `${formatCzechNumber(pipeline.weighted_pipeline_value)} Kč` : '0 Kč',
        loading: pipelineLoading,
      };
    }

    if (metric === 'accounts_receivable') {
      return {
        value: financial?.accounts_receivable_czk,
        formattedValue: financial?.accounts_receivable_czk ? `${formatCzechNumber(financial.accounts_receivable_czk)} Kč` : '0 Kč',
        loading: financialLoading,
      };
    }

    if (metric === 'overdue_invoices') {
      return {
        value: financial?.overdue_invoices_value_czk,
        formattedValue: financial?.overdue_invoices_value_czk ? `${formatCzechNumber(financial.overdue_invoices_value_czk)} Kč` : '0 Kč',
        loading: financialLoading,
      };
    }

    if (metric === 'dso') {
      const value = financial?.days_sales_outstanding;
      return {
        value: value,
        formattedValue: value !== null && value !== undefined
          ? formatCzechDays(value)
          : '0 dní',
        loading: financialLoading,
      };
    }

    if (metric === 'collection_rate') {
      const value = financial?.payment_collection_rate;
      return {
        value: value,
        formattedValue: value !== null && value !== undefined
          ? formatCzechPercentage(value, 1)
          : '0 %',
        loading: financialLoading,
      };
    }

    return { value: 0, loading: false };
  };

  const metricData = getMetricData();

  return (
    <KPICard
      title={title || metric}
      value={metricData.value}
      formattedValue={metricData.formattedValue}
      trend={metricData.trend}
      trendDirection={metricData.trendDirection}
      loading={metricData.loading}
      currency={currency}
      color={config.color || 'blue'}
      icon={config.icon}
    />
  );
};

/**
 * Chart Widget
 */
const ChartWidget = ({ config }) => {
  const { data_source, title, granularity = 'month', date_range = '12m', limit } = config;

  // Map data_source to chart types
  const chartTypeMap = {
    'revenue_trend': 'revenue-trend',
    'pipeline_funnel': 'pipeline-funnel',
    'revenue_by_vat': 'revenue-by-vat',
  };

  const chartType = chartTypeMap[data_source] || data_source;

  // Use EnhancedChart for better interactivity
  return (
    <EnhancedChart
      type={chartType}
      title={title}
      defaultGranularity={granularity}
      defaultDateRange={date_range}
    />
  );
};

/**
 * Activity Feed Widget
 */
const ActivityFeedWidget = ({ config }) => {
  const { limit = 10 } = config;

  return (
    <Card>
      <h3 className="text-lg font-semibold mb-4">{config.title || 'Poslední aktivity'}</h3>
      <ActivityFeed limit={limit} />
    </Card>
  );
};

/**
 * Quick Links Widget
 */
const QuickLinksWidget = ({ config }) => {
  const { links = [] } = config;

  return (
    <Card>
      <h3 className="text-lg font-semibold mb-4">{config.title || 'Rychlé odkazy'}</h3>
      <div className="grid grid-cols-2 gap-2">
        {links.map((link, index) => (
          <Button
            key={index}
            size="sm"
            color={link.color || 'blue'}
            onClick={() => window.location.href = link.url}
          >
            {link.label}
          </Button>
        ))}
      </div>
    </Card>
  );
};
