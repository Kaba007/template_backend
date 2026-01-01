// fe/src/pages/DashboardPage.jsx
import { useState, useEffect } from 'react';
import { Button, Spinner, Card } from 'flowbite-react';
import GridLayout from 'react-grid-layout';
import { useNavigate } from 'react-router-dom';
import { HiPlus, HiCog, HiRefresh, HiSave, HiPencil, HiEye, HiFilter } from 'react-icons/hi';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { useDashboard } from '../hooks/useDashboard';
import { DashboardWidget } from '../components/Dashboard/DashboardWidget';
import { WidgetLibrary } from '../components/Dashboard/WidgetLibrary';
import { QuickLinksSection } from '../components/Dashboard/QuickLinksSection';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';

export const DashboardPage = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();

  // Dashboard state
  const { config, loading, updateConfig, addWidget, removeWidget, resetToDefault } = useDashboard();
  const [editMode, setEditMode] = useState(false);
  const [widgetLibraryOpen, setWidgetLibraryOpen] = useState(false);
  const [localLayout, setLocalLayout] = useState([]);
  const [hasChanges, setHasChanges] = useState(false);

  // Initialize layout from config
  useEffect(() => {
    if (config?.layout) {
      setLocalLayout(config.layout);
    }
  }, [config]);

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      showToast('error', 'Chyba při odhlašování');
    }
  };

  const handleLayoutChange = (newLayout) => {
    if (!editMode) return;

    // Update positions in local layout
    const updatedLayout = localLayout.map((widget) => {
      const layoutItem = newLayout.find((l) => l.i === widget.id);
      if (layoutItem) {
        return {
          ...widget,
          position: {
            x: layoutItem.x,
            y: layoutItem.y,
            w: layoutItem.w,
            h: layoutItem.h,
          },
        };
      }
      return widget;
    });

    setLocalLayout(updatedLayout);
    setHasChanges(true);
  };

  const handleSaveLayout = async () => {
    try {
      await updateConfig(localLayout);
      setHasChanges(false);
      setEditMode(false);
      showToast('success', 'Dashboard uložen');
    } catch (err) {
      showToast('error', 'Chyba při ukládání: ' + err.message);
    }
  };

  const handleAddWidget = async (widget) => {
    try {
      // Find next available position
      const maxY = localLayout.reduce((max, w) => Math.max(max, w.position.y + w.position.h), 0);

      const newWidget = {
        ...widget,
        position: {
          ...widget.position,
          y: maxY, // Place at bottom
        },
      };

      const updatedLayout = [...localLayout, newWidget];
      setLocalLayout(updatedLayout);
      setHasChanges(true);
      showToast('success', 'Widget přidán');
    } catch (err) {
      showToast('error', 'Chyba při přidávání widgetu: ' + err.message);
    }
  };

  const handleRemoveWidget = (widgetId) => {
    const updatedLayout = localLayout.filter((w) => w.id !== widgetId);
    setLocalLayout(updatedLayout);
    setHasChanges(true);
    showToast('success', 'Widget odebrán');
  };

  const handleUpdateWidget = (updatedWidget) => {
    const updatedLayout = localLayout.map((w) =>
      w.id === updatedWidget.id ? updatedWidget : w
    );
    setLocalLayout(updatedLayout);
    setHasChanges(true);
    showToast('success', 'Widget aktualizován');
  };

  const handleResetToDefault = async () => {
    if (window.confirm('Opravdu chcete resetovat dashboard na výchozí nastavení?')) {
      try {
        await resetToDefault();
        setHasChanges(false);
        setEditMode(false);
        showToast('success', 'Dashboard resetován');
      } catch (err) {
        showToast('error', 'Chyba při resetování: ' + err.message);
      }
    }
  };

  const handleCancelEdit = () => {
    if (hasChanges) {
      if (window.confirm('Máte neuložené změny. Opravdu chcete zrušit úpravy?')) {
        setLocalLayout(config?.layout || []);
        setHasChanges(false);
        setEditMode(false);
      }
    } else {
      setEditMode(false);
    }
  };

  // Convert widget layout to react-grid-layout format
  const gridLayout = localLayout.map((widget) => ({
    i: widget.id,
    x: widget.position.x,
    y: widget.position.y,
    w: widget.position.w,
    h: widget.position.h,
    minW: widget.type === 'kpi_card' ? 2 : 3,
    minH: 1,
  }));

  if (loading && !config) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Spinner size="xl" />
        <span className="ml-3 text-lg">Načítám dashboard...</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto p-6 max-w-screen-2xl">
          {/* Header */}
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
              <p className="text-gray-500 dark:text-gray-400 mt-1">
                Vítejte, {user?.client_id}
              </p>
            </div>

            <div className="flex gap-2">
              {!editMode ? (
                <>
                  <Button size="sm" color="light" onClick={() => setEditMode(true)}>
                    <HiPencil className="mr-2 h-4 w-4" />
                    Upravit dashboard
                  </Button>
                  <Button size="sm" color="light" onClick={() => navigate('/settings')}>
                    <HiCog className="mr-2 h-4 w-4" />
                    Nastavení
                  </Button>
                  <Button size="sm" color="failure" onClick={handleLogout}>
                    Odhlásit se
                  </Button>
                </>
              ) : (
                <>
                  <Button size="sm" color="green" onClick={handleSaveLayout} disabled={!hasChanges}>
                    <HiSave className="mr-2 h-4 w-4" />
                    Uložit změny
                  </Button>
                  <Button size="sm" color="blue" onClick={() => setWidgetLibraryOpen(true)}>
                    <HiPlus className="mr-2 h-4 w-4" />
                    Přidat widget
                  </Button>
                  <Button size="sm" color="yellow" onClick={handleResetToDefault}>
                    <HiRefresh className="mr-2 h-4 w-4" />
                    Resetovat
                  </Button>
                  <Button size="sm" color="gray" onClick={handleCancelEdit}>
                    <HiEye className="mr-2 h-4 w-4" />
                    Zrušit
                  </Button>
                </>
              )}
            </div>
          </div>

          {/* Edit Mode Notice */}
          {editMode && (
            <div className="mb-4 p-4 bg-blue-50 dark:bg-blue-900 border border-blue-200 dark:border-blue-700 rounded-lg">
              <p className="text-sm text-blue-800 dark:text-blue-200">
                Režim úprav: Přetahujte widgety pro změnu pozice. Klikněte na X pro odebrání widgetu.
                {hasChanges && <strong className="ml-2">Máte neuložené změny!</strong>}
              </p>
            </div>
          )}

          {/* Quick Links Section */}
          <div className="mb-6">
            <QuickLinksSection />
          </div>

          {/* Grid Layout */}
          {localLayout.length > 0 ? (
            <GridLayout
              className="layout"
              layout={gridLayout}
              cols={12}
              rowHeight={150}
              width={1400}
              isDraggable={editMode}
              isResizable={editMode}
              onLayoutChange={handleLayoutChange}
              draggableHandle=".drag-handle"
            >
              {localLayout.map((widget) => (
                <div key={widget.id} className={editMode ? 'drag-handle cursor-move' : ''}>
                  <DashboardWidget
                    widget={widget}
                    onRemove={handleRemoveWidget}
                    onUpdate={handleUpdateWidget}
                    editMode={editMode}
                  />
                </div>
              ))}
            </GridLayout>
          ) : (
            <div className="text-center py-12">
              <Card>
                <p className="text-gray-500 dark:text-gray-400 mb-4">
                  Dashboard je prázdný. Přidejte si widgety pro zobrazení dat.
                </p>
                <Button color="blue" onClick={() => {
                  setEditMode(true);
                  setWidgetLibraryOpen(true);
                }}>
                  <HiPlus className="mr-2 h-5 w-5" />
                  Přidat první widget
                </Button>
              </Card>
            </div>
          )}

        {/* Widget Library Modal */}
        <WidgetLibrary
          open={widgetLibraryOpen}
          onClose={() => setWidgetLibraryOpen(false)}
          onAddWidget={handleAddWidget}
        />
      </div>
    </div>
  );
};
