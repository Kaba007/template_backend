// src/components/Templates/CodeEditor.jsx
import { Card, Button, Alert } from 'flowbite-react';
import { HiCode, HiCheck, HiX } from 'react-icons/hi';
import { useState } from 'react';

/**
 * Simple code editor component using textarea with syntax highlighting via CSS
 * For a production app, consider using @monaco-editor/react or CodeMirror
 */
export const CodeEditor = ({
  value,
  onChange,
  language = 'json',
  height = '400px',
  readOnly = false
}) => {
  const [isValid, setIsValid] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const handleChange = (e) => {
    const newValue = e.target.value;

    // Validate JSON if language is JSON
    if (language === 'json') {
      try {
        JSON.parse(newValue);
        setIsValid(true);
        setErrorMessage('');
      } catch (err) {
        setIsValid(false);
        setErrorMessage(err.message);
      }
    }

    onChange(newValue);
  };

  const formatCode = () => {
    if (language === 'json') {
      try {
        const parsed = JSON.parse(value);
        const formatted = JSON.stringify(parsed, null, 2);
        onChange(formatted);
        setIsValid(true);
        setErrorMessage('');
      } catch (err) {
        setErrorMessage('Nelze naformátovat - neplatný JSON');
      }
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-2">
          <HiCode className="h-5 w-5 text-gray-500" />
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
            {language.toUpperCase()} Editor
          </span>
          {!isValid && (
            <span className="flex items-center gap-1 text-xs text-red-600">
              <HiX className="h-4 w-4" />
              Neplatný {language.toUpperCase()}
            </span>
          )}
          {isValid && language === 'json' && (
            <span className="flex items-center gap-1 text-xs text-green-600">
              <HiCheck className="h-4 w-4" />
              Platný JSON
            </span>
          )}
        </div>
        {language === 'json' && !readOnly && (
          <Button size="xs" color="light" onClick={formatCode}>
            Naformátovat
          </Button>
        )}
      </div>

      {!isValid && errorMessage && (
        <Alert color="failure" className="text-xs">
          {errorMessage}
        </Alert>
      )}

      <div className="relative">
        <textarea
          value={value}
          onChange={handleChange}
          readOnly={readOnly}
          className={`
            w-full font-mono text-sm p-4 rounded-lg border
            ${isValid
              ? 'border-gray-300 dark:border-gray-600'
              : 'border-red-300 dark:border-red-600'
            }
            bg-gray-50 dark:bg-gray-800
            text-gray-900 dark:text-gray-100
            focus:ring-2 focus:ring-blue-500 focus:border-blue-500
            resize-none
            ${readOnly ? 'cursor-not-allowed opacity-70' : ''}
          `}
          style={{
            height,
            tabSize: 2,
            lineHeight: '1.5'
          }}
          spellCheck={false}
        />
      </div>

      <div className="text-xs text-gray-500 dark:text-gray-400">
        {language === 'json' && 'Používejte platný JSON formát'}
        {language === 'html' && 'Můžete použít Jinja2 syntaxi: {{ variable }}'}
        {language === 'javascript' && 'JavaScript kód'}
      </div>
    </div>
  );
};

/**
 * Monaco Editor wrapper - requires @monaco-editor/react package
 * Uncomment below if you install Monaco Editor:
 *
 * npm install @monaco-editor/react
 */

/*
import Editor from '@monaco-editor/react';

export const MonacoCodeEditor = ({
  value,
  onChange,
  language = 'json',
  height = '400px',
  readOnly = false
}) => {
  const handleEditorChange = (value) => {
    onChange(value || '');
  };

  return (
    <div className="border border-gray-300 dark:border-gray-600 rounded-lg overflow-hidden">
      <Editor
        height={height}
        language={language}
        value={value}
        onChange={handleEditorChange}
        theme="vs-dark"
        options={{
          readOnly,
          minimap: { enabled: false },
          fontSize: 13,
          lineNumbers: 'on',
          scrollBeyondLastLine: false,
          automaticLayout: true,
          tabSize: 2,
          wordWrap: 'on',
        }}
      />
    </div>
  );
};
*/
