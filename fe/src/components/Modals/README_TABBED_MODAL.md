# TabbedFormModal - Generic Configuration Guide

## Overview

The `TabbedFormModal` component has been refactored to be fully generic and configurable. Instead of hardcoded tabs for Notes and Activities, you can now configure any number of tabs with custom components.

## Basic Usage

### Option 1: New Tabs Configuration (Recommended)

```javascript
import { HiDocumentText, HiChatAlt, HiLightningBolt, HiClock } from 'react-icons/hi';
import { NotesPanel } from '../components/Notes/NotesPanel';
import { ActivityPanel } from '../components/Activity/ActivityPanel';
import { CustomPanel } from '../components/CustomPanel';

const tableConfig = {
  // ... other config
  modalConfig: {
    useTabbedModal: true,
    entityType: 'deal', // or 'lead', 'company', etc.
    tabs: [
      {
        key: 'form',
        label: 'Detail',
        icon: HiDocumentText,
        type: 'form',        // Built-in type for the main form
        alwaysShow: true,    // Show even in create mode
      },
      {
        key: 'notes',
        label: 'Poznámky',
        icon: HiChatAlt,
        component: NotesPanel,
        requiresId: true,    // Only show when record has been saved
      },
      {
        key: 'activities',
        label: 'Aktivity',
        icon: HiLightningBolt,
        component: ActivityPanel,
        requiresId: true,
      },
      {
        key: 'custom',
        label: 'Custom Tab',
        icon: HiClock,
        component: CustomPanel,
        requiresId: true,
        props: {             // Optional: pass custom props to component
          customProp: 'value',
        },
      },
    ],
  },
};
```

### Option 2: Legacy Configuration (Backward Compatible)

```javascript
const tableConfig = {
  modalConfig: {
    useTabbedModal: true,
    entityType: 'deal',
    enableNotes: true,      // DEPRECATED but still works
    enableActivities: true, // DEPRECATED but still works
  },
};
```

## Tab Configuration Properties

Each tab object supports the following properties:

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| `key` | string | Yes | Unique identifier for the tab |
| `label` | string | Yes | Display label for the tab |
| `icon` | Component | Yes | React Icons component for the tab icon |
| `type` | string | Conditional | Use `'form'` for the built-in form tab |
| `component` | Component | Conditional | React component to render (for custom tabs) |
| `alwaysShow` | boolean | No | Show tab in both create and edit mode (default: false) |
| `requiresId` | boolean | No | Only show when editing existing record (default: false) |
| `props` | object | No | Custom props to pass to the component |

## Tab Types

### 1. Form Tab (Built-in)

The form tab is required and should always be the first tab:

```javascript
{
  key: 'form',
  label: 'Detail',
  icon: HiDocumentText,
  type: 'form',
  alwaysShow: true,
}
```

### 2. Custom Component Tab

Any custom React component can be used as a tab:

```javascript
{
  key: 'custom',
  label: 'My Custom Tab',
  icon: HiClock,
  component: MyCustomComponent,
  requiresId: true,
  props: {
    customProp: 'value',
  },
}
```

Your custom component will receive these props:
- `entityType`: The entity type (e.g., 'deal', 'lead')
- `entityId`: The ID of the current record
- `item`: The full item object
- Any additional props from the `props` field

Example custom component:

```javascript
export const MyCustomComponent = ({ entityType, entityId, item, customProp }) => {
  // Your component logic
  return (
    <div>
      <h3>Custom Panel for {entityType}</h3>
      <p>Record ID: {entityId}</p>
      <p>Custom Prop: {customProp}</p>
    </div>
  );
};
```

## Visibility Logic

### alwaysShow

When `alwaysShow: true`, the tab is visible in both create and edit modes.

Use this for:
- The main form tab
- Any tab that doesn't require a saved record

### requiresId

When `requiresId: true`, the tab is only visible in edit mode (when the record has an ID).

Use this for:
- Notes panel (can't add notes to unsaved record)
- Activities panel
- Related records panels
- Any tab that needs a saved record ID

### Default Behavior

If neither `alwaysShow` nor `requiresId` is set, the tab follows default visibility rules.

## Complete Example

See `/mnt/c/kerberos/fe/src/pages/DealsPage.jsx` for a complete working example.

```javascript
import { HiDocumentText, HiChatAlt, HiLightningBolt } from 'react-icons/hi';
import { NotesPanel } from '../components/Notes/NotesPanel';
import { ActivityPanel } from '../components/Activity/ActivityPanel';

const tableConfig = {
  title: 'Správa objednávek',
  formModal: {
    size: '8xl',
  },
  modalConfig: {
    useTabbedModal: true,
    entityType: 'deal',
    tabs: [
      {
        key: 'form',
        label: 'Detail',
        icon: HiDocumentText,
        type: 'form',
        alwaysShow: true,
      },
      {
        key: 'notes',
        label: 'Poznámky',
        icon: HiChatAlt,
        component: NotesPanel,
        requiresId: true,
      },
      {
        key: 'activities',
        label: 'Aktivity',
        icon: HiLightningBolt,
        component: ActivityPanel,
        requiresId: true,
      },
    ],
  },
  columns: [
    // ... your columns
  ],
  // ... rest of config
};
```

## Migration Guide

### From Old enableNotes/enableActivities

**Before:**
```javascript
modalConfig: {
  useTabbedModal: true,
  entityType: 'deal',
  enableNotes: true,
  enableActivities: true,
}
```

**After:**
```javascript
modalConfig: {
  useTabbedModal: true,
  entityType: 'deal',
  tabs: [
    {
      key: 'form',
      label: 'Detail',
      icon: HiDocumentText,
      type: 'form',
      alwaysShow: true,
    },
    {
      key: 'notes',
      label: 'Poznámky',
      icon: HiChatAlt,
      component: NotesPanel,
      requiresId: true,
    },
    {
      key: 'activities',
      label: 'Aktivity',
      icon: HiLightningBolt,
      component: ActivityPanel,
      requiresId: true,
    },
  ],
}
```

Note: The old `enableNotes` and `enableActivities` props still work for backward compatibility, but using the `tabs` configuration is recommended.

## Adding New Tabs to Existing Configuration

To add a new tab to an existing page:

1. Import your component and icon:
```javascript
import { HiClock } from 'react-icons/hi';
import { TimelinePanel } from '../components/Timeline/TimelinePanel';
```

2. Add to the tabs array in modalConfig:
```javascript
modalConfig: {
  useTabbedModal: true,
  entityType: 'deal',
  tabs: [
    // ... existing tabs
    {
      key: 'timeline',
      label: 'Historie',
      icon: HiClock,
      component: TimelinePanel,
      requiresId: true,
    },
  ],
}
```

That's it! The new tab will automatically appear in the modal when editing records.

## Benefits of the New Approach

1. **Fully Generic**: No hardcoded tabs - configure exactly what you need
2. **Flexible**: Easy to add, remove, or reorder tabs
3. **Reusable**: Same configuration pattern across all pages
4. **Type-Safe**: Clear structure for tab configuration
5. **Backward Compatible**: Old enableNotes/enableActivities props still work
6. **Extensible**: Add custom components with custom props easily
7. **Conditional Rendering**: Control when tabs appear (create vs edit mode)
