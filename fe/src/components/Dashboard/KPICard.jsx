// fe/src/components/Dashboard/KPICard.jsx
import { Card, Spinner } from 'flowbite-react';
import { HiTrendingUp, HiTrendingDown, HiMinus } from 'react-icons/hi';
import { formatCzechCurrency, formatCzechPercentage } from '../../utils/czechLocalization';

export const KPICard = ({ title, value, formattedValue, trend, trendDirection, currency, loading, icon: Icon, color = 'blue' }) => {
  const colorClasses = {
    blue: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
    green: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
    red: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
    yellow: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
    purple: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300',
  };

  const getTrendIcon = () => {
    if (!trend || trend === 0) return <HiMinus className="w-4 h-4" />;
    if (trendDirection === 'up') return <HiTrendingUp className="w-4 h-4" />;
    if (trendDirection === 'down') return <HiTrendingDown className="w-4 h-4" />;
    return <HiMinus className="w-4 h-4" />;
  };

  const getTrendColor = () => {
    if (!trend || trend === 0) return 'text-gray-500';
    if (trendDirection === 'up') return 'text-green-600 dark:text-green-400';
    if (trendDirection === 'down') return 'text-red-600 dark:text-red-400';
    return 'text-gray-500';
  };

  if (loading) {
    return (
      <Card>
        <div className="flex items-center justify-center h-32">
          <Spinner size="lg" />
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
            {title}
          </p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {formattedValue || (currency ? formatCzechCurrency(value, currency) : value?.toLocaleString('cs-CZ'))}
          </p>

          {trend !== null && trend !== undefined && (
            <div className={`flex items-center gap-1 mt-2 text-sm ${getTrendColor()}`}>
              {getTrendIcon()}
              <span>{formatCzechPercentage(Math.abs(trend), 1)}</span>
            </div>
          )}
        </div>

        {Icon && (
          <div className={`p-3 rounded-lg ${colorClasses[color] || colorClasses.blue}`}>
            <Icon className="w-6 h-6" />
          </div>
        )}
      </div>
    </Card>
  );
};
