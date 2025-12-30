import { HiDocumentText } from 'react-icons/hi';

export const EmptyState = ({
  icon: Icon = HiDocumentText,
  title = 'Žádná data',
  message = 'Zatím zde nejsou žádné záznamy.',
  action = null,
}) => {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4">
      <div className="w-16 h-16 mb-4 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
        <Icon className="w-8 h-8 text-gray-400 dark:text-gray-500" />
      </div>
      <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
        {title}
      </h3>
      <p className="text-sm text-gray-500 dark:text-gray-400 text-center max-w-sm mb-4">
        {message}
      </p>
      {action && <div>{action}</div>}
    </div>
  );
};
