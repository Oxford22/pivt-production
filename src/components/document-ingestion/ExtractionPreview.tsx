import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { 
  Building2, Calendar, DollarSign, Percent, 
  Users, Landmark, FileText 
} from "lucide-react";

interface Props {
  extraction: any;
  onClose: () => void;
}

export function ExtractionPreview({ extraction, onClose }: Props) {
  const data = extraction?.extractedData || extraction;
  const metadata = data?.dealMetadata;
  const recipients = data?.recipients || [];
  const tiers = data?.waterfallTiers || [];

  const formatCurrency = (value: number | undefined) => {
    if (!value) return '-';
    return new Intl.NumberFormat('en-US', { 
      style: 'currency', 
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value);
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[85vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Extracted Data
            <Badge variant="outline" className="ml-2">
              {extraction?.confidence || extraction?.extractedData?.confidence || '?'}% confidence
            </Badge>
          </DialogTitle>
          <DialogDescription>
            Review the AI-extracted information from your document
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="h-[65vh] pr-4">
          <div className="space-y-6">
            {/* Deal Metadata */}
            {metadata && Object.keys(metadata).length > 0 && (
              <div>
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <Building2 className="h-4 w-4" /> Deal Information
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  {metadata.dealName && (
                    <div className="p-3 bg-muted rounded-lg">
                      <span className="text-xs text-muted-foreground">Deal Name</span>
                      <p className="font-medium">{metadata.dealName}</p>
                    </div>
                  )}
                  {metadata.buyerName && (
                    <div className="p-3 bg-muted rounded-lg">
                      <span className="text-xs text-muted-foreground">Buyer</span>
                      <p className="font-medium">{metadata.buyerName}</p>
                    </div>
                  )}
                  {metadata.targetCompany && (
                    <div className="p-3 bg-muted rounded-lg">
                      <span className="text-xs text-muted-foreground">Target Company</span>
                      <p className="font-medium">{metadata.targetCompany}</p>
                    </div>
                  )}
                  {metadata.purchasePrice && (
                    <div className="p-3 bg-muted rounded-lg">
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <DollarSign className="h-3 w-3" /> Purchase Price
                      </span>
                      <p className="font-medium text-lg">{formatCurrency(metadata.purchasePrice)}</p>
                    </div>
                  )}
                  {metadata.perSharePrice && (
                    <div className="p-3 bg-muted rounded-lg">
                      <span className="text-xs text-muted-foreground">Per Share Price</span>
                      <p className="font-medium">${metadata.perSharePrice.toFixed(4)}</p>
                    </div>
                  )}
                  {metadata.totalShares && (
                    <div className="p-3 bg-muted rounded-lg">
                      <span className="text-xs text-muted-foreground">Total Shares</span>
                      <p className="font-medium">{metadata.totalShares.toLocaleString()}</p>
                    </div>
                  )}
                  {metadata.closingDate && (
                    <div className="p-3 bg-muted rounded-lg">
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Calendar className="h-3 w-3" /> Closing Date
                      </span>
                      <p className="font-medium">{metadata.closingDate}</p>
                    </div>
                  )}
                  {metadata.escrowPercentage && (
                    <div className="p-3 bg-muted rounded-lg">
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Percent className="h-3 w-3" /> Escrow
                      </span>
                      <p className="font-medium">
                        {metadata.escrowPercentage}% 
                        {metadata.escrowPeriodMonths && ` for ${metadata.escrowPeriodMonths} months`}
                      </p>
                    </div>
                  )}
                </div>

                {metadata.parties && metadata.parties.length > 0 && (
                  <div className="mt-3">
                    <span className="text-xs text-muted-foreground">Parties Involved</span>
                    <div className="flex flex-wrap gap-2 mt-1">
                      {metadata.parties.map((party: string, i: number) => (
                        <Badge key={i} variant="secondary">{party}</Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {metadata && recipients.length > 0 && <Separator />}

            {/* Recipients */}
            {recipients.length > 0 && (
              <div>
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <Users className="h-4 w-4" /> Recipients ({recipients.length})
                </h3>
                <div className="space-y-3">
                  {recipients.map((recip: any, i: number) => (
                    <div key={i} className="p-4 border rounded-lg">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <p className="font-medium">{recip.name}</p>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            {recip.type && <Badge variant="outline">{recip.type}</Badge>}
                            {recip.email && <span>{recip.email}</span>}
                          </div>
                        </div>
                        {recip.netPayment && (
                          <div className="text-right">
                            <p className="text-lg font-semibold">{formatCurrency(recip.netPayment)}</p>
                            <span className="text-xs text-muted-foreground">net payment</span>
                          </div>
                        )}
                      </div>
                      
                      <div className="grid grid-cols-4 gap-2 text-sm">
                        {recip.shares && (
                          <div>
                            <span className="text-muted-foreground">Shares</span>
                            <p className="font-medium">{recip.shares.toLocaleString()}</p>
                          </div>
                        )}
                        {recip.ownershipPercentage && (
                          <div>
                            <span className="text-muted-foreground">Ownership</span>
                            <p className="font-medium">{(recip.ownershipPercentage * 100).toFixed(2)}%</p>
                          </div>
                        )}
                        {recip.grossAmount && (
                          <div>
                            <span className="text-muted-foreground">Gross</span>
                            <p className="font-medium">{formatCurrency(recip.grossAmount)}</p>
                          </div>
                        )}
                        {recip.deductions && (
                          <div>
                            <span className="text-muted-foreground">Deductions</span>
                            <p className="font-medium text-destructive">-{formatCurrency(recip.deductions)}</p>
                          </div>
                        )}
                      </div>

                      {(recip.bankName || recip.routingNumber || recip.accountNumber) && (
                        <div className="mt-3 pt-3 border-t">
                          <div className="flex items-center gap-1 text-xs text-muted-foreground mb-1">
                            <Landmark className="h-3 w-3" /> Bank Details
                          </div>
                          <div className="grid grid-cols-3 gap-2 text-sm">
                            {recip.bankName && (
                              <div>
                                <span className="text-muted-foreground">Bank</span>
                                <p className="font-medium">{recip.bankName}</p>
                              </div>
                            )}
                            {recip.routingNumber && (
                              <div>
                                <span className="text-muted-foreground">Routing</span>
                                <p className="font-mono">{recip.routingNumber}</p>
                              </div>
                            )}
                            {recip.accountNumber && (
                              <div>
                                <span className="text-muted-foreground">Account</span>
                                <p className="font-mono">***{recip.accountNumber.slice(-4)}</p>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {recipients.length > 0 && tiers.length > 0 && <Separator />}

            {/* Waterfall Tiers */}
            {tiers.length > 0 && (
              <div>
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <DollarSign className="h-4 w-4" /> Waterfall Tiers ({tiers.length})
                </h3>
                <div className="space-y-3">
                  {tiers.map((tier: any, i: number) => (
                    <div key={i} className="p-4 border rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Badge>{tier.tierNumber || i + 1}</Badge>
                          <span className="font-medium">{tier.category}</span>
                        </div>
                        <p className="text-lg font-semibold">{formatCurrency(tier.totalAmount)}</p>
                      </div>
                      
                      {tier.items && tier.items.length > 0 && (
                        <div className="space-y-1 mt-2">
                          {tier.items.map((item: any, j: number) => (
                            <div key={j} className="flex justify-between text-sm">
                              <span className="text-muted-foreground">
                                {item.recipient || item.description}
                              </span>
                              <span className="font-mono">{formatCurrency(item.amount)}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
