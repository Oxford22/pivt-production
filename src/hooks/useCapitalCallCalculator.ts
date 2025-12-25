import { useState, useCallback } from 'react';
import { CapitalCall, LPAllocation, Fund } from '@/lib/palantir/treasury-types';

// Mock fund data
const mockFunds: Fund[] = [
  {
    fundId: 'fund-001',
    fundName: 'Growth Equity Fund IV',
    totalCommitment: 2500000000,
    calledCapital: 1875000000,
    uncalledCapital: 625000000,
    lpCount: 147,
    vintage: 2022,
  },
  {
    fundId: 'fund-002',
    fundName: 'Buyout Fund VII',
    totalCommitment: 5000000000,
    calledCapital: 2500000000,
    uncalledCapital: 2500000000,
    lpCount: 203,
    vintage: 2023,
  },
];

// Generate mock LP data
function generateMockLPs(fundId: string, count: number): LPAllocation[] {
  const lpNames = [
    'CalPERS', 'CalSTRS', 'NY State Common', 'Texas Teachers', 'UTIMCO',
    'Yale Endowment', 'Harvard Management', 'Stanford Management', 'MIT Investment',
    'Apollo Global', 'BlackRock', 'Vanguard', 'Fidelity', 'T. Rowe Price',
    'Ontario Teachers', 'CPPIB', 'GIC Singapore', 'Temasek', 'ADIA',
    'KKR', 'Carlyle', 'Blackstone', 'TPG', 'Warburg Pincus',
  ];

  const allocations: LPAllocation[] = [];
  let remainingPct = 100;

  for (let i = 0; i < count; i++) {
    const isLast = i === count - 1;
    const pct = isLast ? remainingPct : Math.min(remainingPct, Math.random() * 5 + 0.2);
    remainingPct -= pct;

    allocations.push({
      lpId: `lp-${fundId}-${i.toString().padStart(3, '0')}`,
      lpName: lpNames[i % lpNames.length] + (i >= lpNames.length ? ` ${Math.floor(i / lpNames.length) + 1}` : ''),
      commitment: 0, // Will be calculated
      proRataPercentage: pct,
      callAmount: 0, // Will be calculated
      fundingStatus: 'pending',
    });
  }

  return allocations;
}

export function useFunds() {
  const [funds] = useState<Fund[]>(mockFunds);
  const [isLoading] = useState(false);
  return { funds, isLoading };
}

export function useCapitalCallCalculator() {
  const [isCalculating, setIsCalculating] = useState(false);
  const [capitalCall, setCapitalCall] = useState<CapitalCall | null>(null);

  // Simulates Palantir AIP Function: calculate_pro_rata(fund_id, amount)
  const calculateProRata = useCallback(async (
    fundId: string,
    totalAmount: number,
    purpose: string
  ): Promise<CapitalCall> => {
    setIsCalculating(true);

    // Simulate AIP processing
    await new Promise(resolve => setTimeout(resolve, 1800));

    const fund = mockFunds.find(f => f.fundId === fundId);
    if (!fund) throw new Error('Fund not found');

    const lpAllocations = generateMockLPs(fundId, fund.lpCount).map(lp => ({
      ...lp,
      commitment: (fund.totalCommitment * lp.proRataPercentage) / 100,
      callAmount: (totalAmount * lp.proRataPercentage) / 100,
    }));

    const call: CapitalCall = {
      callId: `call-${Date.now()}`,
      fundId,
      fundName: fund.fundName,
      totalAmount,
      callDate: new Date().toISOString(),
      dueDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
      purpose,
      status: 'simulated',
      lpAllocations,
    };

    setCapitalCall(call);
    setIsCalculating(false);

    return call;
  }, []);

  const broadcastCall = useCallback(async (): Promise<void> => {
    if (!capitalCall) return;

    setCapitalCall(prev => prev ? { ...prev, status: 'broadcast' } : null);

    // Simulate sending notifications
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Start simulating funding receipts
    const updateFundingStatus = (index: number) => {
      if (index >= (capitalCall?.lpAllocations.length || 0)) {
        setCapitalCall(prev => prev ? { ...prev, status: 'completed' } : null);
        return;
      }

      setCapitalCall(prev => {
        if (!prev) return null;
        const updated = { ...prev };
        updated.lpAllocations = [...prev.lpAllocations];
        updated.lpAllocations[index] = {
          ...updated.lpAllocations[index],
          fundingStatus: 'funded',
          fundedAt: new Date().toISOString(),
          wireReference: `WIRE-${Date.now()}-${index}`,
        };
        updated.status = 'in_collection';
        return updated;
      });

      // Random delay between 100-500ms for next LP
      setTimeout(() => updateFundingStatus(index + 1), Math.random() * 400 + 100);
    };

    // Start funding simulation after broadcast
    setTimeout(() => updateFundingStatus(0), 500);
  }, [capitalCall]);

  const reset = useCallback(() => {
    setCapitalCall(null);
    setIsCalculating(false);
  }, []);

  return { calculateProRata, broadcastCall, capitalCall, isCalculating, reset };
}
