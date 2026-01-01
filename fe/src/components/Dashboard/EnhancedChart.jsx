// fe/src/components/Dashboard/EnhancedChart.jsx
import { useState } from 'react';
import { Card, Button, ButtonGroup, Spinner } from 'flowbite-react';
import { HiCalendar } from 'react-icons/hi';
import { useChartData } from '../../hooks/useDashboard';
import { EmptyState } from '../Shared/EmptyState';
import { formatCzechNumber, getVATModeLabel } from '../../utils/czechLocalization';

/**
 * Enhanced chart component with date range controls
 */
export const EnhancedChart = ({ type, title, defaultGranularity = 'month', defaultDateRange = '12m' }) => {
  const [granularity, setGranularity] = useState(defaultGranularity);
  const [dateRange, setDateRange] = useState(defaultDateRange);

  const params = { granularity, date_range: dateRange };
  const { data, loading, error } = useChartData(type, params);

  const dateRangeOptions = [
    { value: '7d', label: '7d' },
    { value: '30d', label: '30d' },
    { value: '1m', label: '1M' },
    { value: '3m', label: '3M' },
    { value: '6m', label: '6M' },
    { value: '1y', label: '1R' },
    { value: '12m', label: '12M' },
  ];

  const granularityOptions = [
    { value: 'day', label: 'Den' },
    { value: 'week', label: 'Týden' },
    { value: 'month', label: 'Měsíc' },
    { value: 'quarter', label: 'Čtvrtletí' },
    { value: 'year', label: 'Rok' },
  ];

  if (loading) {
    return (
      <Card>
        <div className="flex items-center justify-center h-64">
          <Spinner size="lg" />
        </div>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <EmptyState message="Nelze načíst graf" description={error} />
      </Card>
    );
  }

  if (!data || !data.data || data.data.length === 0) {
    return (
      <Card>
        <h3 className="text-lg font-semibold mb-4">{title || data?.title}</h3>
        <EmptyState message="Žádná data" description="Pro tento graf nejsou k dispozici žádná data" />
      </Card>
    );
  }

  const maxValue = Math.max(...data.data.map(d => d.value || 0));

  return (
    <Card>
      {/* Header with controls */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">{title || data.title}</h3>

        <div className="flex items-center gap-2">
          {/* Granularity selector (only for time-series charts) */}
          {(data.chart_type === 'line' || data.chart_type === 'bar') && type === 'revenue-trend' && (
            <ButtonGroup>
              {granularityOptions.map((option) => (
                <Button
                  key={option.value}
                  size="xs"
                  color={granularity === option.value ? 'blue' : 'gray'}
                  onClick={() => setGranularity(option.value)}
                >
                  {option.label}
                </Button>
              ))}
            </ButtonGroup>
          )}

          {/* Date range selector */}
          {type !== 'pipeline-funnel' && (
            <ButtonGroup>
              {dateRangeOptions.map((option) => (
                <Button
                  key={option.value}
                  size="xs"
                  color={dateRange === option.value ? 'blue' : 'gray'}
                  onClick={() => setDateRange(option.value)}
                >
                  {option.label}
                </Button>
              ))}
            </ButtonGroup>
          )}
        </div>
      </div>

      {/* Chart rendering */}
      {(data.chart_type === 'bar' || data.chart_type === 'line') && (
        <div className="space-y-3">
          {data.data.map((point, index) => (
            <div key={index} className="space-y-1">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400 truncate max-w-[150px]">
                  {point.label || point.period}
                </span>
                <span className="font-medium text-gray-900 dark:text-white">
                  {formatCzechNumber(point.value)}
                  {data.currency && ` ${data.currency}`}
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2.5 dark:bg-gray-700">
                <div
                  className="bg-blue-600 h-2.5 rounded-full transition-all duration-300"
                  style={{ width: `${maxValue > 0 ? (point.value / maxValue) * 100 : 0}%` }}
                ></div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pie chart */}
      {data.chart_type === 'pie' && (
        <div className="space-y-2">
          {data.data.map((point, index) => {
            const total = data.data.reduce((sum, p) => sum + (p.value || 0), 0);
            const percentage = total > 0 ? ((point.value / total) * 100).toFixed(1) : 0;
            const colors = [
              'bg-blue-500',
              'bg-green-500',
              'bg-yellow-500',
              'bg-red-500',
              'bg-purple-500',
              'bg-pink-500',
            ];
            const color = colors[index % colors.length];

            return (
              <div key={index} className="flex items-center gap-3">
                <div className={`w-4 h-4 rounded-full ${color}`}></div>
                <div className="flex-1 flex items-center justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    {getVATModeLabel(point.label) || point.label || point.period}
                  </span>
                  <span className="text-sm font-medium text-gray-900 dark:text-white">
                    {formatCzechNumber(point.value)}
                    {data.currency && ` ${data.currency}`}
                    <span className="text-gray-500 ml-2">({percentage.replace('.', ',')} %)</span>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Axis labels */}
      {(data.x_axis_label || data.y_axis_label) && (
        <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between text-xs text-gray-500">
            {data.x_axis_label && <span>{data.x_axis_label}</span>}
            {data.y_axis_label && <span>{data.y_axis_label}</span>}
          </div>
        </div>
      )}
    </Card>
  );
};
