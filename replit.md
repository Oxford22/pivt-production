# PIVT - M&A Disbursement Platform

## Overview

PIVT (Private Investment Verification Technology) is a comprehensive private equity deal management platform designed to reduce M&A deal closing time from 60-90 days to under 24 hours. The platform provides AI-powered document processing, KYC verification, payment orchestration, and cryptographic audit trails for private equity transactions.

Key capabilities include:
- AI document extraction and classification (GPT-4.1-mini)
- PE metrics framework with 80+ financial metrics
- Multi-party payment execution and waterfall calculations
- Cryptographic proof chains for regulatory compliance
- Agent-based automation (Newton AI assistant)

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework**: React 18 with TypeScript, built using Vite

**UI Components**: 
- shadcn/ui component library built on Radix UI primitives
- TailwindCSS for styling with custom design tokens
- Framer Motion for animations
- React Flow (@xyflow/react) for graph visualizations

**State Management**:
- React Query (@tanstack/react-query) for server state
- Zustand for client state
- React Context for app-wide settings (AppModeContext, DealContext, DemoContext)

**Routing**: React Router DOM with protected routes and role-based navigation

**Design System**: Custom "Liquid Glass" design system with dark mode support, featuring continuous curvature (squircle) components and glassmorphism effects

### Backend Architecture

**Database**: Supabase (PostgreSQL) with:
- Event sourcing architecture for complete audit history
- Cryptographic proof chains (Merkle trees) for immutable records
- Row-level security for multi-tenant isolation

**Edge Functions**: 60+ Supabase Edge Functions handling:
- AI document classification and extraction
- Financial metric detection and discrepancy detection
- KYC/AML verification
- Payment execution staging
- Webhook event delivery

**AI Integration**: 
- GPT-4.1-mini for document extraction (85-100% confidence)
- 12 document type classifications (CIM, LOI, IC Memo, etc.)
- PE taxonomy with automatic rating calculation

### Data Models

**Core Entities**:
- `deals` - Central deal records with lifecycle management
- `documents` - Uploaded files with extraction metadata
- `recipients` - Shareholders and payment recipients
- `payments` - Payment staging and execution records

**Financial Data**:
- `metric_definitions` - 80+ PE taxonomy metrics
- `deal_financials` - Core financial metrics storage
- `metric_discrepancies` - Cross-document conflict detection
- `deal_insights` - AI-generated analysis

**Audit Infrastructure**:
- `proof_events` - Individual cryptographic events
- `proof_blocks` - Batched events with Merkle roots
- `proof_verifications` - Third-party verification records

### Authentication

Supabase Auth with:
- Email/password authentication
- OAuth providers
- API key authentication for programmatic access
- Role-based access control

## External Dependencies

### Third-Party Services

**Supabase**: Primary backend-as-a-service providing:
- PostgreSQL database
- Authentication
- Edge Functions (serverless)
- Real-time subscriptions
- File storage

**OpenAI**: GPT-4.1-mini for:
- Document classification
- Financial data extraction
- AI assistant (Newton)

### Key NPM Packages

**UI/Visualization**:
- `@radix-ui/*` - Accessible UI primitives
- `recharts` - Financial charts and analytics
- `@xyflow/react` - Deal ontology graph visualization
- `framer-motion` - Animations

**Utilities**:
- `date-fns` - Date formatting
- `zod` - Schema validation
- `react-hook-form` - Form management

**Integrations** (planned):
- Carta, Pulley, Shareworks - Cap table integrations
- Banking APIs for payment execution
- KYC/AML verification services

### Environment Configuration

Required environment variables:
- `VITE_SUPABASE_URL` - Supabase project URL
- `VITE_SUPABASE_ANON_KEY` - Supabase anonymous key
- OpenAI API key (configured in Supabase Edge Functions)