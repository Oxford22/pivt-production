# REPLIT FIX INSTRUCTIONS

## CRITICAL: The Deal Intelligence page is not working. Follow these steps exactly.

---

## PROBLEM 1: Route Not Added to App.tsx

The `/deal-intelligence` route may not be properly configured.

### FIX:
Open `src/App.tsx` and ensure this route exists inside the `<Routes>` component:

```tsx
import DealIntelligence from '@/pages/DealIntelligence';

// Inside <Routes>:
<Route path="/deal-intelligence" element={<DealIntelligence />} />
```

---

## PROBLEM 2: Missing Dependencies

Some dependencies may not be installed.

### FIX:
Run in Shell:
```bash
npm install framer-motion zustand lucide-react
```

---

## PROBLEM 3: Ontology Store Not Initialized

The ontology store needs sample data to display anything.

### FIX:
Verify these files exist and are correct:

1. `src/lib/pivt-ontology/deal-ontology-store.ts` - Must export:
   - `useDealOntologyStore` (Zustand store hook)
   - `currentDeal`, `parties`, `documents`, `moneyNodes`, `discrepancies` selectors
   - `getReadyAmount()`, `getBlockedAmount()` functions
   - `setDealOntology()` function

2. `src/lib/pivt-ontology/sample-deal-data.ts` - Must export:
   - `initializeSampleData()` function
   - `isOntologyEmpty()` function

3. `src/lib/pivt-ontology/deal-ontology-builder.ts` - Must export:
   - `formatCurrency()` function

---

## PROBLEM 4: TypeScript Errors

If there are TypeScript errors, check these common issues:

### FIX for missing types:
```bash
npm install -D @types/react @types/react-dom
```

### FIX for path alias issues:
Ensure `tsconfig.json` has:
```json
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```

And `vite.config.ts` has:
```ts
import path from 'path';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
```

---

## PROBLEM 5: AppLayout Component Missing

The DealIntelligence page imports `AppLayout`.

### FIX:
Ensure `src/components/AppLayout.tsx` exists and exports `AppLayout`.

If it doesn't exist, create a simple wrapper:
```tsx
// src/components/AppLayout.tsx
import React from 'react';

export function AppLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-gray-50">{children}</div>;
}
```

---

## PROBLEM 6: UI Components Missing

The page uses shadcn/ui components.

### FIX:
Ensure these exist in `src/components/ui/`:
- `button.tsx`
- `badge.tsx`
- `progress.tsx`
- `sheet.tsx`
- `scroll-area.tsx`

If missing, install shadcn components:
```bash
npx shadcn-ui@latest add button badge progress sheet scroll-area
```

---

## VERIFICATION STEPS

After making fixes:

1. **Restart the dev server:**
```bash
# Kill existing process
pkill -f vite
# Start fresh
npm run dev
```

2. **Check for errors in terminal**

3. **Navigate to:** `http://localhost:5173/deal-intelligence`

4. **Expected result:**
   - White background
   - "CloudMatrix Acquisition" title
   - Tab bar with: Overview, Parties, Documents, Payments, Issues
   - Stats showing $125.0M deal value
   - List of parties, documents, and payments
   - Clickable rows that open detail panels

---

## QUICK DEBUG

If page is blank, open browser DevTools (F12) → Console tab and look for errors.

Common errors and fixes:

| Error | Fix |
|-------|-----|
| `Cannot find module '@/lib/pivt-ontology/...'` | Check file paths exist |
| `useDealOntologyStore is not a function` | Check Zustand store exports |
| `formatCurrency is not defined` | Import from deal-ontology-builder |
| `AppLayout is not defined` | Create or import AppLayout component |

---

## FULL FILE LIST REQUIRED

These files MUST exist for Deal Intelligence to work:

```
src/
├── pages/
│   └── DealIntelligence.tsx          ← Main page (Apple design)
├── components/
│   ├── AppLayout.tsx                  ← Layout wrapper
│   └── ui/
│       ├── button.tsx
│       ├── badge.tsx
│       └── ... (shadcn components)
├── lib/
│   ├── utils.ts                       ← cn() utility
│   └── pivt-ontology/
│       ├── deal-ontology-store.ts     ← Zustand store
│       ├── deal-ontology-builder.ts   ← formatCurrency()
│       └── sample-deal-data.ts        ← Sample data initializer
└── App.tsx                            ← Must have route
```

---

## CONTACT

If issues persist, the problem is likely:
1. Missing files that weren't pulled from GitHub
2. TypeScript compilation errors
3. Missing npm dependencies

Run `npm install` and restart the dev server.
