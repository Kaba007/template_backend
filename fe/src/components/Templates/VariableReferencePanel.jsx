// src/components/Templates/VariableReferencePanel.jsx
import { Card, Badge, Button, Accordion, AccordionPanel, AccordionTitle, AccordionContent, TextInput } from 'flowbite-react';
import { HiSearch, HiClipboardCopy, HiInformationCircle } from 'react-icons/hi';
import { useState } from 'react';

// Definice dostupných proměnných podle kategorie
const TEMPLATE_VARIABLES = {
  invoices: {
    'Základní informace': [
      { name: 'invoice_number', type: 'string', description: 'Číslo faktury', example: 'FV2024001234' },
      { name: 'variable_symbol', type: 'string', description: 'Variabilní symbol', example: '2024001234' },
      { name: 'invoice_type', type: 'string', description: 'Typ faktury', example: 'invoice' },
    ],
    'Datumy': [
      { name: 'issue_date', type: 'date', description: 'Datum vystavení', example: '2024-01-15', format: 'date' },
      { name: 'due_date', type: 'date', description: 'Datum splatnosti', example: '2024-02-15', format: 'date' },
      { name: 'tax_date', type: 'date', description: 'Datum zdanitelného plnění', example: '2024-01-15', format: 'date' },
    ],
    'Dodavatel': [
      { name: 'supplier_name', type: 'string', description: 'Název dodavatele', example: 'Vaše Firma s.r.o.' },
      { name: 'supplier_ico', type: 'string', description: 'IČO dodavatele', example: '12345678' },
      { name: 'supplier_dic', type: 'string', description: 'DIČ dodavatele', example: 'CZ12345678' },
      { name: 'supplier_address', type: 'string', description: 'Adresa dodavatele', example: 'Hlavní 123, Praha 1 110 00' },
      { name: 'supplier_email', type: 'string', description: 'Email dodavatele', example: 'info@firma.cz' },
      { name: 'supplier_phone', type: 'string', description: 'Telefon dodavatele', example: '+420 123 456 789' },
      { name: 'supplier_bank_account', type: 'string', description: 'Číslo účtu', example: '1234567890/0100' },
      { name: 'supplier_bank_iban', type: 'string', description: 'IBAN', example: 'CZ65 0100 0000 1234 5678 9012' },
    ],
    'Odběratel': [
      { name: 'customer_name', type: 'string', description: 'Název odběratele', example: 'Zákazník s.r.o.' },
      { name: 'customer_ico', type: 'string', description: 'IČO odběratele', example: '87654321' },
      { name: 'customer_dic', type: 'string', description: 'DIČ odběratele', example: 'CZ87654321' },
      { name: 'customer_address', type: 'string', description: 'Adresa odběratele', example: 'Vedlejší 456, Brno 602 00' },
      { name: 'customer_email', type: 'string', description: 'Email odběratele', example: 'info@zakaznik.cz' },
      { name: 'customer_phone', type: 'string', description: 'Telefon odběratele', example: '+420 987 654 321' },
    ],
    'Položky (items - pole)': [
      { name: 'items', type: 'array', description: 'Pole položek faktury', isArray: true },
      { name: 'items[].name', type: 'string', description: 'Název položky', example: 'Webová aplikace - vývoj' },
      { name: 'items[].quantity', type: 'number', description: 'Množství', example: '40' },
      { name: 'items[].unit', type: 'string', description: 'Jednotka', example: 'hod' },
      { name: 'items[].unit_price', type: 'number', description: 'Jednotková cena', example: '1500', format: 'currency' },
      { name: 'items[].discount_percent', type: 'number', description: 'Sleva v %', example: '10' },
      { name: 'items[].vat_rate', type: 'number', description: 'Sazba DPH', example: '21' },
    ],
    'Součty': [
      { name: 'subtotal', type: 'number', description: 'Mezisoučet před slevou', example: '72000', format: 'currency' },
      { name: 'discount_amount', type: 'number', description: 'Výše slevy', example: '1200', format: 'currency' },
      { name: 'subtotal_after_discount', type: 'number', description: 'Mezisoučet po slevě', example: '70800', format: 'currency' },
      { name: 'total_vat', type: 'number', description: 'Celková DPH', example: '14868', format: 'currency' },
      { name: 'total', type: 'number', description: 'Celková částka', example: '85668', format: 'currency' },
      { name: 'currency', type: 'string', description: 'Měna', example: 'CZK' },
    ],
    'Další': [
      { name: 'notes', type: 'string', description: 'Poznámky', example: 'Děkujeme za Vaši objednávku.' },
      { name: 'payment_instructions', type: 'string', description: 'Platební instrukce', example: 'Platbu prosím proveďte na výše uvedený účet.' },
      { name: 'created_at', type: 'datetime', description: 'Datum vytvoření', format: 'datetime' },
    ],
  },
  quotes: {
    'Základní informace': [
      { name: 'deal_number', type: 'string', description: 'Číslo nabídky', example: 'OBJ2024-001' },
      { name: 'title', type: 'string', description: 'Název nabídky', example: 'Vývoj e-shopu' },
      { name: 'description', type: 'string', description: 'Popis nabídky', example: 'Kompletní vývoj e-commerce platformy' },
    ],
    'Kontaktní údaje': [
      { name: 'company_name', type: 'string', description: 'Název firmy', example: 'Zákazník s.r.o.' },
      { name: 'contact_person', type: 'string', description: 'Kontaktní osoba', example: 'Jan Novák' },
      { name: 'email', type: 'string', description: 'Email', example: 'jan.novak@firma.cz' },
      { name: 'phone', type: 'string', description: 'Telefon', example: '+420 123 456 789' },
    ],
    'Položky (items - pole)': [
      { name: 'items', type: 'array', description: 'Pole položek nabídky', isArray: true },
      { name: 'items[].name', type: 'string', description: 'Název položky', example: 'Analýza a návrh' },
      { name: 'items[].description', type: 'string', description: 'Popis položky', example: 'Detailní analýza požadavků' },
      { name: 'items[].quantity', type: 'number', description: 'Množství', example: '20' },
      { name: 'items[].unit', type: 'string', description: 'Jednotka', example: 'hod' },
      { name: 'items[].unit_price', type: 'number', description: 'Jednotková cena', example: '1500', format: 'currency' },
      { name: 'items[].discount_percent', type: 'number', description: 'Sleva v %', example: '0' },
      { name: 'items[].vat_rate', type: 'number', description: 'Sazba DPH', example: '21' },
    ],
    'Součty': [
      { name: 'subtotal', type: 'number', description: 'Mezisoučet', example: '240000', format: 'currency' },
      { name: 'discount', type: 'number', description: 'Sleva v %', example: '5' },
      { name: 'discount_amount', type: 'number', description: 'Výše slevy', example: '12000', format: 'currency' },
      { name: 'subtotal_after_discount', type: 'number', description: 'Mezisoučet po slevě', example: '228000', format: 'currency' },
      { name: 'total_vat', type: 'number', description: 'Celková DPH', example: '47880', format: 'currency' },
      { name: 'total', type: 'number', description: 'Celková částka', example: '275880', format: 'currency' },
      { name: 'currency', type: 'string', description: 'Měna', example: 'CZK' },
    ],
    'Datumy': [
      { name: 'deal_date', type: 'date', description: 'Datum nabídky', format: 'date' },
      { name: 'delivery_date', type: 'date', description: 'Datum dodání', format: 'date' },
      { name: 'created_at', type: 'datetime', description: 'Datum vytvoření', format: 'datetime' },
    ],
    'Další': [
      { name: 'notes', type: 'string', description: 'Poznámky', example: 'Nabídka platná 30 dní.' },
    ],
  },
  contracts: {
    'Základní informace': [
      { name: 'contract_number', type: 'string', description: 'Číslo smlouvy', example: 'SM2024-001' },
      { name: 'title', type: 'string', description: 'Název smlouvy', example: 'Smlouva o dílo' },
      { name: 'description', type: 'string', description: 'Popis smlouvy', example: 'Vývoj webové aplikace' },
    ],
    'Smluvní strany': [
      { name: 'supplier_name', type: 'string', description: 'Dodavatel - název', example: 'Vaše Firma s.r.o.' },
      { name: 'supplier_ico', type: 'string', description: 'Dodavatel - IČO', example: '12345678' },
      { name: 'supplier_address', type: 'string', description: 'Dodavatel - adresa', example: 'Hlavní 123, Praha' },
      { name: 'customer_name', type: 'string', description: 'Zákazník - název', example: 'Zákazník s.r.o.' },
      { name: 'customer_ico', type: 'string', description: 'Zákazník - IČO', example: '87654321' },
      { name: 'customer_address', type: 'string', description: 'Zákazník - adresa', example: 'Vedlejší 456, Brno' },
    ],
    'Finanční údaje': [
      { name: 'total', type: 'number', description: 'Celková částka', example: '275880', format: 'currency' },
      { name: 'currency', type: 'string', description: 'Měna', example: 'CZK' },
    ],
    'Datumy': [
      { name: 'contract_date', type: 'date', description: 'Datum smlouvy', format: 'date' },
      { name: 'effective_date', type: 'date', description: 'Datum účinnosti', format: 'date' },
    ],
    'Další': [
      { name: 'notes', type: 'string', description: 'Poznámky', example: 'Smlouva nabývá platnosti podpisem.' },
    ],
  },
};

export const VariableReferencePanel = ({ categorySlug = 'invoices', onInsertVariable }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [copiedVar, setCopiedVar] = useState(null);

  const variables = TEMPLATE_VARIABLES[categorySlug] || TEMPLATE_VARIABLES.invoices;

  // Filtrování podle vyhledávacího textu
  const filteredVariables = Object.entries(variables).reduce((acc, [section, vars]) => {
    const filtered = vars.filter(v =>
      v.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.description.toLowerCase().includes(searchTerm.toLowerCase())
    );
    if (filtered.length > 0) {
      acc[section] = filtered;
    }
    return acc;
  }, {});

  const copyToClipboard = (varName, useJinja = true) => {
    const text = useJinja ? `{{ ${varName} }}` : varName;
    navigator.clipboard.writeText(text);
    setCopiedVar(varName);
    setTimeout(() => setCopiedVar(null), 2000);
  };

  const insertVariable = (varName) => {
    if (onInsertVariable) {
      onInsertVariable(`{{ ${varName} }}`);
    }
  };

  const getTypeBadgeColor = (type) => {
    switch (type) {
      case 'string': return 'info';
      case 'number': return 'success';
      case 'date': return 'warning';
      case 'datetime': return 'warning';
      case 'array': return 'purple';
      default: return 'gray';
    }
  };

  return (
    <Card>
      <div className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold mb-2">Dostupné proměnné</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Pro {categorySlug === 'invoices' ? 'faktury' : categorySlug === 'quotes' ? 'nabídky' : 'smlouvy'}
          </p>
        </div>

        {/* Search */}
        <div>
          <TextInput
            icon={HiSearch}
            placeholder="Hledat proměnnou..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {/* Info box */}
        <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg text-sm">
          <div className="flex gap-2 items-start">
            <HiInformationCircle className="h-5 w-5 text-blue-500 flex-shrink-0 mt-0.5" />
            <div className="text-blue-900 dark:text-blue-100">
              <strong>Použití:</strong> Klikněte na proměnnou pro zkopírování. Použijte syntaxi <code className="bg-blue-100 dark:bg-blue-800 px-1 rounded">{'{{ variable }}'}</code> v komponentách.
            </div>
          </div>
        </div>

        {/* Variables list */}
        <div className="max-h-[600px] overflow-y-auto">
          <Accordion collapseAll>
            {Object.entries(filteredVariables).map(([section, vars]) => (
              <AccordionPanel key={section}>
                <AccordionTitle>
                  {section} <Badge color="gray" size="sm" className="ml-2">{vars.length}</Badge>
                </AccordionTitle>
                <AccordionContent>
                  <div className="space-y-2">
                    {vars.map((variable) => (
                      <div
                        key={variable.name}
                        className="p-3 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer"
                        onClick={() => copyToClipboard(variable.name)}
                      >
                        <div className="flex justify-between items-start mb-1">
                          <div className="flex items-center gap-2">
                            <code className="text-sm font-mono text-blue-600 dark:text-blue-400">
                              {variable.name}
                            </code>
                            <Badge color={getTypeBadgeColor(variable.type)} size="xs">
                              {variable.type}
                            </Badge>
                            {variable.format && (
                              <Badge color="pink" size="xs">
                                {variable.format}
                              </Badge>
                            )}
                          </div>
                          <Button
                            size="xs"
                            color="light"
                            onClick={(e) => {
                              e.stopPropagation();
                              copyToClipboard(variable.name);
                            }}
                          >
                            <HiClipboardCopy className="h-3 w-3" />
                          </Button>
                        </div>

                        <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">
                          {variable.description}
                        </p>

                        {variable.example && (
                          <div className="text-xs">
                            <span className="text-gray-500">Příklad:</span>{' '}
                            <code className="bg-gray-100 dark:bg-gray-700 px-1 rounded">
                              {variable.example}
                            </code>
                          </div>
                        )}

                        {variable.isArray && (
                          <div className="mt-2 p-2 bg-purple-50 dark:bg-purple-900/20 rounded text-xs text-purple-900 dark:text-purple-100">
                            <strong>Pole:</strong> Použijte v tabulce nebo cyklu
                          </div>
                        )}

                        {copiedVar === variable.name && (
                          <div className="mt-2 text-xs text-green-600 dark:text-green-400">
                            ✓ Zkopírováno!
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </AccordionContent>
              </AccordionPanel>
            ))}
          </Accordion>
        </div>

        {/* Jinja2 filters info */}
        <div className="pt-3 border-t">
          <h4 className="text-sm font-semibold mb-2">Filtry Jinja2</h4>
          <div className="text-xs text-gray-600 dark:text-gray-400 space-y-1">
            <div><code>{'{{ value | currency }}'}</code> - formátuje jako měnu</div>
            <div><code>{'{{ value | date }}'}</code> - formátuje jako datum</div>
            <div><code>{'{{ value | number }}'}</code> - formátuje jako číslo</div>
          </div>
        </div>
      </div>
    </Card>
  );
};
