import { Button, Modal, ModalBody, ModalFooter, ModalHeader } from 'flowbite-react';
import { HiExclamation } from 'react-icons/hi';

export const ConfirmDialog = ({
  open,
  onClose,
  onConfirm,
  title = 'Potvrdit akci',
  message = 'Opravdu chcete pokračovat?',
  confirmText = 'Potvrdit',
  cancelText = 'Zrušit',
  variant = 'warning', // 'warning', 'danger', 'info'
  loading = false,
}) => {
  const handleConfirm = () => {
    onConfirm();
    if (!loading) {
      onClose();
    }
  };

  const getVariantStyles = () => {
    switch (variant) {
      case 'danger':
        return {
          icon: 'text-red-600 dark:text-red-500',
          bg: 'bg-red-100 dark:bg-red-900/20',
          button: 'bg-red-600 hover:bg-red-700 focus:ring-red-300 dark:focus:ring-red-800',
        };
      case 'info':
        return {
          icon: 'text-blue-600 dark:text-blue-500',
          bg: 'bg-blue-100 dark:bg-blue-900/20',
          button: 'bg-blue-600 hover:bg-blue-700 focus:ring-blue-300 dark:focus:ring-blue-800',
        };
      default:
        return {
          icon: 'text-yellow-600 dark:text-yellow-500',
          bg: 'bg-yellow-100 dark:bg-yellow-900/20',
          button: 'bg-yellow-600 hover:bg-yellow-700 focus:ring-yellow-300 dark:focus:ring-yellow-800',
        };
    }
  };

  const styles = getVariantStyles();

  return (
    <Modal show={open} onClose={onClose} size="md">
      <ModalHeader>{title}</ModalHeader>
      <ModalBody>
        <div className="flex items-start gap-4">
          <div className={`flex-shrink-0 w-12 h-12 rounded-full ${styles.bg} flex items-center justify-center`}>
            <HiExclamation className={`h-6 w-6 ${styles.icon}`} />
          </div>
          <div className="flex-1">
            <p className="text-gray-700 dark:text-gray-300">{message}</p>
          </div>
        </div>
      </ModalBody>
      <ModalFooter>
        <Button
          color="gray"
          onClick={onClose}
          disabled={loading}
        >
          {cancelText}
        </Button>
        <Button
          className={styles.button}
          onClick={handleConfirm}
          disabled={loading}
          isProcessing={loading}
        >
          {confirmText}
        </Button>
      </ModalFooter>
    </Modal>
  );
};
