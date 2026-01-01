// fe/src/components/Dashboard/QuickLinksDemo.jsx
import { Card, Button } from 'flowbite-react';
import { useNavigate } from 'react-router-dom';
import { HiExternalLink } from 'react-icons/hi';

/**
 * Demo component showing how to use URL query parameters for filtering
 *
 * EXAMPLES OF URL FILTERING:
 *
 * Deals:
 * - /deals?status=confirmed - Show only confirmed deals
 * - /deals?assigned_to=1 - Show deals assigned to user ID 1
 * - /deals?company_id=5 - Show deals for company ID 5
 * - /deals?status=confirmed&payment_status=paid - Multiple filters
 * - /deals?date_from=2025-01-01&date_to=2025-12-31 - Date range
 *
 * Invoices:
 * - /invoices?status=paid - Show only paid invoices
 * - /invoices?customer_id=10 - Show invoices for specific customer
 * - /invoices?currency=EUR - Show EUR invoices only
 * - /invoices?issue_date_from=2025-01-01 - Invoices from date
 *
 * Leads:
 * - /leads?status=qualified - Show qualified leads
 * - /leads?source=website - Leads from website
 *
 * Companies:
 * - /companies?is_customer=true - Show only customers
 * - /companies?country=CZ - Show Czech companies
 */
export const QuickLinksDemo = () => {
  const navigate = useNavigate();

  const quickLinks = [
    {
      label: 'Moje aktivní obchody',
      url: '/deals?assigned_to=me&status=in_progress',
      color: 'blue',
      description: 'Obchody přiřazené mně ve stavu "V realizaci"',
    },
    {
      label: 'Nezaplacené faktury',
      url: '/invoices?status=sent,viewed,partially_paid',
      color: 'red',
      description: 'Všechny odeslané nezaplacené faktury',
    },
    {
      label: 'Potvrzené obchody',
      url: '/deals?status=confirmed',
      color: 'green',
      description: 'Obchody ve stavu "Potvrzeno"',
    },
    {
      label: 'Po splatnosti',
      url: '/invoices?status=overdue',
      color: 'failure',
      description: 'Faktury po splatnosti',
    },
    {
      label: 'Kvalifikované leady',
      url: '/leads?status=qualified',
      color: 'purple',
      description: 'Leady ve stavu "Kvalifikováno"',
    },
    {
      label: 'EUR faktury',
      url: '/invoices?currency=EUR',
      color: 'yellow',
      description: 'Faktury v měně EUR',
    },
    {
      label: 'Dokončené obchody tento měsíc',
      url: `/deals?status=completed&date_from=${new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]}`,
      color: 'green',
      description: 'Dokončené obchody od začátku měsíce',
    },
    {
      label: 'Čeští zákazníci',
      url: '/companies?country=CZ&is_customer=true',
      color: 'blue',
      description: 'Firmy z ČR označené jako zákazníci',
    },
  ];

  return (
    <Card>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">Rychlé filtry</h3>
        <HiExternalLink className="h-5 w-5 text-gray-400" />
      </div>
      <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
        Příklady použití URL parametrů pro filtrování. Kliknutím otevřete filtrovaný seznam.
      </p>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        {quickLinks.map((link, index) => (
          <div key={index}>
            <Button
              size="sm"
              color={link.color}
              onClick={() => navigate(link.url)}
              className="w-full"
            >
              {link.label}
            </Button>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {link.description}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
        <h4 className="text-sm font-semibold mb-2">Jak vytvořit vlastní filtrované odkazy:</h4>
        <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded-lg text-xs font-mono">
          <p className="mb-2 text-gray-700 dark:text-gray-300">
            {`<a href="/deals?status=confirmed&assigned_to=1">`}
          </p>
          <p className="mb-2 text-gray-700 dark:text-gray-300">
            {`<a href="/invoices?currency=EUR&status=paid">`}
          </p>
          <p className="text-gray-700 dark:text-gray-300">
            {`<Button onClick={() => navigate('/deals?company_id=5')}>`}
          </p>
        </div>
        <p className="text-xs text-gray-600 dark:text-gray-400 mt-2">
          ✅ URL parametry se automaticky předávají backendu jako filtry.
          <br />
          ✅ Funguje na /deals, /invoices, /leads, /companies a dalších.
          <br />
          ✅ Můžete kombinovat více parametrů oddělených &.
        </p>
      </div>
    </Card>
  );
};
