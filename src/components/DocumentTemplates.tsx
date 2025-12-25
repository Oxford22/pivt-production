import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import { 
  FileText, 
  Handshake, 
  Table2, 
  TrendingUp, 
  Download, 
  Eye,
  CheckCircle2,
  Building2,
  Users,
  DollarSign,
  ArrowRight,
  FileSpreadsheet
} from "lucide-react";

interface Template {
  id: string;
  name: string;
  description: string;
  category: string;
  icon: React.ElementType;
  sections: string[];
  sampleFields: {
    label: string;
    example: string;
  }[];
  tips: string[];
  downloadType: "csv" | "txt";
}

// Template file content generators
const generateTemplateContent = (templateId: string): { content: string; filename: string; mimeType: string } => {
  switch (templateId) {
    case "loi":
      return {
        filename: "letter_of_intent_template.txt",
        mimeType: "text/plain",
        content: `LETTER OF INTENT TEMPLATE
========================

TRANSACTION OVERVIEW
--------------------
Deal Name: [Enter Deal Name]
Transaction Date: [YYYY-MM-DD]
Document Type: Letter of Intent

PARTIES
-------
Acquirer/Buyer:
  Company Name: [Buyer Company Name]
  Contact Name: [Primary Contact]
  Email: [contact@buyer.com]
  Role: Buyer

Target/Seller:
  Company Name: [Target Company Name]
  Contact Name: [Primary Contact]
  Email: [contact@target.com]
  Role: Seller

PURCHASE PRICE & STRUCTURE
--------------------------
Total Consideration: $[Amount]
Payment Structure: [Cash/Stock/Mixed]
Cash Component: $[Amount]
Stock Component: [Number of shares or percentage]

DUE DILIGENCE
-------------
Due Diligence Period: [Number] days
Start Date: [YYYY-MM-DD]
End Date: [YYYY-MM-DD]
Access Level: [Full/Limited]

EXCLUSIVITY TERMS
-----------------
Exclusivity Period: [Number] days
Break-up Fee: $[Amount] or [Percentage]%
Non-Solicitation: [Yes/No]

CONDITIONS PRECEDENT
--------------------
1. [Condition 1]
2. [Condition 2]
3. [Condition 3]

NOTES
-----
[Additional terms or notes]

---
This template is optimized for AI extraction. Fill in the bracketed fields and upload to automatically populate your deal.`
      };

    case "purchase-agreement":
      return {
        filename: "purchase_agreement_template.txt",
        mimeType: "text/plain",
        content: `STOCK/ASSET PURCHASE AGREEMENT TEMPLATE
========================================

TRANSACTION DETAILS
-------------------
Deal Name: [Enter Deal Name]
Transaction Type: [Stock Purchase/Asset Purchase]
Document Type: Purchase Agreement
Execution Date: [YYYY-MM-DD]
Closing Date: [YYYY-MM-DD]

PARTIES
-------
Buyer:
  Legal Name: [Buyer Legal Entity Name]
  Jurisdiction: [State/Country]
  Contact: [Name]
  Email: [email@company.com]
  Role: Buyer

Seller:
  Legal Name: [Seller Legal Entity Name]
  Jurisdiction: [State/Country]
  Contact: [Name]
  Email: [email@company.com]
  Role: Seller

CONSIDERATION
-------------
Total Purchase Price: $[Amount]
Payment Method: [Wire Transfer/Check/Stock]

Payment Schedule:
  At Closing: $[Amount]
  Escrow Holdback: $[Amount]
  Earnout (if any): $[Amount]

Escrow Details:
  Escrow Amount: $[Amount]
  Escrow Period: [Number] months
  Escrow Agent: [Agent Name]

WORKING CAPITAL
---------------
Target Working Capital: $[Amount]
Collar (+/-): $[Amount]
True-Up Period: [Number] days post-closing

INDEMNIFICATION
---------------
Cap: $[Amount] or [Percentage]% of Purchase Price
Basket/Deductible: $[Amount]
Survival Period: [Number] months

KEY CONDITIONS
--------------
1. [Condition 1]
2. [Condition 2]
3. [Condition 3]

---
This template is optimized for AI extraction. Fill in the bracketed fields and upload to automatically populate your deal.`
      };

    case "cap-table":
      return {
        filename: "capitalization_table_template.csv",
        mimeType: "text/csv",
        content: `Shareholder Name,Email,Share Class,Shares Owned,Ownership Percentage,Vested Shares,Unvested Shares,Share Type,Notes
"[Founder 1 Name]","founder1@company.com","Common","4000000","40.00%","4000000","0","Founder Shares","Fully vested"
"[Founder 2 Name]","founder2@company.com","Common","2000000","20.00%","1500000","500000","Founder Shares","4-year vesting, 1-year cliff"
"[Series A Investor]","investor@vc.com","Series A Preferred","2500000","25.00%","2500000","0","Preferred Stock","1x liquidation preference"
"[Series B Investor]","investor2@vc.com","Series B Preferred","1000000","10.00%","1000000","0","Preferred Stock","1x non-participating"
"[Employee 1]","employee1@company.com","Common Options","250000","2.50%","125000","125000","Stock Options","4-year vesting"
"[Employee 2]","employee2@company.com","Common Options","150000","1.50%","75000","75000","Stock Options","4-year vesting"
"[Advisor]","advisor@email.com","Common Options","100000","1.00%","50000","50000","Advisory Shares","2-year vesting"

SUMMARY
Total Shares Outstanding,10000000,100.00%
Common Stock,6000000,60.00%
Preferred Stock,3500000,35.00%
Option Pool Allocated,500000,5.00%
Option Pool Remaining,500000,5.00%`
      };

    case "waterfall":
      return {
        filename: "waterfall_schedule_template.csv",
        mimeType: "text/csv",
        content: `Tier Number,Tier Name,Tier Type,Amount,Description,Priority,Recipients
1,"Secured Debt Payoff","debt","15000000","Bank loan payoff","1","[Bank Name]"
2,"Transaction Expenses","other","2500000","Legal, accounting, banking fees","2","Various advisors"
3,"Series B Liquidation Preference","preferred_equity","12000000","1x liquidation preference","3","[Series B Investors]"
4,"Series A Liquidation Preference","preferred_equity","8000000","1x liquidation preference","4","[Series A Investors]"
5,"Series B Participation","preferred_equity","5000000","Participating preferred","5","[Series B Investors]"
6,"Series A Participation","preferred_equity","3000000","Participating preferred","6","[Series A Investors]"
7,"Common Equity Distribution","common_equity","54500000","Pro-rata common distribution","7","All common shareholders"

DEAL SUMMARY
Gross Proceeds,$100000000
Total Debt Payoff,$15000000
Total Expenses,$2500000
Total Preferred Returns,$28000000
Common Distribution,$54500000

RECIPIENT BREAKDOWN
Recipient Name,Email,Recipient Type,Gross Amount,Percentage,Tax Withholding
"[Founder 1]","founder1@company.com","Founder","21800000","40.00%","0"
"[Founder 2]","founder2@company.com","Founder","10900000","20.00%","0"
"[Series A Fund]","fund@seriesa.com","Investor","14175000","26.00%","0"
"[Series B Fund]","fund@seriesb.com","Investor","21725000","39.85%","0"
"[Employee Pool]","","Employees","2725000","5.00%","0"`
      };

    case "merger-agreement":
      return {
        filename: "merger_agreement_template.txt",
        mimeType: "text/plain",
        content: `MERGER AGREEMENT TEMPLATE
=========================

TRANSACTION OVERVIEW
--------------------
Deal Name: [Enter Merger Name]
Document Type: Merger Agreement
Merger Type: [Forward Merger/Reverse Triangular Merger/Forward Triangular Merger]
Execution Date: [YYYY-MM-DD]
Target Closing Date: [YYYY-MM-DD]

PARTIES
-------
Acquirer (Parent):
  Legal Name: [Acquirer Legal Name]
  Jurisdiction: [State/Country of Incorporation]
  Contact: [Name]
  Email: [email@acquirer.com]
  Role: Acquirer

Target:
  Legal Name: [Target Legal Name]
  Jurisdiction: [State/Country of Incorporation]
  Contact: [Name]
  Email: [email@target.com]
  Role: Target

Merger Sub (if applicable):
  Legal Name: [Merger Sub Name]
  Jurisdiction: [State/Country]
  Role: Merger Subsidiary

SURVIVING ENTITY
----------------
Surviving Company: [Target/Acquirer/Merger Sub]
Post-Merger Name: [New Company Name if changing]

MERGER CONSIDERATION
--------------------
Total Consideration: $[Amount]

Per Share Consideration:
  Cash: $[Amount] per share
  Stock: [Ratio] Acquirer shares per Target share
  Mixed: [Describe allocation]

Exchange Ratio: [X.XX] Acquirer shares for each Target share
Collar (if any): [Floor] to [Cap]

CONVERSION OF SECURITIES
------------------------
Target Common Stock: [Treatment]
Target Preferred Stock: [Treatment]
Target Options: [Assumed/Cashed Out/Converted]
Target Warrants: [Treatment]

REGULATORY APPROVALS
--------------------
HSR Filing Required: [Yes/No]
Shareholder Vote Required: [Yes/No]
Other Approvals: [List any other required approvals]

CONDITIONS TO CLOSING
---------------------
1. [Shareholder approval]
2. [Regulatory approval]
3. [No material adverse change]
4. [Financing condition]

---
This template is optimized for AI extraction. Fill in the bracketed fields and upload to automatically populate your deal.`
      };

    case "shareholder-list":
      return {
        filename: "shareholder_distribution_list_template.csv",
        mimeType: "text/csv",
        content: `Shareholder Name,Email,Shareholder Type,Share Class,Shares Held,Ownership Percentage,Gross Payment Amount,Tax Withholding,Net Payment Amount,Bank Name,Account Type,Routing Number,Account Number,Tax ID,Address,City,State,Postal Code,Country
"[Shareholder 1 Name]","shareholder1@email.com","Individual","Common","1000000","10.00%","5000000","0","5000000","[Bank Name]","Checking","[Routing #]","[Account #]","[SSN/EIN]","[Street Address]","[City]","[State]","[Zip]","USA"
"[Shareholder 2 Name]","shareholder2@email.com","Individual","Common","500000","5.00%","2500000","0","2500000","[Bank Name]","Checking","[Routing #]","[Account #]","[SSN/EIN]","[Street Address]","[City]","[State]","[Zip]","USA"
"[VC Fund Name]","fund@vcfirm.com","Institutional","Series A Preferred","2000000","20.00%","10000000","0","10000000","[Bank Name]","Corporate","[Routing #]","[Account #]","[EIN]","[Street Address]","[City]","[State]","[Zip]","USA"
"[Angel Investor]","angel@email.com","Individual","Common","250000","2.50%","1250000","0","1250000","[Bank Name]","Checking","[Routing #]","[Account #]","[SSN]","[Street Address]","[City]","[State]","[Zip]","USA"
"[Employee 1]","employee1@company.com","Employee","Common Options","100000","1.00%","400000","80000","320000","[Bank Name]","Checking","[Routing #]","[Account #]","[SSN]","[Street Address]","[City]","[State]","[Zip]","USA"
"[Trust Name]","trustee@email.com","Trust","Common","300000","3.00%","1500000","0","1500000","[Bank Name]","Trust","[Routing #]","[Account #]","[Trust EIN]","[Street Address]","[City]","[State]","[Zip]","USA"

DISTRIBUTION SUMMARY
Total Recipients,6
Total Shares,4150000
Total Gross Distribution,$20650000
Total Tax Withholding,$80000
Total Net Distribution,$20570000`
      };

    default:
      return {
        filename: "template.txt",
        mimeType: "text/plain",
        content: "Template not found"
      };
  }
};

const downloadTemplate = (templateId: string, templateName: string) => {
  const { content, filename, mimeType } = generateTemplateContent(templateId);
  
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  
  toast.success(`Downloaded ${templateName} template`);
};

const templates: Template[] = [
  {
    id: "loi",
    name: "Letter of Intent (LOI)",
    description: "Non-binding agreement outlining key terms before due diligence begins",
    category: "Pre-Transaction",
    icon: Handshake,
    downloadType: "txt",
    sections: [
      "Transaction Overview",
      "Purchase Price & Structure",
      "Due Diligence Period",
      "Exclusivity Terms",
      "Conditions Precedent",
      "Confidentiality Provisions"
    ],
    sampleFields: [
      { label: "Deal Name", example: "Acquisition of Target Corp" },
      { label: "Purchase Price", example: "$25,000,000" },
      { label: "Target Company", example: "Target Corporation, Inc." },
      { label: "Acquirer", example: "Buyer Holdings LLC" }
    ],
    tips: [
      "Include clear exclusivity period (typically 30-90 days)",
      "Specify break-up fee if applicable",
      "Define scope of due diligence access"
    ]
  },
  {
    id: "purchase-agreement",
    name: "Stock/Asset Purchase Agreement",
    description: "Definitive agreement governing the acquisition transaction terms",
    category: "Definitive Agreement",
    icon: FileText,
    downloadType: "txt",
    sections: [
      "Purchase & Sale Terms",
      "Representations & Warranties",
      "Covenants",
      "Indemnification",
      "Closing Conditions",
      "Termination Rights"
    ],
    sampleFields: [
      { label: "Transaction Type", example: "Stock Purchase" },
      { label: "Total Consideration", example: "$50,000,000" },
      { label: "Escrow Amount", example: "$5,000,000 (10%)" },
      { label: "Closing Date", example: "March 15, 2025" }
    ],
    tips: [
      "Include detailed rep & warranty schedule",
      "Define indemnification caps and baskets",
      "Specify working capital adjustment mechanism"
    ]
  },
  {
    id: "cap-table",
    name: "Capitalization Table",
    description: "Complete ownership breakdown including shares, options, and convertible securities",
    category: "Equity Structure",
    icon: Table2,
    downloadType: "csv",
    sections: [
      "Common Stock",
      "Preferred Stock (Series A, B, C...)",
      "Stock Options & Warrants",
      "Convertible Notes",
      "Fully Diluted Ownership"
    ],
    sampleFields: [
      { label: "Total Shares Outstanding", example: "10,000,000" },
      { label: "Founder Shares", example: "4,000,000 (40%)" },
      { label: "Investor Shares", example: "5,000,000 (50%)" },
      { label: "Option Pool", example: "1,000,000 (10%)" }
    ],
    tips: [
      "Include vesting schedules for unvested shares",
      "Show both pre-money and post-money ownership",
      "Account for in-the-money options in waterfall"
    ]
  },
  {
    id: "waterfall",
    name: "Waterfall Schedule",
    description: "Distribution priority and payout calculations for all stakeholders",
    category: "Payment Structure",
    icon: TrendingUp,
    downloadType: "csv",
    sections: [
      "Secured Debt Payoff",
      "Transaction Expenses",
      "Preferred Liquidation Preferences",
      "Participating Preferred",
      "Common Equity Distribution",
      "Escrow & Holdback"
    ],
    sampleFields: [
      { label: "Gross Proceeds", example: "$100,000,000" },
      { label: "Debt Payoff", example: "$15,000,000" },
      { label: "Preferred Return", example: "$25,000,000" },
      { label: "Common Distribution", example: "$55,000,000" }
    ],
    tips: [
      "Verify liquidation preference multiples (1x, 2x)",
      "Check participation caps on preferred",
      "Include escrow release schedule"
    ]
  },
  {
    id: "merger-agreement",
    name: "Merger Agreement",
    description: "Comprehensive agreement for combining two companies into one entity",
    category: "Definitive Agreement",
    icon: Building2,
    downloadType: "txt",
    sections: [
      "Merger Structure",
      "Conversion of Securities",
      "Exchange Procedures",
      "Representations & Warranties",
      "Regulatory Approvals",
      "Employee Matters"
    ],
    sampleFields: [
      { label: "Merger Type", example: "Reverse Triangular Merger" },
      { label: "Exchange Ratio", example: "0.75 shares per share" },
      { label: "Cash Component", example: "$10.00 per share" },
      { label: "Surviving Entity", example: "Target Corp" }
    ],
    tips: [
      "Address HSR filing requirements if applicable",
      "Include material adverse change definition",
      "Specify treatment of outstanding equity awards"
    ]
  },
  {
    id: "shareholder-list",
    name: "Shareholder Distribution List",
    description: "Complete list of shareholders with payment allocation details",
    category: "Payment Structure",
    icon: Users,
    downloadType: "csv",
    sections: [
      "Shareholder Names & Contact",
      "Share Class & Certificate Numbers",
      "Pro Rata Ownership",
      "Payment Amounts",
      "Tax Withholding",
      "Banking Details"
    ],
    sampleFields: [
      { label: "Total Shareholders", example: "45" },
      { label: "Individual Shareholders", example: "32" },
      { label: "Institutional Investors", example: "8" },
      { label: "Employee Option Holders", example: "5" }
    ],
    tips: [
      "Verify current contact information",
      "Collect W-9 or W-8BEN forms in advance",
      "Confirm banking details with shareholders"
    ]
  }
];

interface DocumentTemplatesProps {
  onTemplateSelect?: (template: Template) => void;
}

export function DocumentTemplates({ onTemplateSelect }: DocumentTemplatesProps) {
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null);

  const getCategoryColor = (category: string) => {
    switch (category) {
      case "Pre-Transaction":
        return "bg-amber-500/10 text-amber-600 border-amber-500/20";
      case "Definitive Agreement":
        return "bg-blue-500/10 text-blue-600 border-blue-500/20";
      case "Equity Structure":
        return "bg-purple-500/10 text-purple-600 border-purple-500/20";
      case "Payment Structure":
        return "bg-emerald-500/10 text-emerald-600 border-emerald-500/20";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="w-5 h-5 text-newton-accent" />
          Document Templates
        </CardTitle>
        <CardDescription>
          Download templates, fill in your data, and re-upload for automatic extraction
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {templates.map((template) => (
            <Dialog key={template.id}>
              <DialogTrigger asChild>
                <button
                  onClick={() => setSelectedTemplate(template)}
                  className="group text-left p-4 rounded-xl border bg-card hover:bg-accent/50 hover:border-newton-accent/30 transition-all duration-200"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-newton-accent/20 to-newton-primary/20 flex items-center justify-center shrink-0 group-hover:from-newton-accent/30 group-hover:to-newton-primary/30 transition-colors">
                      <template.icon className="w-5 h-5 text-newton-accent" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-sm text-foreground group-hover:text-newton-accent transition-colors">
                        {template.name}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                        {template.description}
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        <Badge 
                          variant="outline" 
                          className={`text-[10px] ${getCategoryColor(template.category)}`}
                        >
                          {template.category}
                        </Badge>
                        <Badge variant="secondary" className="text-[10px] gap-1">
                          <FileSpreadsheet className="w-3 h-3" />
                          {template.downloadType.toUpperCase()}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[85vh]">
                <DialogHeader>
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-newton-accent/20 to-newton-primary/20 flex items-center justify-center">
                      <template.icon className="w-6 h-6 text-newton-accent" />
                    </div>
                    <div>
                      <DialogTitle>{template.name}</DialogTitle>
                      <DialogDescription>{template.description}</DialogDescription>
                    </div>
                  </div>
                </DialogHeader>
                <ScrollArea className="max-h-[60vh]">
                  <div className="space-y-6 pr-4">
                    {/* Download CTA */}
                    <div className="p-4 rounded-xl bg-gradient-to-br from-newton-accent/10 to-newton-primary/10 border border-newton-accent/20">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-medium text-foreground">Download Template</h4>
                          <p className="text-sm text-muted-foreground mt-1">
                            Fill in the template with your data, then upload it back for AI extraction
                          </p>
                        </div>
                        <Button
                          onClick={() => downloadTemplate(template.id, template.name)}
                          className="bg-newton-accent hover:bg-newton-accent/90 text-newton-accent-foreground shrink-0"
                        >
                          <Download className="w-4 h-4 mr-2" />
                          Download .{template.downloadType}
                        </Button>
                      </div>
                    </div>

                    {/* Sections */}
                    <div>
                      <h4 className="text-sm font-medium text-foreground mb-3 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-newton-accent" />
                        Key Sections Included
                      </h4>
                      <div className="grid grid-cols-2 gap-2">
                        {template.sections.map((section, idx) => (
                          <div 
                            key={idx}
                            className="flex items-center gap-2 text-sm text-muted-foreground p-2 rounded-lg bg-muted/50"
                          >
                            <ArrowRight className="w-3 h-3 text-newton-accent shrink-0" />
                            {section}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Sample Fields */}
                    <div>
                      <h4 className="text-sm font-medium text-foreground mb-3 flex items-center gap-2">
                        <DollarSign className="w-4 h-4 text-newton-accent" />
                        Sample Data Fields
                      </h4>
                      <div className="space-y-2">
                        {template.sampleFields.map((field, idx) => (
                          <div 
                            key={idx}
                            className="flex items-center justify-between p-3 rounded-lg border bg-muted/30"
                          >
                            <span className="text-sm font-medium">{field.label}</span>
                            <span className="text-sm text-muted-foreground">{field.example}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Tips */}
                    <div>
                      <h4 className="text-sm font-medium text-foreground mb-3 flex items-center gap-2">
                        <Eye className="w-4 h-4 text-newton-accent" />
                        Best Practices
                      </h4>
                      <ul className="space-y-2">
                        {template.tips.map((tip, idx) => (
                          <li 
                            key={idx}
                            className="flex items-start gap-2 text-sm text-muted-foreground"
                          >
                            <CheckCircle2 className="w-4 h-4 text-success shrink-0 mt-0.5" />
                            {tip}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </ScrollArea>
                <div className="flex justify-end gap-3 pt-4 border-t">
                  <Button
                    variant="outline"
                    onClick={() => onTemplateSelect?.(template)}
                  >
                    Use as Reference
                  </Button>
                  <Button
                    onClick={() => downloadTemplate(template.id, template.name)}
                    className="bg-newton-accent hover:bg-newton-accent/90 text-newton-accent-foreground"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Download Template
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
