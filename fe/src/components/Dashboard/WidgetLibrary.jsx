// fe/src/components/Dashboard/WidgetLibrary.jsx
import { Modal, ModalHeader, ModalBody, Button, Card } from 'flowbite-react';
import {
  HiCurrencyDollar,
  HiChartBar,
  HiTrendingUp,
  HiUserGroup,
  HiBriefcase,
  HiExclamationCircle,
  HiClipboardList,
  HiClock,
  HiLightningBolt,
  HiViewGrid,
} from 'react-icons/hi';

/**
 * Widget library - catalog of available widgets to add
 */
export const WidgetLibrary = ({ open, onClose, onAddWidget }) => {

  const widgetCatalog = [
    // KPI Cards
    {
      id: 'monthly_revenue',
      type: 'kpi_card',
      name: 'Tržby tento měsíc',
      description: 'Měsíční tržby s trendem',
      icon: HiCurrencyDollar,
      color: 'green',
      config: {
        metric: 'monthly_revenue',
        title: 'Tržby tento měsíc',
        show_trend: true,
        color: 'green',
      },
      defaultPosition: { w: 3, h: 1 },
    },
    {
      id: 'quarterly_revenue',
      type: 'kpi_card',
      name: 'Tržby čtvrtletí',
      description: 'Čtvrtletní tržby s trendem',
      icon: HiChartBar,
      color: 'blue',
      config: {
        metric: 'quarterly_revenue',
        title: 'Tržby čtvrtletí',
        show_trend: true,
        color: 'blue',
      },
      defaultPosition: { w: 3, h: 1 },
    },
    {
      id: 'yearly_revenue',
      type: 'kpi_card',
      name: 'Tržby tento rok',
      description: 'Roční tržby s trendem',
      icon: HiChartBar,
      color: 'purple',
      config: {
        metric: 'yearly_revenue',
        title: 'Tržby tento rok',
        show_trend: true,
        color: 'purple',
      },
      defaultPosition: { w: 3, h: 1 },
    },
    {
      id: 'total_leads',
      type: 'kpi_card',
      name: 'Aktivní leady',
      description: 'Počet aktivních leadů',
      icon: HiUserGroup,
      color: 'purple',
      config: {
        metric: 'total_leads',
        title: 'Aktivní leady',
        color: 'purple',
      },
      defaultPosition: { w: 3, h: 1 },
    },
    {
      id: 'total_deals',
      type: 'kpi_card',
      name: 'Aktivní obchody',
      description: 'Počet aktivních obchodů',
      icon: HiBriefcase,
      color: 'green',
      config: {
        metric: 'total_deals',
        title: 'Aktivní obchody',
        color: 'green',
      },
      defaultPosition: { w: 3, h: 1 },
    },
    {
      id: 'conversion_rate',
      type: 'kpi_card',
      name: 'Konverzní poměr',
      description: 'Lead → Deal konverze (%)',
      icon: HiChartBar,
      color: 'blue',
      config: {
        metric: 'conversion_rate',
        title: 'Konverzní poměr',
        color: 'blue',
      },
      defaultPosition: { w: 3, h: 1 },
    },
    {
      id: 'weighted_pipeline',
      type: 'kpi_card',
      name: 'Vážená hodnota pipeline',
      description: 'Hodnota pipeline vážená pravděpodobností',
      icon: HiTrendingUp,
      color: 'yellow',
      config: {
        metric: 'weighted_pipeline',
        title: 'Vážená hodnota pipeline',
        color: 'yellow',
      },
      defaultPosition: { w: 3, h: 1 },
    },
    {
      id: 'accounts_receivable',
      type: 'kpi_card',
      name: 'Pohledávky',
      description: 'Celkové pohledávky (AR)',
      icon: HiClipboardList,
      color: 'purple',
      config: {
        metric: 'accounts_receivable',
        title: 'Pohledávky',
        color: 'purple',
      },
      defaultPosition: { w: 3, h: 1 },
    },
    {
      id: 'overdue_invoices',
      type: 'kpi_card',
      name: 'Po splatnosti',
      description: 'Hodnota faktur po splatnosti',
      icon: HiExclamationCircle,
      color: 'red',
      config: {
        metric: 'overdue_invoices',
        title: 'Po splatnosti',
        color: 'red',
      },
      defaultPosition: { w: 3, h: 1 },
    },
    {
      id: 'dso',
      type: 'kpi_card',
      name: 'DSO (Days Sales Outstanding)',
      description: 'Průměrná doba inkasa',
      icon: HiClock,
      color: 'yellow',
      config: {
        metric: 'dso',
        title: 'DSO',
        color: 'yellow',
      },
      defaultPosition: { w: 3, h: 1 },
    },
    {
      id: 'collection_rate',
      type: 'kpi_card',
      name: 'Míra inkasa',
      description: 'Procento zaplacených faktur',
      icon: HiChartBar,
      color: 'green',
      config: {
        metric: 'collection_rate',
        title: 'Míra inkasa',
        color: 'green',
      },
      defaultPosition: { w: 3, h: 1 },
    },

    // Charts
    {
      id: 'revenue_trend_monthly',
      type: 'chart',
      name: 'Vývoj tržeb - měsíčně',
      description: 'Časový vývoj tržeb po měsících',
      icon: HiChartBar,
      color: 'blue',
      config: {
        data_source: 'revenue_trend',
        title: 'Vývoj tržeb - měsíční pohled',
        granularity: 'month',
        date_range: '12m',
      },
      defaultPosition: { w: 6, h: 2 },
    },
    {
      id: 'revenue_trend_weekly',
      type: 'chart',
      name: 'Vývoj tržeb - týdně',
      description: 'Časový vývoj tržeb po týdnech',
      icon: HiChartBar,
      color: 'blue',
      config: {
        data_source: 'revenue_trend',
        title: 'Vývoj tržeb - týdenní pohled',
        granularity: 'week',
        date_range: '3m',
      },
      defaultPosition: { w: 6, h: 2 },
    },
    {
      id: 'revenue_trend_daily',
      type: 'chart',
      name: 'Vývoj tržeb - denně',
      description: 'Denní tržby za poslední měsíc',
      icon: HiChartBar,
      color: 'blue',
      config: {
        data_source: 'revenue_trend',
        title: 'Vývoj tržeb - denní pohled',
        granularity: 'day',
        date_range: '30d',
      },
      defaultPosition: { w: 12, h: 2 },
    },
    {
      id: 'pipeline_funnel',
      type: 'chart',
      name: 'Pipeline Funnel',
      description: 'Prodejní nálevka',
      icon: HiViewGrid,
      color: 'purple',
      config: {
        data_source: 'pipeline_funnel',
        title: 'Pipeline Funnel',
      },
      defaultPosition: { w: 6, h: 2 },
    },
    {
      id: 'revenue_by_vat',
      type: 'chart',
      name: 'Tržby podle DPH',
      description: 'Rozdělení tržeb podle DPH režimu',
      icon: HiChartBar,
      color: 'green',
      config: {
        data_source: 'revenue_by_vat',
        title: 'Tržby podle DPH režimu',
        date_range: '1m',
      },
      defaultPosition: { w: 6, h: 2 },
    },

    // Activity Feed
    {
      id: 'activity_feed',
      type: 'activity_feed',
      name: 'Poslední aktivity',
      description: 'Seznam posledních aktivit',
      icon: HiLightningBolt,
      color: 'blue',
      config: {
        title: 'Poslední aktivity',
        limit: 10,
      },
      defaultPosition: { w: 12, h: 2 },
    },
  ];

  const handleAddWidget = (widgetTemplate) => {
    const newWidget = {
      id: `${widgetTemplate.id}_${Date.now()}`, // Unique ID
      type: widgetTemplate.type,
      position: {
        x: 0,
        y: 0,
        ...widgetTemplate.defaultPosition,
      },
      config: widgetTemplate.config,
    };

    onAddWidget(newWidget);
    onClose();
  };

  return (
    <Modal show={open} onClose={onClose} size="6xl">
      <ModalHeader>Přidat widget</ModalHeader>
      <ModalBody>
        <div className="space-y-6">
          {/* KPI Cards */}
          <div>
            <h3 className="text-lg font-semibold mb-3">KPI Karty</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {widgetCatalog
                .filter(w => w.type === 'kpi_card')
                .map((widget) => (
                  <Card key={widget.id} className="cursor-pointer hover:shadow-lg transition-shadow">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900 dark:text-white mb-1">
                          {widget.name}
                        </h4>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          {widget.description}
                        </p>
                      </div>
                      {widget.icon && (
                        <widget.icon className={`w-8 h-8 text-${widget.color}-600`} />
                      )}
                    </div>
                    <Button
                      size="xs"
                      color="blue"
                      onClick={() => handleAddWidget(widget)}
                    >
                      Přidat
                    </Button>
                  </Card>
                ))}
            </div>
          </div>

          {/* Charts */}
          <div>
            <h3 className="text-lg font-semibold mb-3">Grafy</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {widgetCatalog
                .filter(w => w.type === 'chart')
                .map((widget) => (
                  <Card key={widget.id} className="cursor-pointer hover:shadow-lg transition-shadow">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900 dark:text-white mb-1">
                          {widget.name}
                        </h4>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          {widget.description}
                        </p>
                      </div>
                      {widget.icon && (
                        <widget.icon className={`w-8 h-8 text-${widget.color}-600`} />
                      )}
                    </div>
                    <Button
                      size="xs"
                      color="blue"
                      onClick={() => handleAddWidget(widget)}
                    >
                      Přidat
                    </Button>
                  </Card>
                ))}
            </div>
          </div>

          {/* Other Widgets */}
          <div>
            <h3 className="text-lg font-semibold mb-3">Ostatní</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {widgetCatalog
                .filter(w => w.type !== 'kpi_card' && w.type !== 'chart')
                .map((widget) => (
                  <Card key={widget.id} className="cursor-pointer hover:shadow-lg transition-shadow">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900 dark:text-white mb-1">
                          {widget.name}
                        </h4>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          {widget.description}
                        </p>
                      </div>
                      {widget.icon && (
                        <widget.icon className={`w-8 h-8 text-${widget.color}-600`} />
                      )}
                    </div>
                    <Button
                      size="xs"
                      color="blue"
                      onClick={() => handleAddWidget(widget)}
                    >
                      Přidat
                    </Button>
                  </Card>
                ))}
            </div>
          </div>
        </div>
      </ModalBody>
    </Modal>
  );
};
