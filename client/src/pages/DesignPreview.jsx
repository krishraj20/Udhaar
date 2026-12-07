import { useState } from 'react';
import PageHeader from '../components/PageHeader';
import Button from '../components/Button';
import Card from '../components/Card';
import Badge from '../components/Badge';
import Table from '../components/Table';
import Input from '../components/Input';
import Modal from '../components/Modal';
import ConfirmModal from '../components/ConfirmModal';
import Tabs from '../components/Tabs';
import EmptyState from '../components/EmptyState';
import StatCard from '../components/StatCard';
import InfoChip from '../components/InfoChip';
import LoadingSkeleton from '../components/LoadingSkeleton';

export default function DesignPreview() {
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [sampleInput, setSampleInput] = useState('');
  const [selectedRowMsg, setSelectedRowMsg] = useState('');

  const sampleLoans = [
    { id: 1, lender: 'State Bank Micro Credit', due_date: '2026-12-05', amount: 5250, paid: 5250, status: 'paid' },
    { id: 2, lender: 'Pragati Mahila SHG', due_date: '2026-12-10', amount: 2400, paid: 0, status: 'pending' },
    { id: 3, lender: 'Shree Ganesh Finance', due_date: '2026-11-26', amount: 3650, paid: 0, status: 'overdue', late_days: 3 },
    { id: 4, lender: 'Janata Co-op Bank', due_date: '2026-10-15', amount: 1800, paid: 1800, status: 'closed' },
  ];

  const tableColumns = [
    { key: 'lender', label: 'Lender' },
    { key: 'due_date', label: 'Due Date' },
    {
      key: 'amount',
      label: 'Amount Due',
      align: 'right',
      render: (val) => `₹${val.toLocaleString('en-IN')}`,
    },
    {
      key: 'paid',
      label: 'Paid',
      align: 'right',
      render: (val) => `₹${val.toLocaleString('en-IN')}`,
    },
    {
      key: 'status',
      label: 'Status',
      render: (val, row) => <Badge status={val} lateDays={row.late_days} />,
    },
  ];

  return (
    <div className="space-y-10 pb-12 animate-fade-in">
      <PageHeader
        title="Design System Preview"
        subtitle="All tokens and shared components for the VendorLoan Tracker fintech shell."
      >
        <Button variant="secondary" size="sm" onClick={() => setConfirmOpen(true)}>
          Open Confirm Dialog
        </Button>
        <Button variant="primary" size="sm" onClick={() => setModalOpen(true)}>
          Open Modal
        </Button>
      </PageHeader>

      {/* Colors */}
      <Section title="Color Tokens">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
          <Swatch name="Page BG" hex="#FFFFFF" className="bg-white border border-border text-navy" />
          <Swatch name="Surface" hex="#F6F9FC" className="bg-surface border border-border text-navy" />
          <Swatch name="Navy" hex="#0A2540" className="bg-navy text-white" />
          <Swatch name="Muted" hex="#5B6B7F" className="bg-muted text-white" />
          <Swatch name="Indigo" hex="#4F46E5" className="bg-indigo text-white" />
          <Swatch name="Indigo Tint" hex="#EEF0FF" className="bg-indigo-tint border border-indigo/20 text-indigo" />
          <Swatch name="Green (Paid)" hex="#1A8F5C" className="bg-green text-white" />
          <Swatch name="Amber (Due)" hex="#B7791F" className="bg-amber text-white" />
          <Swatch name="Red (Overdue)" hex="#C53030" className="bg-red text-white" />
          <Swatch name="Sage (Accent)" hex="#9CAF88" className="bg-sage text-navy" />
        </div>
      </Section>

      {/* Typography */}
      <Section title="Typography">
        <Card>
          <div className="space-y-3">
            <p className="text-page-title text-navy">Page Title — Inter 28px Semibold</p>
            <p className="text-section-title text-navy">Section Title — Inter 18px Semibold</p>
            <p className="text-[15px] text-navy">Body Text — Inter 14–15px Regular with high contrast on white.</p>
            <p className="text-sm text-muted">Muted supporting text — #5B6B7F</p>
            <p className="text-xl font-semibold text-navy tabular-nums">
              Tabular Currency — ₹1,25,000.50
            </p>
            <p className="font-hindi text-base text-navy">हिन्दी टेक्स्ट — Noto Sans Devanagari</p>
          </div>
        </Card>
      </Section>

      {/* Buttons */}
      <Section title="Buttons">
        <Card>
          <div className="flex flex-wrap gap-3 items-center">
            <Button variant="primary" size="lg">Primary LG</Button>
            <Button variant="primary" size="md">Primary MD</Button>
            <Button variant="primary" size="sm">Primary SM</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="danger">Danger</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="primary" disabled>Disabled</Button>
          </div>
        </Card>
      </Section>

      <Section title="Corbel Tile Surfaces">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <Card tone="sky" className="!p-4">
            <span className="text-xs font-semibold text-muted block">Sky Tile</span>
            <p className="text-lg font-semibold text-navy mt-1">₹48,320</p>
          </Card>
          <Card tone="mint" className="!p-4">
            <span className="text-xs font-semibold text-muted block">Mint Tile</span>
            <p className="text-lg font-semibold text-navy mt-1">₹26,100</p>
          </Card>
          <Card tone="lemon" className="!p-4">
            <span className="text-xs font-semibold text-muted block">Lemon Tile</span>
            <p className="text-lg font-semibold text-navy mt-1">3,842</p>
          </Card>
          <Card tone="coral" className="!p-4">
            <span className="text-xs font-semibold text-muted block">Coral Tile</span>
            <p className="text-lg font-semibold text-navy mt-1">4.8%</p>
          </Card>
          <Card tone="ocean" className="!p-4">
            <span className="text-xs font-semibold text-muted block">Ocean Card</span>
            <p className="text-lg font-semibold text-navy mt-1">86 / 100</p>
          </Card>
        </div>
      </Section>

      {/* StatCards */}
      <Section title="StatCard">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard tone="sky" label="Total Borrowed" value="₹1,25,000" sub="3 active loans" />
          <StatCard tone="mint" label="Total Repaid" value="₹72,500" trend={12} />
          <StatCard tone="lemon" label="Overdue Amount" value="₹3,650" trend={-4} />
          <StatCard
            tone="coral"
            label="Today's Profit"
            value="₹2,480"
            sub="Sales: ₹4,100"
            icon={
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 3v18h18" />
                <path d="m19 9-5 5-4-4-3 3" />
              </svg>
            }
          />
        </div>
      </Section>

      {/* Badges & InfoChips */}
      <Section title="Status Badges & InfoChips">
        <Card className="space-y-4">
          <div className="flex flex-wrap gap-3 items-center">
            <Badge status="paid" />
            <Badge status="pending" />
            <Badge status="overdue" />
            <Badge status="overdue" lateDays={4} />
            <Badge status="closed" />
            <Badge status="low" label="Low Risk" />
            <Badge status="medium" label="Medium Risk" />
            <Badge status="high" label="High Risk" />
          </div>
          <div className="flex flex-wrap gap-2.5 items-center pt-3 border-t border-border">
            <InfoChip color="indigo">Primary Tint</InfoChip>
            <InfoChip color="green">Healthy Cashflow</InfoChip>
            <InfoChip color="amber">Due Soon</InfoChip>
            <InfoChip color="red">Overdue Alert</InfoChip>
            <InfoChip color="muted">Neutral Tag</InfoChip>
            <InfoChip color="sage">Sage Chart Accent</InfoChip>
          </div>
        </Card>
      </Section>

      {/* Form Inputs & Tabs */}
      <Section title="Inputs & Tabs">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="space-y-4">
            <Input
              label="Lender Name"
              required
              value={sampleInput}
              onChange={(e) => setSampleInput(e.target.value)}
              placeholder="e.g. State Bank Micro Credit"
              hint="Enter bank, SHG, or lender name"
            />
            <Input
              label="Loan Amount (₹)"
              type="number"
              defaultValue="25000"
              error="Amount must be at least ₹100"
            />
            <Input label="Notes" type="textarea" placeholder="Optional loan notes…" />
          </Card>

          <Card>
            <Tabs
              tabs={[
                {
                  label: 'Overview',
                  content: <p className="text-sm text-muted">Active loan summary and upcoming due schedules appear here.</p>,
                },
                {
                  label: 'Installments',
                  content: <p className="text-sm text-muted">Track monthly, weekly, or daily installments cleanly.</p>,
                },
                {
                  label: 'Receipts',
                  content: <p className="text-sm text-muted">Payment confirmations and UTR references are archived here.</p>,
                },
              ]}
            />
          </Card>
        </div>
      </Section>

      {/* Table */}
      <Section title="Table">
        {selectedRowMsg && (
          <div className="mb-3 px-4 py-2.5 rounded-btn bg-indigo-tint border border-indigo/20 text-indigo text-sm font-medium">
            {selectedRowMsg}
          </div>
        )}
        <Table
          columns={tableColumns}
          data={sampleLoans}
          onRowClick={(row) =>
            setSelectedRowMsg(`Selected: ${row.lender} (₹${row.amount.toLocaleString('en-IN')})`)
          }
        />
      </Section>

      {/* EmptyState & Skeletons */}
      <Section title="EmptyState & LoadingSkeleton">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <EmptyState
              title="No matching loans found"
              message="Add a new micro-loan to generate an automatic repayment schedule."
              actionLabel="+ Add Loan"
              onAction={() => setModalOpen(true)}
            />
          </Card>
          <LoadingSkeleton variant="card" count={2} />
        </div>
      </Section>

      {/* Interactive Modals */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Sample Modal Dialog"
        subtitle="Used for Add Loan, Record Payment, and Daily Sales"
      >
        <div className="space-y-4">
          <Input label="Sample Field" placeholder="Type something…" />
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" size="sm" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="primary" size="sm" onClick={() => setModalOpen(false)}>Save</Button>
          </div>
        </div>
      </Modal>

      <ConfirmModal
        isOpen={confirmOpen}
        title="Confirm Deletion"
        message="This action permanently deletes the record and cannot be undone."
        confirmLabel="Delete"
        onConfirm={() => setConfirmOpen(false)}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}

function Section({ title, children }) {
  return (
    <section className="space-y-3">
      <h2 className="text-section-title text-navy">{title}</h2>
      {children}
    </section>
  );
}

function Swatch({ name, hex, className }) {
  return (
    <div className="flex flex-col">
      <div className={`h-14 rounded-card flex items-end p-2.5 text-xs font-medium tabular-nums ${className}`}>
        {hex}
      </div>
      <span className="mt-1.5 text-xs font-medium text-navy">{name}</span>
    </div>
  );
}
