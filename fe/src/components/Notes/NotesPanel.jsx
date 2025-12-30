// NotesPanel.jsx - Component for displaying and managing notes
import React, { useState, useEffect, useCallback } from 'react';
import { Button, Textarea, Spinner, Badge, Tooltip } from 'flowbite-react';
import { HiPencil, HiTrash, HiThumbUp, HiReply } from 'react-icons/hi';
import api from '../../api/client';
import { useToast } from '../../contexts/ToastContext';
import { formatDistanceToNow } from 'date-fns';
import { cs } from 'date-fns/locale';
import { ConfirmDialog } from '../Shared';

export const NotesPanel = ({ entityType, entityId }) => {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [newNoteContent, setNewNoteContent] = useState('');
  const [editingNote, setEditingNote] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const { showToast } = useToast();

  const [confirmDialog, setConfirmDialog] = useState({
    open: false,
    message: '',
    onConfirm: null,
  });

  const fetchNotes = useCallback(async () => {
    if (!entityType || !entityId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const response = await api.get(`/api/v1/notes/entity/${entityType}/${entityId}`);
      setNotes(response.data);
    } catch (error) {
      console.error('Error fetching notes:', error);
      showToast('error', 'Chyba při načítání poznámek');
    } finally {
      setLoading(false);
    }
  }, [entityType, entityId, showToast]);

  useEffect(() => {
    fetchNotes();
  }, [fetchNotes]);

  const handleCreateNote = async () => {
    if (!newNoteContent.trim()) {
      showToast('warning', 'Poznámka nemůže být prázdná');
      return;
    }

    if (!entityId) {
      showToast('error', 'Nelze přidat poznámku - záznam nebyl ještě uložen');
      return;
    }

    try {
      setSubmitting(true);
      await api.post('/api/v1/notes/', {
        entity_type: entityType,
        entity_id: entityId,
        content: newNoteContent,
        is_internal: false,
        is_pinned: false,
      });

      setNewNoteContent('');
      await fetchNotes();
      showToast('success', 'Poznámka přidána');
    } catch (error) {
      console.error('Error creating note:', error);
      showToast('error', 'Chyba při vytváření poznámky');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateNote = async (noteId, content) => {
    try {
      await api.put(`/api/v1/notes/${noteId}`, { content });
      setEditingNote(null);
      await fetchNotes();
      showToast('success', 'Poznámka aktualizována');
    } catch (error) {
      console.error('Error updating note:', error);
      showToast('error', 'Chyba při aktualizaci poznámky');
    }
  };

  const handleDeleteNote = (noteId) => {
    setConfirmDialog({
      open: true,
      message: 'Opravdu chcete smazat tuto poznámku?',
      onConfirm: async () => {
        try {
          await api.delete(`/api/v1/notes/${noteId}`);
          await fetchNotes();
          showToast('success', 'Poznámka smazána');
        } catch (error) {
          console.error('Error deleting note:', error);
          showToast('error', 'Chyba při mazání poznámky');
        }
      },
    });
  };

  const handlePinNote = async (noteId, isPinned) => {
    try {
      if (isPinned) {
        await api.post(`/api/v1/notes/${noteId}/unpin`);
      } else {
        await api.post(`/api/v1/notes/${noteId}/pin`);
      }
      await fetchNotes();
      showToast('success', isPinned ? 'Poznámka odepnuta' : 'Poznámka připnuta');
    } catch (error) {
      console.error('Error pinning note:', error);
      showToast('error', 'Chyba při připínání poznámky');
    }
  };

  const formatDate = (dateString) => {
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
        <span className="ml-3 text-gray-600 dark:text-gray-400">Načítání poznámek...</span>
      </div>
    );
  }

  return (
    <div className="notes-panel space-y-4">
      {/* New Note Input */}
      <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
        <Textarea
          placeholder="Napsat poznámku..."
          rows={3}
          value={newNoteContent}
          onChange={(e) => setNewNoteContent(e.target.value)}
          className="mb-2"
        />
        <div className="flex justify-end">
          <Button
            size="sm"
            onClick={handleCreateNote}
            disabled={submitting || !newNoteContent.trim()}
          >
            {submitting ? 'Ukládám...' : 'Přidat poznámku'}
          </Button>
        </div>
      </div>

      {/* Notes List */}
      <div className="space-y-3">
        {notes.length === 0 ? (
          <div className="text-center text-gray-500 dark:text-gray-400 py-8">
            Zatím nejsou žádné poznámky
          </div>
        ) : (
          notes.map((note) => (
            <div
              key={note.id}
              className={`p-4 rounded-lg border ${
                note.is_pinned
                  ? 'border-blue-300 bg-blue-50 dark:bg-blue-900/20 dark:border-blue-700'
                  : 'border-gray-200 bg-white dark:bg-gray-800 dark:border-gray-700'
              }`}
            >
              {/* Note Header */}
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-gray-900 dark:text-white">
                    {note.author_name || 'Uživatel'}
                  </span>
                  {note.is_pinned && (
                    <Badge color="info" size="sm">
                      📌 Připnuto
                    </Badge>
                  )}
                  {note.is_edited && (
                    <Badge color="gray" size="sm">
                      Upraveno
                    </Badge>
                  )}
                </div>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {formatDate(note.created_at)}
                </span>
              </div>

              {/* Note Content */}
              {editingNote === note.id ? (
                <div className="space-y-2">
                  <Textarea
                    value={note.content}
                    onChange={(e) => {
                      const updated = notes.map((n) =>
                        n.id === note.id ? { ...n, content: e.target.value } : n
                      );
                      setNotes(updated);
                    }}
                    rows={3}
                  />
                  <div className="flex gap-2">
                    <Button
                      size="xs"
                      onClick={() => handleUpdateNote(note.id, note.content)}
                    >
                      Uložit
                    </Button>
                    <Button
                      size="xs"
                      color="gray"
                      onClick={() => {
                        setEditingNote(null);
                        fetchNotes(); // Reset content
                      }}
                    >
                      Zrušit
                    </Button>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                  {note.content}
                </p>
              )}

              {/* Note Actions */}
              <div className="flex items-center gap-2 mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
                <Tooltip content="Upravit">
                  <Button
                    size="xs"
                    color="light"
                    onClick={() => setEditingNote(note.id)}
                  >
                    <HiPencil className="h-3 w-3" />
                  </Button>
                </Tooltip>
                <Tooltip content={note.is_pinned ? 'Odepnout' : 'Připnout'}>
                  <Button
                    size="xs"
                    color="light"
                    onClick={() => handlePinNote(note.id, note.is_pinned)}
                  >
                    📌
                  </Button>
                </Tooltip>
                <Tooltip content="Smazat">
                  <Button
                    size="xs"
                    color="failure"
                    onClick={() => handleDeleteNote(note.id)}
                  >
                    <HiTrash className="h-3 w-3" />
                  </Button>
                </Tooltip>

                {note.replies_count > 0 && (
                  <span className="ml-auto text-xs text-gray-500">
                    {note.replies_count} odpovědí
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
        title="Smazat poznámku"
        variant="danger"
      />
    </div>
  );
};
