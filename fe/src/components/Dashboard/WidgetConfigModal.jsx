// fe/src/components/Dashboard/WidgetConfigModal.jsx
import { useState, useEffect } from 'react';
import { Modal, ModalHeader, ModalBody, ModalFooter, Button, Label, TextInput, Select, ToggleSwitch } from 'flowbite-react';

/**
 * Widget Configuration Modal
 * Allows editing widget settings like title, date range, granularity, etc.
 */
export const WidgetConfigModal = ({ widget, open, onClose, onSave }) => {
  const [formData, setFormData] = useState({
    title: '',
    date_range: '30d',
    granularity: 'day',
    show_trend: true,
    limit: 10,
  });

  useEffect(() => {
    if (widget && widget.config) {
      setFormData({
        title: widget.config.title || '',
        date_range: widget.config.date_range || '30d',
        granularity: widget.config.granularity || 'day',
        show_trend: widget.config.show_trend !== undefined ? widget.config.show_trend : true,
        limit: widget.config.limit || 10,
      });
    }
  }, [widget]);

  const handleSubmit = (e) => {
    e.preventDefault();

    const updatedWidget = {
      ...widget,
      config: {
        ...widget.config,
        ...formData,
      },
    };

    onSave(updatedWidget);
    onClose();
  };

  if (!widget) return null;

  const isChartWidget = widget.type === 'chart';
  const isKPIWidget = widget.type === 'kpi_card';
  const isActivityFeed = widget.type === 'activity_feed';

  return (
    <Modal show={open} onClose={onClose} size="md">
      <ModalHeader>
        Konfigurace widgetu
      </ModalHeader>
      <ModalBody>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Title */}
          <div>
            <Label htmlFor="title" value="Název" />
            <TextInput
              id="title"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="Vlastní název widgetu"
            />
          </div>

          {/* Chart-specific options */}
          {isChartWidget && (
            <>
              <div>
                <Label htmlFor="date_range" value="Období" />
                <Select
                  id="date_range"
                  value={formData.date_range}
                  onChange={(e) => setFormData({ ...formData, date_range: e.target.value })}
                >
                  <option value="7d">Posledních 7 dní</option>
                  <option value="30d">Posledních 30 dní</option>
                  <option value="1m">Tento měsíc</option>
                  <option value="3m">Poslední 3 měsíce</option>
                  <option value="6m">Posledních 6 měsíců</option>
                  <option value="1y">Tento rok</option>
                  <option value="12m">Posledních 12 měsíců</option>
                </Select>
              </div>

              <div>
                <Label htmlFor="granularity" value="Granularita" />
                <Select
                  id="granularity"
                  value={formData.granularity}
                  onChange={(e) => setFormData({ ...formData, granularity: e.target.value })}
                >
                  <option value="day">Den</option>
                  <option value="week">Týden</option>
                  <option value="month">Měsíc</option>
                  <option value="quarter">Čtvrtletí</option>
                  <option value="year">Rok</option>
                </Select>
              </div>
            </>
          )}

          {/* KPI-specific options */}
          {isKPIWidget && (
            <div className="flex items-center gap-2">
              <ToggleSwitch
                id="show_trend"
                checked={formData.show_trend}
                onChange={(checked) => setFormData({ ...formData, show_trend: checked })}
              />
              <Label htmlFor="show_trend" value="Zobrazit trend" />
            </div>
          )}

          {/* Activity Feed options */}
          {isActivityFeed && (
            <div>
              <Label htmlFor="limit" value="Počet položek" />
              <TextInput
                id="limit"
                type="number"
                min="1"
                max="50"
                value={formData.limit}
                onChange={(e) => setFormData({ ...formData, limit: parseInt(e.target.value) || 10 })}
              />
            </div>
          )}
        </form>
      </ModalBody>
      <ModalFooter>
        <Button onClick={handleSubmit} color="blue">
          Uložit
        </Button>
        <Button color="gray" onClick={onClose}>
          Zrušit
        </Button>
      </ModalFooter>
    </Modal>
  );
};
