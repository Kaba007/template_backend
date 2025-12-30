// ContactsPanel.jsx - Component for displaying and managing contacts associated with a company
import React, { useState, useEffect, useCallback } from 'react';
import { Button, TextInput, Label, Badge, Spinner, Select } from 'flowbite-react';
import { HiPencil, HiTrash, HiMail, HiPhone, HiUser } from 'react-icons/hi';
import api from '../../api/client';
import { useToast } from '../../contexts/ToastContext';
import { formatDistanceToNow } from 'date-fns';
import { cs } from 'date-fns/locale';
import { ConfirmDialog } from '../Shared';

export const ContactsPanel = ({ entityType, entityId }) => {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingContact, setEditingContact] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const { showToast } = useToast();

  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    position: '',
    is_primary: false,
  });

  const [confirmDialog, setConfirmDialog] = useState({
    open: false,
    message: '',
    onConfirm: null,
  });

  const fetchContacts = useCallback(async () => {
    if (!entityType || !entityId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const response = await api.get('/api/v1/contacts/', {
        params: {
          entity_type: entityType,
          entity_id: entityId,
        },
      });
      setContacts(response.data);
    } catch (error) {
      console.error('Error fetching contacts:', error);
      showToast('error', 'Chyba při načítání kontaktů');
    } finally {
      setLoading(false);
    }
  }, [entityType, entityId, showToast]);

  useEffect(() => {
    fetchContacts();
  }, [fetchContacts]);

  const resetForm = () => {
    setFormData({
      first_name: '',
      last_name: '',
      email: '',
      phone: '',
      position: '',
      is_primary: false,
    });
    setEditingContact(null);
    setShowForm(false);
  };

  const handleCreateContact = async () => {
    if (!formData.first_name.trim() || !formData.last_name.trim()) {
      showToast('warning', 'Jméno a příjmení jsou povinné');
      return;
    }

    if (!entityId) {
      showToast('error', 'Nelze přidat kontakt - záznam nebyl ještě uložen');
      return;
    }

    try {
      setSubmitting(true);
      await api.post('/api/v1/contacts/', {
        ...formData,
        entity_type: entityType,
        entity_id: entityId,
      });

      resetForm();
      await fetchContacts();
      showToast('success', 'Kontakt přidán');
    } catch (error) {
      console.error('Error creating contact:', error);
      showToast('error', 'Chyba při vytváření kontaktu');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateContact = async () => {
    if (!formData.first_name.trim() || !formData.last_name.trim()) {
      showToast('warning', 'Jméno a příjmení jsou povinné');
      return;
    }

    try {
      setSubmitting(true);
      await api.put(`/api/v1/contacts/${editingContact}`, formData);
      resetForm();
      await fetchContacts();
      showToast('success', 'Kontakt aktualizován');
    } catch (error) {
      console.error('Error updating contact:', error);
      showToast('error', 'Chyba při aktualizaci kontaktu');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteContact = (contactId) => {
    setConfirmDialog({
      open: true,
      message: 'Opravdu chcete smazat tento kontakt?',
      onConfirm: async () => {
        try {
          await api.delete(`/api/v1/contacts/${contactId}`);
          await fetchContacts();
          showToast('success', 'Kontakt smazán');
        } catch (error) {
          console.error('Error deleting contact:', error);
          showToast('error', 'Chyba při mazání kontaktu');
        }
      },
    });
  };

  const handleEditContact = (contact) => {
    setFormData({
      first_name: contact.first_name || '',
      last_name: contact.last_name || '',
      email: contact.email || '',
      phone: contact.phone || '',
      position: contact.position || '',
      is_primary: contact.is_primary || false,
    });
    setEditingContact(contact.id);
    setShowForm(true);
  };

  const formatDate = (dateString) => {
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
        <span className="ml-3 text-gray-600 dark:text-gray-400">Načítání kontaktů...</span>
      </div>
    );
  }

  return (
    <div className="contacts-panel space-y-4">
      {/* Create Contact Button */}
      <div className="flex justify-end">
        <Button size="sm" onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Zrušit' : '+ Nový kontakt'}
        </Button>
      </div>

      {/* Contact Form */}
      {showForm && (
        <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="contact-first-name">Jméno *</Label>
              <TextInput
                id="contact-first-name"
                placeholder="Jan"
                value={formData.first_name}
                onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                icon={HiUser}
              />
            </div>
            <div>
              <Label htmlFor="contact-last-name">Příjmení *</Label>
              <TextInput
                id="contact-last-name"
                placeholder="Novák"
                value={formData.last_name}
                onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                icon={HiUser}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="contact-position">Pozice</Label>
            <TextInput
              id="contact-position"
              placeholder="Obchodní ředitel"
              value={formData.position}
              onChange={(e) => setFormData({ ...formData, position: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="contact-email">Email</Label>
              <TextInput
                id="contact-email"
                type="email"
                placeholder="jan.novak@firma.cz"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                icon={HiMail}
              />
            </div>
            <div>
              <Label htmlFor="contact-phone">Telefon</Label>
              <TextInput
                id="contact-phone"
                type="tel"
                placeholder="+420 123 456 789"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                icon={HiPhone}
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="contact-primary"
              checked={formData.is_primary}
              onChange={(e) => setFormData({ ...formData, is_primary: e.target.checked })}
              className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500"
            />
            <Label htmlFor="contact-primary">Primární kontakt</Label>
          </div>

          <div className="flex justify-end gap-2">
            <Button size="sm" color="gray" onClick={resetForm}>
              Zrušit
            </Button>
            <Button
              size="sm"
              onClick={editingContact ? handleUpdateContact : handleCreateContact}
              disabled={submitting}
            >
              {submitting ? 'Ukládám...' : editingContact ? 'Uložit změny' : 'Přidat kontakt'}
            </Button>
          </div>
        </div>
      )}

      {/* Contacts List */}
      <div className="space-y-3">
        {contacts.length === 0 ? (
          <div className="text-center text-gray-500 dark:text-gray-400 py-8">
            Zatím nejsou žádné kontakty
          </div>
        ) : (
          contacts.map((contact) => (
            <div
              key={contact.id}
              className={`p-4 rounded-lg border ${
                contact.is_primary
                  ? 'border-blue-300 bg-blue-50 dark:bg-blue-900/20 dark:border-blue-700'
                  : 'border-gray-200 bg-white dark:bg-gray-800 dark:border-gray-700'
              }`}
            >
              {/* Contact Header */}
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-300 font-semibold">
                    {contact.first_name?.[0]}{contact.last_name?.[0]}
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-gray-900 dark:text-white">
                      {contact.first_name} {contact.last_name}
                    </h4>
                    {contact.position && (
                      <p className="text-xs text-gray-600 dark:text-gray-400">
                        {contact.position}
                      </p>
                    )}
                  </div>
                </div>
                {contact.is_primary && (
                  <Badge color="info" size="sm">
                    Primární
                  </Badge>
                )}
              </div>

              {/* Contact Details */}
              <div className="space-y-1 mt-2 ml-13">
                {contact.email && (
                  <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                    <HiMail className="h-4 w-4 text-gray-500" />
                    <a
                      href={`mailto:${contact.email}`}
                      className="hover:text-blue-600 dark:hover:text-blue-400"
                    >
                      {contact.email}
                    </a>
                  </div>
                )}
                {contact.phone && (
                  <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                    <HiPhone className="h-4 w-4 text-gray-500" />
                    <a
                      href={`tel:${contact.phone}`}
                      className="hover:text-blue-600 dark:hover:text-blue-400"
                    >
                      {contact.phone}
                    </a>
                  </div>
                )}
              </div>

              {/* Contact Actions */}
              <div className="flex items-center gap-2 mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
                <Button
                  size="xs"
                  color="light"
                  onClick={() => handleEditContact(contact)}
                >
                  <HiPencil className="mr-1 h-3 w-3" />
                  Upravit
                </Button>
                <Button
                  size="xs"
                  color="failure"
                  onClick={() => handleDeleteContact(contact.id)}
                >
                  <HiTrash className="h-3 w-3" />
                </Button>
                {contact.created_at && (
                  <span className="ml-auto text-xs text-gray-500">
                    Přidáno {formatDate(contact.created_at)}
                  </span>
                )}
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
        title="Smazat kontakt"
        variant="danger"
      />
    </div>
  );
};
