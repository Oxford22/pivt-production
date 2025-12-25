# PIVT Credit & Treasury
## A Steve Jobs Redesign

---

> "Design is not just what it looks like and feels like. Design is how it works."
> — Steve Jobs

---

# The Problem

You've built three products wearing the same ill-fitting suit. M&A, Credit, Treasury—each crammed into dashboard templates that serve none of them.

Jobs would pick up your app, look at it for ten seconds, and ask:

**"What is this? What's the ONE thing it does?"**

Your current answer: "Well, it manages credit facilities, monitors covenants, tracks capital calls, handles distributions, provides LP portals, does fraud detection, analytics, imports..."

That's not an answer. That's a feature list. And feature lists are the enemy of great design.

---

# The Jobs Principles

Before any screen, internalize these:

### 1. One Thing Per Screen
Every screen answers ONE question. Not three. Not five. One.

### 2. The First Thing You See Is The Only Thing That Matters
If someone glances at the screen for two seconds, what do they know? That's your design.

### 3. Typography Is The Interface
No icons explaining what things are. No badges. No pills. The words themselves—their size, weight, placement—tell you everything.

### 4. Whitespace Is Not Empty
Whitespace is the frame that makes the content precious. Cramming is fear. Breathing is confidence.

### 5. Delete Until It Hurts
If you can remove something and the product still works, remove it. Then remove something else.

### 6. No Modes, No Settings, No Preferences
The product should just work. The right thing should be obvious. If users need to configure, you've failed.

---

# CREDIT

## The One Question

A credit officer has one question when they open this app:

**"Who needs my attention right now?"**

Not "what's my portfolio composition." Not "show me analytics." Not "let me browse borrowers."

**Who needs attention. Right now.**

Everything flows from that.

---

## Screen 1: PORTFOLIO

This is the only screen most users see most days.

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│                              Credit                                         │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│                           $225.5M                                           │
│                          outstanding                                        │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

Wait. That's just one number.

Yes. That's the point.

When there's nothing wrong, there's nothing to show. The number is your portfolio. It's healthy. Move on with your day.

But when something IS wrong:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│                                                                             │
│                                                                             │
│                              Credit                                         │
│                                                                             │
│                                                                             │
│                           $225.5M                                           │
│                          outstanding                                        │
│                                                                             │
│                                                                             │
│                                                                             │
│  ─────────────────────────────────────────────────────────────────────────  │
│                                                                             │
│                                                                             │
│                                                                             │
│                         Retail Brands Group                                 │
│                             is in breach                                    │
│                                                                             │
│                                                                             │
│                    Fixed Charge Coverage Ratio                              │
│                      0.95x actual vs 1.10x required                         │
│                                                                             │
│                                                                             │
│                              $45.0M                                         │
│                            at risk                                          │
│                                                                             │
│                                                                             │
│                                                                             │
│                            Review                                           │
│                                                                             │
│                                                                             │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

**What Jobs would say:** "The breach IS the screen. Don't put it in a card. Don't put it in a table. It IS the entire interface until you deal with it."

---

## The Hierarchy of Attention

When there are multiple issues, stack them by severity:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│                              Credit                                         │
│                                                                             │
│                           $225.5M                                           │
│                          outstanding                                        │
│                                                                             │
│                                                                             │
│  ─────────────────────────────────────────────────────────────────────────  │
│                                                                             │
│                                                                             │
│                         Retail Brands Group                                 │
│                               breach                                        │
│                                                                             │
│                    Fixed Charge Coverage · 0.95x vs 1.10x                   │
│                    Minimum EBITDA · $10.2M vs $12M                          │
│                                                                             │
│                              $45.0M                                         │
│                                                                             │
│                                                                             │
│  ─────────────────────────────────────────────────────────────────────────  │
│                                                                             │
│                                                                             │
│                         TechFlow Solutions                                  │
│                              warning                                        │
│                                                                             │
│                    Interest Coverage · 2.15x vs 2.00x                       │
│                    Headroom: 7.5%                                           │
│                                                                             │
│                              $68.5M                                         │
│                                                                             │
│                                                                             │
│  ─────────────────────────────────────────────────────────────────────────  │
│                                                                             │
│                                                                             │
│                    3 borrowers healthy · $112.0M                            │
│                                                                             │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

**Notice what's NOT here:**
- No sidebar
- No cards with shadows
- No colored badges
- No icons
- No "View Details" buttons
- No filters or search

Just the truth, in order of importance.

Touch "Retail Brands Group" to go deeper. Touch "3 borrowers healthy" to see them. The interface is the content.

---

## Screen 2: BORROWER

When you touch a borrower, you see their facility. One facility. If they have multiple, you pick which one.

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│                              ← Credit                                       │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│                       Apex Manufacturing Co.                                │
│                                                                             │
│                         ABL Revolver                                        │
│                         JPMorgan Chase                                      │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│                              $32.0M                                         │
│                           outstanding                                       │
│                                                                             │
│                              $18.0M                                         │
│                            available                                        │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│               ████████████████████████████████░░░░░░░░░░░░░░░              │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

Scroll down to see covenants:

```
│                                                                             │
│                                                                             │
│                                                                             │
│                           Covenants                                         │
│                                                                             │
│                                                                             │
│                                                                             │
│                     Fixed Charge Coverage                                   │
│                                                                             │
│                            1.35x                                            │
│                          current                                            │
│                                                                             │
│               ░░░░░░░░░░░░░░░░████████████████                              │
│                           1.10x            1.35x                            │
│                         required                                            │
│                                                                             │
│                                                                             │
│                                                                             │
│                       Total Leverage                                        │
│                                                                             │
│                            2.85x                                            │
│                          current                                            │
│                                                                             │
│               ████████████████████████████░░░░░░                            │
│                                       2.85x  3.50x                          │
│                                             maximum                         │
│                                                                             │
│                                                                             │
│                                                                             │
│                        Minimum EBITDA                                       │
│                                                                             │
│                           $14.2M                                            │
│                          current                                            │
│                                                                             │
│               ░░░░░░░░░░░░░░░████████████████████                           │
│                          $12M              $14.2M                           │
│                        required                                             │
│                                                                             │
│                                                                             │
```

**The covenant visualization:**

Jobs would insist on ONE visual language for covenants. A horizontal bar where:
- The required threshold is marked
- Your current position is marked
- You instantly see: "How close am I to trouble?"

No tables. No "Compliant" badges. Just a bar that shows the truth.

---

## Screen 3: TEST

When you run a covenant test, the result is a simple verdict:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│                              ← Apex Manufacturing                           │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│                           All covenants                                     │
│                             passing                                         │
│                                                                             │
│                                                                             │
│                        as of December 24, 2025                              │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│                    Fixed Charge Coverage      1.35x      passing            │
│                    Total Leverage             2.85x      passing            │
│                    Minimum EBITDA            $14.2M      passing            │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│                            Download                                         │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

If failing:

```
│                                                                             │
│                                                                             │
│                                                                             │
│                           2 covenants                                       │
│                             failing                                         │
│                                                                             │
│                                                                             │
│                        as of December 24, 2025                              │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│                    Fixed Charge Coverage      0.95x      failing            │
│                    Minimum EBITDA            $10.2M      failing            │
│                    Total Leverage             2.85x      passing            │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│                       Initiate Waiver                                       │
│                                                                             │
│                         Call Loan                                           │
│                                                                             │
│                                                                             │
```

**Notice:** The failing covenants are listed first. The action buttons appear only when there's a failure. No button pollution when everything is fine.

---

## What We Deleted

Your current Credit module has:

- Dashboard with 6 metric cards
- Facilities list with columns
- Covenant Monitoring as separate page
- Import wizards
- Analytics page
- Deal Management
- "Gotham Fraud Detection"

**We deleted all of it.**

What remains:
1. Portfolio (who needs attention)
2. Borrower (one facility's truth)
3. Test (the verdict)

Three screens. That's a product.

---

# TREASURY

## The One Question

A treasury operator has one question:

**"Is money moving correctly?"**

Not "what's my AUM." Not "show me fund performance." Not "LP analytics."

**Is money moving correctly. Right now.**

---

## Screen 1: TREASURY

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│                             Treasury                                        │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│                            $45.0M                                           │
│                             cash                                            │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│                  $12.0M coming in          $8.0M going out                  │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

That's it. Cash position. What's coming. What's going.

When there's attention needed:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│                                                                             │
│                             Treasury                                        │
│                                                                             │
│                                                                             │
│                            $45.0M                                           │
│                             cash                                            │
│                                                                             │
│                                                                             │
│                  $12.0M coming in          $8.0M going out                  │
│                                                                             │
│                                                                             │
│  ─────────────────────────────────────────────────────────────────────────  │
│                                                                             │
│                                                                             │
│                                                                             │
│                         Capital Call #13                                    │
│                       Growth Equity Fund IV                                 │
│                                                                             │
│                                                                             │
│                            $42.5M                                           │
│                           65% funded                                        │
│                                                                             │
│                                                                             │
│               ████████████████████████████████████░░░░░░░░░░░░░░░          │
│                                                                             │
│                                                                             │
│                       3 LPs overdue · $6.1M                                 │
│                                                                             │
│                                                                             │
│                            Remind                                           │
│                                                                             │
│                                                                             │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

**The rule:** If no one is overdue, don't show the capital call. The absence of problems is peace, not a missing feature.

---

## Screen 2: CALL

When you touch a capital call:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│                              ← Treasury                                     │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│                         Capital Call #13                                    │
│                       Growth Equity Fund IV                                 │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│                            $42.5M                                           │
│                                                                             │
│                                                                             │
│                                                                             │
│               ████████████████████████████████████░░░░░░░░░░░░░░░          │
│                                                                             │
│                          $27.6M received                                    │
│                          $14.9M pending                                     │
│                                                                             │
│                                                                             │
│                                                                             │
│                       Due January 14, 2025                                  │
│                           21 days                                           │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

Scroll for LPs:

```
│                                                                             │
│                                                                             │
│                                                                             │
│                            Overdue                                          │
│                                                                             │
│                                                                             │
│                                                                             │
│              Evergreen Capital                    $3.2M                     │
│              notified Dec 15 · no response                                  │
│                                                                             │
│                           Remind                                            │
│                                                                             │
│                                                                             │
│              Horizon Partners                     $2.1M                     │
│              notified Dec 15 · no response                                  │
│                                                                             │
│                           Remind                                            │
│                                                                             │
│                                                                             │
│              Blue Sky LP                          $1.5M                     │
│              notified Dec 15 · no response                                  │
│                                                                             │
│                           Remind                                            │
│                                                                             │
│                                                                             │
│                                                                             │
│                         Remind All                                          │
│                                                                             │
│                                                                             │
│                                                                             │
│  ─────────────────────────────────────────────────────────────────────────  │
│                                                                             │
│                                                                             │
│                            Funded                                           │
│                                                                             │
│                                                                             │
│              Sequoia Capital                      $8.2M                     │
│              Dec 20                                                         │
│                                                                             │
│              a16z Growth                          $5.4M                     │
│              Dec 21                                                         │
│                                                                             │
│              Tiger Global                         $4.1M                     │
│              Dec 22                                                         │
│                                                                             │
│                                                                             │
│              + 15 more                                                      │
│                                                                             │
│                                                                             │
```

**Notice:** Overdue comes first. Always. Funded is collapsed. You don't need to see the people who did what they were supposed to do.

---

## Screen 3: DISTRIBUTION

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│                              ← Treasury                                     │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│                          Distribution                                       │
│                       Opportunity Fund II                                   │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│                            $4.2M                                            │
│                         to 32 LPs                                           │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│               ████████████████████████████████████████████████             │
│                                                                             │
│                          processing                                         │
│                       28 of 32 complete                                     │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

If there's a problem:

```
│                                                                             │
│                                                                             │
│                            $4.2M                                            │
│                         to 32 LPs                                           │
│                                                                             │
│                                                                             │
│               ████████████████████████████████████░░░░░░░░                 │
│                                                                             │
│                           4 failed                                          │
│                                                                             │
│                                                                             │
│  ─────────────────────────────────────────────────────────────────────────  │
│                                                                             │
│                                                                             │
│              Evergreen Capital                   $420,000                   │
│              invalid bank account                                           │
│                                                                             │
│                            Fix                                              │
│                                                                             │
│                                                                             │
│              Horizon Partners                    $315,000                   │
│              wire rejected by receiving bank                                │
│                                                                             │
│                           Retry                                             │
│                                                                             │
│                                                                             │
```

---

## What We Deleted

Your current Treasury module has:

- Dashboard with Total AUM, Average IRR, Pending Calls, LP Response Rate
- Fund Overview
- Capital Calls list
- Distributions list
- LP Portal link
- Sub-Line Manager (?)
- Analytics
- Cash Flow Trends chart
- Call Status donut chart
- Quick Actions bar

**We deleted all of it.**

What remains:
1. Treasury (cash + what needs attention)
2. Call (one capital call's status)
3. Distribution (one distribution's status)

Three screens. That's a product.

---

# LP PORTAL

## The One Question

An LP has one question:

**"What's my money doing?"**

Not "what's the fund's IRR." Not "vintage analysis." Not "cash flow forecast."

**What's MY money doing.**

---

## Screen 1: MY MONEY

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│                       Evergreen Capital Partners                            │
│                       Growth Equity Fund IV                                 │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│                           $15.0M                                            │
│                         you've put in                                       │
│                                                                             │
│                                                                             │
│                            $3.5M                                            │
│                        you've gotten back                                   │
│                                                                             │
│                                                                             │
│                           $14.2M                                            │
│                         current value                                       │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

**Notice:** Human language. "You've put in." "You've gotten back." Not "Total Contributions" and "Total Distributions."

When there's something to do:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│                                                                             │
│                                                                             │
│                       Evergreen Capital Partners                            │
│                       Growth Equity Fund IV                                 │
│                                                                             │
│                                                                             │
│                                                                             │
│  ─────────────────────────────────────────────────────────────────────────  │
│                                                                             │
│                                                                             │
│                                                                             │
│                       $1,250,000 due                                        │
│                        January 14                                           │
│                                                                             │
│                                                                             │
│                    Capital Call #13 · TechCo Series B                       │
│                                                                             │
│                                                                             │
│                             Fund                                            │
│                                                                             │
│                                                                             │
│                                                                             │
│  ─────────────────────────────────────────────────────────────────────────  │
│                                                                             │
│                                                                             │
│                                                                             │
│                           $15.0M                                            │
│                         you've put in                                       │
│                                                                             │
│                            $3.5M                                            │
│                        you've gotten back                                   │
│                                                                             │
│                           $14.2M                                            │
│                         current value                                       │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

**The action item takes over the top of the screen.** It doesn't hide in a banner. It doesn't compete with metrics. It IS the screen until dealt with.

---

## Screen 2: HISTORY

Scroll down for what's happened:

```
│                                                                             │
│                                                                             │
│                                                                             │
│                           History                                           │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│              Dec 14        +$1,500,000                                      │
│              distribution                                                   │
│                                                                             │
│                                                                             │
│              Oct 31         $2,500,000                                      │
│              capital call #12 · funded                                      │
│                                                                             │
│                                                                             │
│              Sep 14        +$2,000,000                                      │
│              distribution                                                   │
│                                                                             │
│                                                                             │
│              Jun 30         $3,000,000                                      │
│              capital call #11 · funded                                      │
│                                                                             │
│                                                                             │
│              Mar 15        +$500,000                                        │
│              distribution                                                   │
│                                                                             │
│                                                                             │
│                                                                             │
```

**Notice:** Plus signs for money coming TO the LP. No sign for money going FROM the LP. Visual clarity without color coding.

---

## Screen 3: DOCUMENTS

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│                              ← My Money                                     │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│                           Documents                                         │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│              Q3 2024 Quarterly Report                                       │
│              October 14, 2024                                               │
│                                                                             │
│                                                                             │
│              Capital Account Statement                                      │
│              October 14, 2024                                               │
│                                                                             │
│                                                                             │
│              2023 K-1                                                       │
│              March 14, 2024                                                 │
│                                                                             │
│                                                                             │
│              Subscription Agreement                                         │
│              January 15, 2022                                               │
│                                                                             │
│                                                                             │
│              Private Placement Memorandum                                   │
│              January 15, 2022                                               │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

Touch any document to download. No download icons. No buttons. The document name IS the button.

---

# THE NAVIGATION

Jobs would never accept your current navigation. M&A / Credit / Treasury / Admin in a top bar, then a different sidebar for each product, then sub-navigation within pages.

**The Jobs navigation:**

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│                                                                             │
│                              PIVT                                           │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│                               M&A                                           │
│                                                                             │
│                                                                             │
│                              Credit                                         │
│                                                                             │
│                                                                             │
│                             Treasury                                        │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

That's the home screen. Three products. Touch one.

Once inside a product, navigation is simply "← Back" in the top left. There's no sidebar. There's no tabs. You're either looking at the main screen, or you've drilled into something and you can go back.

**The hierarchy:**

```
PIVT
├── M&A
│   ├── Portfolio (deals + blockers)
│   │   ├── Deal (one deal's truth)
│   │   │   ├── Money (waterfall)
│   │   │   └── Proof (chain of custody)
│   │   └── System (ontology - hidden unless needed)
│
├── Credit
│   ├── Portfolio (borrowers by risk)
│   │   ├── Borrower (one facility)
│   │   │   └── Test (covenant result)
│
├── Treasury
│   ├── Cash (position + attention)
│   │   ├── Call (one capital call)
│   │   └── Distribution (one distribution)
│
└── LP Portal (separate app)
    ├── My Money (position + action required)
    │   ├── History (transactions)
    │   └── Documents
```

**Total navigation items visible at any time: 1** (the back button, when applicable)

---

# THE TYPOGRAPHY

Jobs obsessed over typography. So should you.

## The Type Scale

```
Product Name          48px    Light      PIVT
Section Title         32px    Light      Credit
Hero Number           72px    Light      $225.5M
Hero Label            18px    Regular    outstanding
Attention Item        24px    Medium     Retail Brands Group
Attention State       18px    Regular    is in breach
Detail Label          14px    Regular    Fixed Charge Coverage
Detail Value          14px    Medium     0.95x vs 1.10x
List Item             16px    Regular    Sequoia Capital
List Amount           16px    Medium     $8.2M
List Date             14px    Regular    Dec 20
Button                16px    Medium     Remind
```

## The Type Hierarchy

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│                              Credit ←── Product (48px Light)                │
│                                                                             │
│                           $225.5M ←── Hero Number (72px Light)              │
│                          outstanding ←── Hero Label (18px Regular)          │
│                                                                             │
│  ─────────────────────────────────────────────────────────────────────────  │
│                                                                             │
│                                                                             │
│                   Retail Brands Group ←── Attention Item (24px Medium)      │
│                         is in breach ←── Attention State (18px Regular)     │
│                                                                             │
│              Fixed Charge Coverage · 0.95x vs 1.10x ←── Detail (14px)       │
│                                                                             │
│                            $45.0M ←── Amount (24px Medium)                  │
│                                                                             │
│                                                                             │
│                            Review ←── Button (16px Medium)                  │
│                                                                             │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

## The Font

San Francisco. Apple's system font. Or Inter as a fallback.

Never: 
- Bold (use Medium for emphasis)
- Italics (ever)
- All caps (except tiny labels)
- Colored text for emphasis (only for status: red for breach, amber for warning)

---

# THE COLOR

Jobs used color sparingly. So should you.

## The Palette

```
Background            #000000    Pure black
Surface               #000000    Same as background (no cards)
Text Primary          #FFFFFF    White
Text Secondary        #86868B    Apple's gray
Text Tertiary         #6E6E73    Darker gray

Divider               #1D1D1F    Nearly invisible

Breach / Error        #FF453A    Apple's red
Warning               #FFD60A    Apple's yellow  
Success / Healthy     #30D158    Apple's green
Action / Link         #0A84FF    Apple's blue
```

## How Color Is Used

Color is ONLY used for:
1. Status indication (breach = red, warning = yellow, healthy = green)
2. Interactive elements (buttons = blue)
3. Positive money (distributions = green)

**Never:**
- Colored backgrounds on cards
- Gradient anything
- Multiple colors competing
- Color-coded categories

---

# THE SPACING

Jobs understood that whitespace is not empty. It's the frame.

## The Grid

```
Base unit: 8px

Tiny:       8px     (between related elements)
Small:      16px    (between items in a list)
Medium:     24px    (between sections within a screen)
Large:      48px    (between major sections)
Huge:       96px    (top/bottom padding on screens)
```

## The Screen Structure

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│     96px                                                                    │
│                                                                             │
│                              Product Name                                   │
│                                                                             │
│     48px                                                                    │
│                                                                             │
│                            Hero Content                                     │
│                                                                             │
│     48px                                                                    │
│                                                                             │
│  ─────────────────────────────────────────────────────────────────────────  │
│                                                                             │
│     24px                                                                    │
│                                                                             │
│                          Section Content                                    │
│                                                                             │
│     24px                                                                    │
│                                                                             │
│  ─────────────────────────────────────────────────────────────────────────  │
│                                                                             │
│     24px                                                                    │
│                                                                             │
│                          Section Content                                    │
│                                                                             │
│     96px                                                                    │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

# THE INTERACTIONS

## Touch, Don't Click

Everything is a touch target. No hover states (they don't exist on touch devices). No dropdown menus. No right-click.

## Direct Manipulation

Instead of "View Details" buttons, the content IS the button. Touch "Retail Brands Group" to see it. Touch "$45.0M" to see its breakdown.

## Swipe to Act

On mobile, swipe left on a list item to reveal destructive actions (delete, archive). Swipe right for constructive actions (approve, remind).

## The Button

One button per screen. Maximum two. If you have three buttons, you have too many decisions.

The button is:
- Centered
- Full width on mobile, 200px minimum on desktop
- 48px tall
- Rounded corners (12px radius)
- Blue for primary action
- No icon

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│                                                                             │
│                            Review                                           │
│                                                                             │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

# WHAT WE KILLED

## Credit (Deleted)

- Dashboard with metric cards → Replaced with one number
- Facilities list view → Replaced with risk-ordered attention list
- Covenant Monitoring page → Integrated into borrower view
- Analytics → Deleted entirely
- Import wizards → One button: "Add Borrower"
- Gotham Fraud Detection → Deleted entirely (fraud signals are inline)
- Export buttons → One "Download" button when relevant
- Search and filters → Deleted (if you have so many borrowers you need search, the design has failed)

## Treasury (Deleted)

- Dashboard with AUM, IRR, LP Response Rate → Replaced with cash position
- Fund Overview → Deleted (funds appear only as context on calls/distributions)
- Capital Calls list → Replaced with attention-based view
- Distributions list → Same
- Sub-Line Manager → Deleted (what even was this?)
- Analytics → Deleted entirely
- Cash Flow Trends chart → Deleted (charts are for analysts, not operators)
- Call Status donut → Deleted (progress bars only)
- Quick Actions bar → Deleted (actions are contextual)

## LP Portal (Deleted)

- Dashboard with NAV, TVPI, DPI, IRR → Replaced with three numbers in human language
- Capital Account Summary with progress bars → Simplified
- Tabs (Overview, Transactions, Documents) → Scroll instead of tab
- Action Required banner → Made it the FIRST thing, not a banner
- Recent Transactions / Recent Documents split → Combined into chronological history

---

# BUILD PRIORITIES

## Week 1-2: The Core Screens

### Credit
- [ ] Portfolio screen (one number + attention list)
- [ ] Borrower screen (facility + covenants as bars)
- [ ] Delete all current Credit pages

### Treasury  
- [ ] Cash screen (position + incoming/outgoing + attention)
- [ ] Call screen (progress + LP status)
- [ ] Delete all current Treasury pages

### LP Portal
- [ ] My Money screen (three numbers + action required)
- [ ] Delete all current LP Portal pages

## Week 3-4: The Details

### Credit
- [ ] Covenant test result screen
- [ ] Add Borrower flow (single screen)
- [ ] Waiver initiation

### Treasury
- [ ] Distribution screen
- [ ] New Call flow (single screen)
- [ ] Remind functionality

### LP Portal
- [ ] History view (scroll, not tabs)
- [ ] Documents view
- [ ] Fund action flow

## Week 5-6: Polish

- [ ] Typography refinement
- [ ] Spacing audit
- [ ] Animation (subtle, meaningful)
- [ ] Empty states
- [ ] Error states
- [ ] Loading states

---

# THE TEST

When you're done, apply the Jobs test:

**Pick up the product. Look at it for five seconds. Put it down.**

What do you know?

If the answer is "I know exactly what needs my attention and what to do about it," you've succeeded.

If the answer is "I see a dashboard with some metrics and a sidebar with some options," you've failed.

---

# THE ONE-LINERS

Every product needs a sentence that explains what it is.

**Credit:** "Who needs attention right now."

**Treasury:** "Is money moving correctly."

**LP Portal:** "What's your money doing."

If the screen doesn't answer that question instantly, redesign the screen.

---

> "Simple can be harder than complex. You have to work hard to get your thinking clean to make it simple. But it's worth it in the end because once you get there, you can move mountains."
> — Steve Jobs

---

*End of Specification*
