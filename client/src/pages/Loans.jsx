import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';
import StatCard from '../components/StatCard';
import Badge from '../components/Badge';
import Table from '../components/Table';
import Tabs from '../components/Tabs';
import EmptyState from '../components/EmptyState';
import LoadingSkeleton from '../components/LoadingSkeleton';
import AddLoanModal from '../components/AddLoanModal';
import PaymentsHistoryPanel from '../components/PaymentsHistoryPanel';

export default function Loans() {
  const { token } = useAuth();
  const navigate = useNavigate();

  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const hasLoaded = useRef(false);

  const fetchLoans = useCallback(async () => {
    if (!token) return;
    try {
      if (!hasLoaded.current) setLoading(true);
      setError('');
      const res = await fetch('/api/loans', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to load loans');
      const data = await res.json();
      setLoans(data.loans || []);
      hasLoaded.current = true;
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchLoans();
    const onUpdated = () => fetchLoans();
    window.addEventListener('vlt:data-updated', onUpdated);
    return () => window.removeEventListener('vlt:data-updated', onUpdated);
  }, [fetchLoans]);

  const totalPrincipal = loans.reduce((sum, l) => sum + (parseFloat(l.principal) || 0), 0);
  const totalBalance = loans.reduce((sum, l) => sum + (parseFloat(l.balance) || 0), 0);
  const activeLoansCount = loans.filter((l) => l.status === 'active' || l.status === 'overdue').length;

  const loanColumns = [
    {
      key: 'lender_name',
      label: 'Lender',
      render: (val, row) => (
        <div>
          <span className="font-semibold text-navy block">{val}</span>
          <span className="text-xs text-muted uppercase">
            {row.lender_type} · {row.interest_rate}% {row.interest_type}
          </span>
        </div>
      ),
    },
    {
      key: 'principal',
      label: 'Amount',
      align: 'right',
      render: (val) => (
        <span className="font-medium text-navy tabular-nums">
          ₹{(val || 0).toLocaleString('en-IN')}
        </span>
      ),
    },
    {
      key: 'balance',
      label: 'Balance',
      align: 'right',
      render: (val) => (
        <span className={`font-semibold tabular-nums ${val > 0 ? 'text-navy' : 'text-green'}`}>
          ₹{(val || 0).toLocaleString('en-IN')}
        </span>
      ),
    },
    {
      key: 'next_due_date',
      label: 'Next due',
      render: (val, row) =>
        val ? (
          <div>
            <span className="text-navy tabular-nums block">{val}</span>
            <span className="text-xs text-muted tabular-nums">
              ₹{(row.next_due_amount || 0).toLocaleString('en-IN')}
            </span>
          </div>
        ) : (
          <span className="text-xs text-green font-medium">Settled</span>
        ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (val, row) => {
        const displayStatus =
          val === 'active' && row.next_due_status === 'overdue' ? 'overdue' : val;
        return <Badge status={displayStatus} />;
      },
    },
    {
      key: 'progress_percent',
      label: 'Progress',
      render: (val, row) => (
        <div className="min-w-[110px]">
          <div className="flex items-center justify-between text-xs text-muted mb-1">
            <span>
              {row.paid_installments_count || 0}/{row.installment_count}
            </span>
            <span className="font-medium text-navy tabular-nums">{val}%</span>
          </div>
          <div className="w-full h-1.5 bg-surface rounded-full border border-border overflow-hidden">
            <div
              className="h-full bg-indigo rounded-full transition-all"
              style={{ width: `${val || 0}%` }}
            />
          </div>
        </div>
      ),
    },
  ];

  const loansTabContent = (
    <div className="space-y-6">
      {loans.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            label="Active Loans"
            value={activeLoansCount}
            sub={`${loans.length} total recorded`}
          />
          <StatCard
            label="Total Borrowed"
            value={`₹${totalPrincipal.toLocaleString('en-IN')}`}
            sub="Principal sum"
          />
          <StatCard
            label="Outstanding Balance"
            value={`₹${totalBalance.toLocaleString('en-IN')}`}
            sub="Remaining payable"
          />
        </div>
      )}

      {loading && loans.length === 0 && <LoadingSkeleton variant="table" count={1} />}

      {error && (
        <div className="p-4 rounded-btn bg-red/8 border border-red/20 text-red text-sm font-medium">
          {error}
        </div>
      )}

      {!loading && !error && loans.length === 0 && (
        <Card>
          <EmptyState
            title="No micro-loans yet"
            message="Add your first loan from a bank, SHG, MFI, or moneylender to automatically generate a repayment schedule."
            actionLabel="Add loan"
            onAction={() => setShowAddModal(true)}
          />
        </Card>
      )}

      {loans.length > 0 && (
        <Table
          columns={loanColumns}
          data={loans}
          onRowClick={(row) => navigate(`/loans/${row.id}`)}
        />
      )}
    </div>
  );

  const tabs = [
    {
      label: `Loans (${loans.length})`,
      content: loansTabContent,
    },
    {
      label: 'All payments',
      content: <PaymentsHistoryPanel onPaymentsChanged={fetchLoans} />,
    },
  ];

  return (
    <div className="space-y-6 pb-8 animate-fade-in">
      <PageHeader
        title="Loans"
        subtitle="Manage active micro-loans, lender terms, schedules, and all payment receipts."
      />

      <Tabs tabs={tabs} />

      <AddLoanModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onCreated={fetchLoans}
      />
    </div>
  );
}
