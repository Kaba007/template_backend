// fe/src/components/Dashboard/SimpleChart.jsx
import { Card, Spinner } from 'flowbite-react';
import { useChartData } from '../../hooks/useDashboard';
import { EmptyState } from '../Shared/EmptyState';
import { formatCzechNumber, getVATModeLabel, getCzechMonthNameShort } from '../../utils/czechLocalization';

/**
 * Simple chart component using CSS bars (no chart library dependency)
 * For production, consider using recharts, chart.js, or similar
 */
export const SimpleChart = ({ type, title, params = {} }) => {
  const { data, loading, error } = useChartData(type, params);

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
      <h3 className="text-lg font-semibold mb-4">{title || data.title}</h3>

      {/* Simple bar chart */}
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
                  style={{ width: `${(point.value / maxValue) * 100}%` }}
                ></div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Simple pie chart (as list) */}
      {data.chart_type === 'pie' && (
        <div className="space-y-2">
          {data.data.map((point, index) => {
            const percentage = maxValue > 0 ? ((point.value / maxValue) * 100).toFixed(1) : 0;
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
