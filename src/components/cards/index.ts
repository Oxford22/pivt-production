/**
 * PIVT Card Components
 * 
 * Reusable card components with high-legibility color system
 * Following Apple-like design principles
 */

// Card Components
export { PartyCard, type PartyCardProps } from './PartyCard';
export { DocumentCard, type DocumentCardProps } from './DocumentCard';
export { MoneyCard, type MoneyCardProps } from './MoneyCard';
export { ProblemCard, type ProblemCardProps } from './ProblemCard';
export { DealCard, type DealCardProps } from './DealCard';

// Detail Panel
export { 
  DetailPanel, 
  type DetailPanelProps, 
  type DetailPanelItem,
  type PartyDetailData,
  type DocumentDetailData,
  type MoneyDetailData,
  type ProblemDetailData,
} from './DetailPanel';

// Spotlight Search
export { 
  SpotlightSearch, 
  useSpotlightSearch,
  type SpotlightSearchProps,
  type SearchableItem,
  type UseSpotlightSearchResult,
} from './SpotlightSearch';

// Color System
export { 
  COLORS, 
  type ColorKey,
  getPERatingColor,
  getPERatingLabel,
  getStatusColor,
  getSeverityColor,
  getConfidenceColor,
} from './colors';
