// ActivityPanel.jsx - Component for displaying and managing activities
import React, { useState, useEffect, useCallback } from 'react';
import { Button, Select, Textarea, Label, TextInput, Badge, Spinner } from 'flowbite-react';
import { HiCheck, HiClock, HiX, HiPencil, HiTrash } from 'react-icons/hi';
import api from '../../api/client';
import { useToast } from '../../contexts/ToastContext';
import { formatDistanceToNow, format } from 'date-fns';
import { cs } from 'date-fns/locale';
import { ConfirmDialog } from '../Shared';

const ACTIVITY_TYPES = [
  { value: 'call', label: '📞 Telefonní hovor', icon: '📞' },
  { value: 'email', label: '✉️ Email', icon: '✉️' },
  { value: 'meeting', label: '🤝 Schůzka', icon: '🤝' },
  { value: 'task', label: '✅ Úkol', icon: '✅' },
  { value: 'note', label: '📝 Poznámka', icon: '📝' },
  { value: 'demo', label: '🖥️ Demo', icon: '🖥️' },
  { value: 'lunch', label: '🍽️ Oběd', icon: '🍽️' },
  { value: 'deadline', label: '⏰ Deadline', icon: '⏰' },
];

const ACTIVITY_STATUS = [
  { value: 'planned', label: 'Naplánováno', color: 'info' },
  { value: 'in_progress', label: 'Probíhá', color: 'warning' },
  { value: 'completed', label: 'Dokončeno', color: 'success' },
  { value: 'cancelled', label: 'Zrušeno', color: 'failure' },
  { value: 'overdue', label: 'Po termínu', color: 'failure' },
];

const ACTIVITY_PRIORITY = [
  { value: 'low', label: 'Nízká', color: 'gray' },
  { value: 'normal', label: 'Normální', color: 'info' },
  { value: 'high', label: 'Vysoká', color: 'warning' },
  { value: 'urgent', label: 'Urgentní', color: 'failure' },
];

export const ActivityPanel = ({ entityType, entityId }) => {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const { showToast } = useToast();

  const [formData, setFormData] = useState({
    activity_type: 'task',
    title: '',
    description: '',
    status: 'planned',
    priority: 'normal',
    scheduled_at: '',
    due_date: '',
  });

  const [confirmDialog, setConfirmDialog] = useState({
    open: false,
    message: '',
    onConfirm: null,
  });

  const fetchActivities = useCallback(async () => {
    if (!entityType || !entityId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const response = await api.get('/api/v1/activities/', {
        params: {
          entity_type: entityType,
          entity_id: entityId,
          limit: 50,
        },
      });
      setActivities(response.data);
    } catch (error) {
      console.error('Error fetching activities:', error);
      showToast('error', 'Chyba při načítání aktivit');
    } finally {
      setLoading(false);
    }
  }, [entityType, entityId, showToast]);

  useEffect(() => {
    fetchActivities();
  }, [fetchActivities]);

  const handleCreateActivity = async () => {
    if (!formData.title.trim()) {
      showToast('warning', 'Název aktivity je povinný');
      return;
    }

    if (!entityId) {
      showToast('error', 'Nelze přidat aktivitu - záznam nebyl ještě uložen');
      return;
    }

    try {
      setSubmitting(true);
      await api.post('/api/v1/activities/', {
        ...formData,
        entity_type: entityType,
        entity_id: entityId,
        scheduled_at: formData.scheduled_at || null,
        due_date: formData.due_date || null,
      });

      // Reset form
      setFormData({
        activity_type: 'task',
        title: '',
        description: '',
        status: 'planned',
        priority: 'normal',
        scheduled_at: '',
        due_date: '',
      });
      setShowForm(false);
      await fetchActivities();
      showToast('success', 'Aktivita vytvořena');
    } catch (error) {
      console.error('Error creating activity:', error);
      showToast('error', 'Chyba při vytváření aktivity');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompleteActivity = async (activityId) => {
    try {
      await api.patch(`/api/v1/activities/${activityId}/complete`);
      await fetchActivities();
      showToast('success', 'Aktivita dokončena');
    } catch (error) {
      console.error('Error completing activity:', error);
      showToast('error', 'Chyba při dokončování aktivity');
    }
  };

  const handleDeleteActivity = (activityId) => {
    setConfirmDialog({
      open: true,
      message: 'Opravdu chcete smazat tuto aktivitu?',
      onConfirm: async () => {
        try {
          await api.delete(`/api/v1/activities/${activityId}`);
          await fetchActivities();
          showToast('success', 'Aktivita smazána');
        } catch (error) {
          console.error('Error deleting activity:', error);
          showToast('error', 'Chyba při mazání aktivity');
        }
      },
    });
  };

  const getActivityIcon = (type) => {
    return ACTIVITY_TYPES.find((t) => t.value === type)?.icon || '📋';
  };

  const getStatusBadge = (status) => {
    const statusConfig = ACTIVITY_STATUS.find((s) => s.value === status);
    return (
      <Badge color={statusConfig?.color || 'gray'} size="sm">
        {statusConfig?.label || status}
      </Badge>
    );
  };

  const getPriorityBadge = (priority) => {
    const priorityConfig = ACTIVITY_PRIORITY.find((p) => p.value === priority);
    return (
      <Badge color={priorityConfig?.color || 'gray'} size="sm">
        {priorityConfig?.label || priority}
      </Badge>
    );
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    try {
      return format(new Date(dateString), 'dd.MM.yyyy HH:mm', { locale: cs });
    } catch {
      return dateString;
    }
  };

  const formatRelativeDate = (dateString) => {
    if (!dateString) return '';
    try {
      return formatDistanceToNow(new Date(dateString), { addSuffix: true, locale: cs });
    } catch {
      return dateString;
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Spinner size="lg" />
        <span className="ml-3 text-gray-600 dark:text-gray-400">Načítání aktivit...</span>
      </div>
    );
  }

  return (
    <div className="activity-panel space-y-4">
      {/* Create Activity Button */}
      <div className="flex justify-end">
        <Button size="sm" onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Zrušit' : '+ Nová aktivita'}
        </Button>
      </div>

      {/* Activity Form */}
      {showForm && (
        <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg space-y-3">
          <div>
            <Label htmlFor="activity-type">Typ aktivity</Label>
            <Select
              id="activity-type"
              value={formData.activity_type}
              onChange={(e) => setFormData({ ...formData, activity_type: e.target.value })}
            >
              {ACTIVITY_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <Label htmlFor="activity-title">Název *</Label>
            <TextInput
              id="activity-title"
              placeholder="Např. Zavolat klientovi"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            />
          </div>

          <div>
            <Label htmlFor="activity-description">Popis</Label>
            <Textarea
              id="activity-description"
              placeholder="Podrobnosti o aktivitě..."
              rows={2}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="activity-priority">Priorita</Label>
              <Select
                id="activity-priority"
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
              >
                {ACTIVITY_PRIORITY.map((priority) => (
                  <option key={priority.value} value={priority.value}>
                    {priority.label}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <Label htmlFor="activity-status">Status</Label>
              <Select
                id="activity-status"
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              >
                {ACTIVITY_STATUS.map((status) => (
                  <option key={status.value} value={status.value}>
                    {status.label}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="activity-scheduled">Naplánováno na</Label>
              <TextInput
                id="activity-scheduled"
                type="datetime-local"
                value={formData.scheduled_at}
                onChange={(e) => setFormData({ ...formData, scheduled_at: e.target.value })}
              />
            </div>

            <div>
              <Label htmlFor="activity-due">Termín</Label>
              <TextInput
                id="activity-due"
                type="datetime-local"
                value={formData.due_date}
                onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button size="sm" color="gray" onClick={() => setShowForm(false)}>
              Zrušit
            </Button>
            <Button size="sm" onClick={handleCreateActivity} disabled={submitting}>
              {submitting ? 'Ukládám...' : 'Vytvořit'}
            </Button>
          </div>
        </div>
      )}

      {/* Activities List */}
      <div className="space-y-3">
        {activities.length === 0 ? (
          <div className="text-center text-gray-500 dark:text-gray-400 py-8">
            Zatím nejsou žádné aktivity
          </div>
        ) : (
          activities.map((activity) => (
            <div
              key={activity.id}
              className="p-4 rounded-lg border border-gray-200 bg-white dark:bg-gray-800 dark:border-gray-700"
            >
              {/* Activity Header */}
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{getActivityIcon(activity.activity_type)}</span>
                  <div>
                    <h4 className="text-sm font-semibold text-gray-900 dark:text-white">
                      {activity.title}
                    </h4>
                    {activity.description && (
                      <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                        {activity.description}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Activity Details */}
              <div className="flex flex-wrap items-center gap-2 mt-2">
                {getStatusBadge(activity.status)}
                {getPriorityBadge(activity.priority)}
                {activity.scheduled_at && (
                  <Badge color="gray" size="sm">
                    <HiClock className="mr-1 h-3 w-3" />
                    {formatDate(activity.scheduled_at)}
                  </Badge>
                )}
                {activity.due_date && (
                  <Badge color="warning" size="sm">
                    ⏰ {formatRelativeDate(activity.due_date)}
                  </Badge>
                )}
              </div>

              {/* Activity Actions */}
              <div className="flex items-center gap-2 mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
                {activity.status !== 'completed' && (
                  <Button
                    size="xs"
                    color="success"
                    onClick={() => handleCompleteActivity(activity.id)}
                  >
                    <HiCheck className="mr-1 h-3 w-3" />
                    Dokončit
                  </Button>
                )}
                <Button
                  size="xs"
                  color="failure"
                  onClick={() => handleDeleteActivity(activity.id)}
                >
                  <HiTrash className="h-3 w-3" />
                </Button>
                <span className="ml-auto text-xs text-gray-500">
                  {formatRelativeDate(activity.created_at)}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      <ConfirmDialog
        open={confirmDialog.open}
        onClose={() => setConfirmDialog({ open: false, message: '', onConfirm: null })}
        onConfirm={confirmDialog.onConfirm}
        message={confirmDialog.message}
        title="Smazat aktivitu"
        variant="danger"
      />
    </div>
  );
};
