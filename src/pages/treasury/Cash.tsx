import React, { useState } from 'react';

// Institutional finance colors - JPM/GS inspired
const C = {
  bg: '#FFFFFF',
  bgAlt: '#F8F9FB',
  bgCard: '#FFFFFF',
  bgSidebar: '#0C1929', // Deep navy
  
  navy: '#0C1929',
  navyLight: '#1A2B42',
  
  border: '#E5E8ED',
  borderLight: '#F0F2F5',
  
  text: '#1A1A1A',
  textSecondary: '#5A6572',
  textMuted: '#8C939D',
  
  gold: '#9A7B4F',
  goldLight: '#C4A76C',
  
  green: '#0A8754',
  greenLight: '#E8F5EF',
  
  red: '#C41E3A',
  redLight: '#FCE8EC',
  
  blue: '#0066CC',
  blueLight: '#E6F0FA',
  
  amber: '#B8860B',
  amberLight: '#FFF8E6',
};

// Format currency - institutional style
const formatCurrency = (value, showCents = false) => {
  if (value >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
  if (value >= 1e6) return `$${(value / 1e6).toFixed(1)}M`;
  if (value >= 1e3) return `$${(value / 1e3).toFixed(0)}K`;
  return showCents ? `$${value.toFixed(2)}` : `$${value.toLocaleString()}`;
};

// Large KPI display
const KPIHero = ({ label, value, sublabel, trend, status }) => (
  <div style={{ marginBottom: 32 }}>
    <div style={{ 
      fontSize: 13, 
      fontWeight: 500, 
      color: C.textMuted, 
      textTransform: 'uppercase',
      letterSpacing: '0.5px',
      marginBottom: 8,
    }}>
      {label}
    </div>
    <div style={{ 
      fontSize: 48, 
      fontWeight: 300, 
      color: C.text,
      letterSpacing: '-1px',
      lineHeight: 1,
      marginBottom: 8,
    }}>
      {formatCurrency(value)}
    </div>
    {sublabel && (
      <div style={{ fontSize: 14, color: C.textSecondary }}>
        {sublabel}
        {trend && (
          <span style={{ 
            marginLeft: 8, 
            color: trend >= 0 ? C.green : C.red,
            fontWeight: 500,
          }}>
            {trend >= 0 ? '+' : ''}{trend}%
          </span>
        )}
      </div>
    )}
  </div>
);

// Status badge
const StatusBadge = ({ status }) => {
  const styles = {
    ready: { bg: C.greenLight, color: C.green, label: 'Ready' },
    pending: { bg: C.amberLight, color: C.amber, label: 'Pending' },
    blocked: { bg: C.redLight, color: C.red, label: 'Action Required' },
    review: { bg: C.blueLight, color: C.blue, label: 'In Review' },
  };
  const s = styles[status] || styles.pending;
  
  return (
    <span style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 6,
      padding: '6px 12px',
      background: s.bg,
      borderRadius: 4,
      fontSize: 12,
      fontWeight: 500,
      color: s.color,
    }}>
      <span style={{
        width: 6,
        height: 6,
        borderRadius: '50%',
        background: s.color,
      }}/>
      {s.label}
    </span>
  );
};

// Action item card
const ActionCard = ({ title, description, amount, urgency, onClick }) => (
  <div 
    onClick={onClick}
    style={{
      padding: 20,
      background: C.bgCard,
      border: `1px solid ${C.border}`,
      borderLeft: `3px solid ${urgency === 'high' ? C.red : urgency === 'medium' ? C.amber : C.blue}`,
      borderRadius: 4,
      marginBottom: 12,
      cursor: 'pointer',
      transition: 'box-shadow 0.2s',
    }}
    onMouseEnter={(e) => e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.08)'}
    onMouseLeave={(e) => e.currentTarget.style.boxShadow = 'none'}
  >
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
      <div style={{ fontSize: 15, fontWeight: 600, color: C.text }}>{title}</div>
      <div style={{ fontSize: 18, fontWeight: 500, color: C.text }}>{formatCurrency(amount)}</div>
    </div>
    <div style={{ fontSize: 13, color: C.textSecondary }}>{description}</div>
  </div>
);

// Counterparty row
const CounterpartyRow = ({ name, type, amount, percentage, status, onClick }) => (
  <div 
    onClick={onClick}
    style={{
      display: 'grid',
      gridTemplateColumns: '2fr 100px 140px 80px 120px',
      alignItems: 'center',
      padding: '16px 0',
      borderBottom: `1px solid ${C.borderLight}`,
      cursor: 'pointer',
    }}
  >
    <div>
      <div style={{ fontSize: 14, fontWeight: 500, color: C.text }}>{name}</div>
      <div style={{ fontSize: 12, color: C.textMuted }}>{type}</div>
    </div>
    <div style={{ fontSize: 14, color: C.textSecondary }}>{percentage}%</div>
    <div style={{ fontSize: 14, fontWeight: 500, color: C.text, textAlign: 'right' }}>{formatCurrency(amount)}</div>
    <div style={{ textAlign: 'center' }}>
      <span style={{
        width: 8,
        height: 8,
        borderRadius: '50%',
        display: 'inline-block',
        background: status === 'ready' ? C.green : status === 'blocked' ? C.red : C.amber,
      }}/>
    </div>
    <div style={{ textAlign: 'right', fontSize: 13, color: C.blue, fontWeight: 500 }}>View →</div>
  </div>
);

// Document upload card
const UploadCard = ({ onUpload }) => {
  const [files, setFiles] = useState([
    { name: 'Cap_Table_Final.xlsx', status: 'processed', date: 'Dec 23, 2024', entities: 178 },
    { name: 'SPA_Executed.pdf', status: 'processed', date: 'Dec 22, 2024', entities: 45 },
    { name: 'Wire_Instructions.pdf', status: 'processing', date: 'Dec 24, 2024', entities: null },
  ]);
  
  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer?.files[0];
    if (file) {
      setFiles(prev => [{
        name: file.name,
        status: 'processing',
        date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        entities: null,
      }, ...prev]);
      
      setTimeout(() => {
        setFiles(prev => prev.map((f, i) => 
          i === 0 ? { ...f, status: 'processed', entities: Math.floor(Math.random() * 100) + 20 } : f
        ));
      }, 2500);
    }
  };
  
  return (
    <div style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 8, overflow: 'hidden' }}>
      <div style={{ padding: '16px 20px', borderBottom: `1px solid ${C.border}` }}>
        <div style={{ fontSize: 15, fontWeight: 600, color: C.text }}>Document Intake</div>
        <div style={{ fontSize: 13, color: C.textSecondary, marginTop: 2 }}>Upload deal documents to extract and map entities</div>
      </div>
      
      <div 
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        style={{
          margin: 20,
          padding: 32,
          border: `2px dashed ${C.border}`,
          borderRadius: 8,
          textAlign: 'center',
          cursor: 'pointer',
        }}
      >
        <div style={{ fontSize: 32, marginBottom: 8 }}>📄</div>
        <div style={{ fontSize: 14, fontWeight: 500, color: C.text, marginBottom: 4 }}>Drop files to upload</div>
        <div style={{ fontSize: 12, color: C.textMuted }}>Cap tables, SPAs, wire instructions, tax forms</div>
      </div>
      
      <div style={{ padding: '0 20px 20px' }}>
        <div style={{ fontSize: 12, fontWeight: 500, color: C.textMuted, marginBottom: 12, textTransform: 'uppercase' }}>Recent Uploads</div>
        {files.map((file, i) => (
          <div key={i} style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '12px 0',
            borderBottom: i < files.length - 1 ? `1px solid ${C.borderLight}` : 'none',
          }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 500, color: C.text }}>{file.name}</div>
              <div style={{ fontSize: 11, color: C.textMuted }}>{file.date}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              {file.status === 'processed' ? (
                <>
                  <div style={{ fontSize: 12, color: C.green, fontWeight: 500 }}>✓ Processed</div>
                  <div style={{ fontSize: 11, color: C.textMuted }}>{file.entities} entities extracted</div>
                </>
              ) : (
                <div style={{ fontSize: 12, color: C.amber, fontWeight: 500 }}>Processing...</div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// Newton AI assistant panel
const NewtonPanel = ({ isOpen, onClose }) => {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'Good morning. I\'m Newton, your transaction assistant. I can help you understand blockers, run calculations, or prepare documents. What would you like to review?' }
  ]);
  const [input, setInput] = useState('');
  
  const handleSend = () => {
    if (!input.trim()) return;
    
    setMessages(prev => [...prev, { role: 'user', content: input }]);
    const query = input.toLowerCase();
    setInput('');
    
    setTimeout(() => {
      let response = '';
      
      if (query.includes('blocker') || query.includes('block')) {
        response = 'There are 4 items requiring attention, totaling $6.0B:\n\n• Tax Elections — 3 counterparties, $4.0B\n• Counsel Approval — Kirkland & Ellis, $912M\n• KYC Verification — 2 entities, $732M\n• Bank Verification — Morgan Stanley, $670K\n\nWould you like me to prepare outreach for any of these?';
      } else if (query.includes('ready') || query.includes('execute') || query.includes('close')) {
        response = '$49.0B is cleared and ready for execution across 142 counterparties. The remaining $6.0B requires resolution of 4 outstanding items. Shall I prepare the execution summary?';
      } else if (query.includes('tax')) {
        response = 'Three counterparties require 83(b) elections:\n\n• Sarah Johnson — $2.1B\n• Michael Chen — $1.2B\n• TechVest LLC — $700M\n\nDeadline is December 26th. I can draft reminder communications if helpful.';
      } else {
        response = 'I can help you with:\n\n• Blocker analysis and resolution\n• Execution readiness summary\n• Counterparty details\n• Document preparation\n\nWhat would you like to explore?';
      }
      
      setMessages(prev => [...prev, { role: 'assistant', content: response }]);
    }, 600);
  };
  
  if (!isOpen) return null;
  
  return (
    <div style={{
      position: 'fixed',
      right: 0,
      top: 0,
      bottom: 0,
      width: 420,
      background: C.bgCard,
      borderLeft: `1px solid ${C.border}`,
      display: 'flex',
      flexDirection: 'column',
      boxShadow: '-4px 0 24px rgba(0,0,0,0.08)',
      zIndex: 100,
    }}>
      {/* Header */}
      <div style={{
        padding: '20px 24px',
        borderBottom: `1px solid ${C.border}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 40,
            height: 40,
            borderRadius: 8,
            background: C.navy,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: C.gold,
            fontWeight: 600,
            fontSize: 16,
          }}>N</div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 600, color: C.text }}>Newton</div>
            <div style={{ fontSize: 12, color: C.textMuted }}>Transaction Assistant</div>
          </div>
        </div>
        <button onClick={onClose} style={{
          background: 'none',
          border: 'none',
          fontSize: 24,
          color: C.textMuted,
          cursor: 'pointer',
        }}>×</button>
      </div>
      
      {/* Messages */}
      <div style={{ flex: 1, overflow: 'auto', padding: 24 }}>
        {messages.map((msg, i) => (
          <div key={i} style={{
            marginBottom: 20,
            display: 'flex',
            justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
          }}>
            <div style={{
              maxWidth: '90%',
              padding: '14px 18px',
              borderRadius: msg.role === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
              background: msg.role === 'user' ? C.navy : C.bgAlt,
              color: msg.role === 'user' ? '#fff' : C.text,
              fontSize: 14,
              lineHeight: 1.6,
              whiteSpace: 'pre-wrap',
            }}>
              {msg.content}
            </div>
          </div>
        ))}
      </div>
      
      {/* Input */}
      <div style={{ padding: 20, borderTop: `1px solid ${C.border}` }}>
        <div style={{ display: 'flex', gap: 12 }}>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Ask Newton..."
            style={{
              flex: 1,
              padding: '14px 18px',
              border: `1px solid ${C.border}`,
              borderRadius: 8,
              fontSize: 14,
              outline: 'none',
            }}
          />
          <button onClick={handleSend} style={{
            padding: '14px 20px',
            background: C.navy,
            color: '#fff',
            border: 'none',
            borderRadius: 8,
            fontWeight: 500,
            cursor: 'pointer',
          }}>
            Send
          </button>
        </div>
      </div>
    </div>
  );
};

// Main App
export default function PIVTInstitutional() {
  const [activeTab, setActiveTab] = useState('close');
  const [newtonOpen, setNewtonOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState('ma');
  
  const counterparties = [
    { name: 'Sequoia Capital', type: 'Growth Equity Fund', amount: 12400000000, percentage: 22.5, status: 'ready' },
    { name: 'Andreessen Horowitz', type: 'Venture Capital Fund', amount: 8900000000, percentage: 16.2, status: 'ready' },
    { name: 'Sarah Johnson', type: 'Individual Stockholder', amount: 2100000000, percentage: 3.8, status: 'blocked' },
    { name: 'Founders Fund', type: 'Venture Capital Fund', amount: 6200000000, percentage: 11.3, status: 'ready' },
    { name: 'Michael Chen', type: 'Individual Stockholder', amount: 1200000000, percentage: 2.2, status: 'blocked' },
    { name: 'Tiger Global Management', type: 'Hedge Fund', amount: 5800000000, percentage: 10.5, status: 'ready' },
    { name: 'GIC Private Limited', type: 'Sovereign Wealth Fund', amount: 3900000000, percentage: 7.1, status: 'pending' },
    { name: 'Lightspeed Venture Partners', type: 'Venture Capital Fund', amount: 4300000000, percentage: 7.8, status: 'ready' },
  ];
  
  const actions = [
    { title: 'Tax Elections Required', description: 'Awaiting 83(b) elections from 3 counterparties', amount: 4000000000, urgency: 'high' },
    { title: 'Counsel Approval Pending', description: 'Final signoff required from Kirkland & Ellis', amount: 912000000, urgency: 'medium' },
    { title: 'KYC Verification', description: 'Identity verification pending for 2 entities', amount: 732000000, urgency: 'medium' },
    { title: 'Bank Account Verification', description: 'Wire details confirmation for Morgan Stanley', amount: 670000, urgency: 'low' },
  ];

  return (
    <div style={{
      minHeight: '100vh',
      background: C.bg,
      fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif',
    }}>
      {/* Header */}
      <header style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '16px 32px',
        borderBottom: `1px solid ${C.border}`,
        background: C.bgCard,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
          {/* Logo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 36,
              height: 36,
              background: C.navy,
              borderRadius: 6,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              fontWeight: 700,
              fontSize: 16,
            }}>P</div>
            <span style={{ fontSize: 18, fontWeight: 600, color: C.text, letterSpacing: '-0.3px' }}>PIVT</span>
          </div>
          
          {/* Product tabs */}
          <div style={{ display: 'flex', gap: 4, marginLeft: 24 }}>
            {[
              { id: 'ma', label: 'M&A' },
              { id: 'credit', label: 'Credit' },
              { id: 'treasury', label: 'Treasury' },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setSelectedProduct(tab.id)}
                style={{
                  padding: '8px 16px',
                  background: selectedProduct === tab.id ? C.navy : 'transparent',
                  color: selectedProduct === tab.id ? '#fff' : C.textSecondary,
                  border: 'none',
                  borderRadius: 4,
                  fontSize: 13,
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <button
            onClick={() => setNewtonOpen(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '8px 16px',
              background: C.bgAlt,
              border: `1px solid ${C.border}`,
              borderRadius: 6,
              color: C.text,
              fontSize: 13,
              fontWeight: 500,
              cursor: 'pointer',
            }}
          >
            <span style={{ color: C.gold }}>✦</span>
            Newton
          </button>
          
          <div style={{
            width: 36,
            height: 36,
            borderRadius: '50%',
            background: C.navy,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            fontSize: 12,
            fontWeight: 600,
          }}>JD</div>
        </div>
      </header>
      
      {/* Deal header */}
      <div style={{
        padding: '24px 32px',
        borderBottom: `1px solid ${C.border}`,
        background: C.bgCard,
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div style={{ fontSize: 12, color: C.textMuted, marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Active Transaction</div>
            <h1 style={{ fontSize: 24, fontWeight: 500, color: C.text, margin: 0 }}>CloudMatrix Enterprise Acquisition</h1>
          </div>
          <StatusBadge status="pending" />
        </div>
      </div>
      
      {/* Navigation */}
      <div style={{
        display: 'flex',
        gap: 0,
        padding: '0 32px',
        borderBottom: `1px solid ${C.border}`,
        background: C.bgCard,
      }}>
        {[
          { id: 'overview', label: 'Overview' },
          { id: 'close', label: 'Close' },
          { id: 'counterparties', label: 'Counterparties' },
          { id: 'documents', label: 'Documents' },
          { id: 'ontology', label: 'Ontology' },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              padding: '16px 20px',
              background: 'none',
              border: 'none',
              borderBottom: activeTab === tab.id ? `2px solid ${C.navy}` : '2px solid transparent',
              color: activeTab === tab.id ? C.text : C.textSecondary,
              fontSize: 14,
              fontWeight: 500,
              cursor: 'pointer',
              marginBottom: -1,
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>
      
      {/* Main content */}
      <main style={{ padding: 32, maxWidth: 1400, margin: '0 auto' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: 32 }}>
          
          {/* Left column */}
          <div>
            {/* KPIs */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 32, marginBottom: 40 }}>
              <KPIHero 
                label="Transaction Value" 
                value={55000000000} 
                sublabel="178 counterparties"
              />
              <KPIHero 
                label="Cleared for Close" 
                value={49000000000} 
                sublabel="142 counterparties"
                trend={0.12}
              />
              <KPIHero 
                label="Action Required" 
                value={6000000000} 
                sublabel="4 items pending"
              />
            </div>
            
            {/* Action items */}
            <div style={{ marginBottom: 40 }}>
              <div style={{ 
                fontSize: 13, 
                fontWeight: 600, 
                color: C.textMuted, 
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                marginBottom: 16,
              }}>
                Items Requiring Attention
              </div>
              
              {actions.map((action, i) => (
                <ActionCard key={i} {...action} />
              ))}
            </div>
            
            {/* Counterparty list */}
            <div>
              <div style={{ 
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 16,
              }}>
                <div style={{ 
                  fontSize: 13, 
                  fontWeight: 600, 
                  color: C.textMuted, 
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                }}>
                  Counterparties
                </div>
                <div style={{ fontSize: 13, color: C.blue, fontWeight: 500, cursor: 'pointer' }}>
                  View All →
                </div>
              </div>
              
              {/* Table header */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: '2fr 100px 140px 80px 120px',
                padding: '12px 0',
                borderBottom: `1px solid ${C.border}`,
                fontSize: 11,
                fontWeight: 600,
                color: C.textMuted,
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
              }}>
                <div>Name</div>
                <div>Ownership</div>
                <div style={{ textAlign: 'right' }}>Amount</div>
                <div style={{ textAlign: 'center' }}>Status</div>
                <div></div>
              </div>
              
              {counterparties.map((cp, i) => (
                <CounterpartyRow key={i} {...cp} />
              ))}
            </div>
          </div>
          
          {/* Right column */}
          <div>
            {/* Execute card */}
            <div style={{
              background: C.navy,
              borderRadius: 8,
              padding: 24,
              marginBottom: 24,
              color: '#fff',
            }}>
              <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.6)', marginBottom: 8 }}>Ready to Execute</div>
              <div style={{ fontSize: 36, fontWeight: 300, marginBottom: 4 }}>{formatCurrency(49000000000)}</div>
              <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.6)', marginBottom: 20 }}>142 of 178 counterparties</div>
              
              <button style={{
                width: '100%',
                padding: '14px 20px',
                background: '#fff',
                color: C.navy,
                border: 'none',
                borderRadius: 6,
                fontSize: 14,
                fontWeight: 600,
                cursor: 'pointer',
              }}>
                Execute Disbursement
              </button>
            </div>
            
            {/* Upload card */}
            <UploadCard />
            
            {/* Ontology summary */}
            <div style={{
              marginTop: 24,
              padding: 20,
              background: C.bgAlt,
              borderRadius: 8,
              border: `1px solid ${C.border}`,
            }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: C.text, marginBottom: 16 }}>Ontology</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                {[
                  { label: 'Objects', value: '847' },
                  { label: 'Links', value: '1,204' },
                  { label: 'Sources', value: '12' },
                  { label: 'Last Sync', value: '2m ago' },
                ].map((stat, i) => (
                  <div key={i}>
                    <div style={{ fontSize: 11, color: C.textMuted, marginBottom: 4 }}>{stat.label}</div>
                    <div style={{ fontSize: 18, fontWeight: 500, color: C.text }}>{stat.value}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
      
      {/* Newton panel */}
      <NewtonPanel isOpen={newtonOpen} onClose={() => setNewtonOpen(false)} />
    </div>
  );
}
