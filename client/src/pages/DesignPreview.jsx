import PageHeader from '../components/PageHeader';
import Button from '../components/Button';
import StampCard from '../components/StampCard';
import StampBadge from '../components/StampBadge';
import InfoChip from '../components/InfoChip';
import EmptyState from '../components/EmptyState';

/**
 * /design-preview — showcases every shared component in every variant.
 */
export default function DesignPreview() {
  return (
    <div>
      <PageHeader
        title="Design Preview"
        subtitle="Every shared component in every variant — the VendorLoan design system."
      />

      {/* ── Colours ────────────────────────────────────────── */}
      <Section title="Colour Tokens">
        <div className="flex flex-wrap gap-4">
          <Swatch name="bg" hex="#F7F5EF" className="bg-bg border border-ink/10" />
          <Swatch name="sage" hex="#9CAF88" className="bg-sage" />
          <Swatch name="sage-soft" hex="#E4EBDB" className="bg-sage-soft" />
          <Swatch name="ink" hex="#26301F" className="bg-ink text-bg" />
          <Swatch name="danger" hex="#B5533C" className="bg-danger" />
          <Swatch name="mustard" hex="#E3B448" className="bg-mustard" />
        </div>
      </Section>

      {/* ── Typography ─────────────────────────────────────── */}
      <Section title="Typography">
        <div className="space-y-3">
          <p className="font-heading text-display">Display — Unbounded 800</p>
          <p className="font-heading text-heading">Heading — Unbounded 700</p>
          <p className="font-heading text-subheading">Subheading — Unbounded 600</p>
          <p className="font-body text-base">Body — Outfit 400 regular</p>
          <p className="font-body text-sm text-ink/60">Small muted — Outfit 400</p>
          <p className="font-hindi text-base">हिन्दी टेक्स्ट — Noto Sans Devanagari</p>
        </div>
      </Section>

      {/* ── Buttons ─────────────────────────────────────────── */}
      <Section title="Button — sticker style">
        <div className="flex flex-wrap gap-4 items-center">
          <Button variant="primary" size="lg">Primary LG</Button>
          <Button variant="primary" size="md">Primary MD</Button>
          <Button variant="primary" size="sm">Primary SM</Button>
        </div>
        <div className="flex flex-wrap gap-4 items-center mt-4">
          <Button variant="secondary">Secondary</Button>
          <Button variant="danger">Danger</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="primary" disabled>Disabled</Button>
        </div>
      </Section>

      {/* ── StampCard ──────────────────────────────────────── */}
      <Section title="StampCard — postage-stamp edges">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <StampCard>
            <h3 className="font-heading text-subheading mb-2">Flat Card</h3>
            <p className="text-sm text-ink/60">No rotation. Clean edges with scalloped border.</p>
          </StampCard>

          <StampCard rotate>
            <h3 className="font-heading text-subheading mb-2">Rotated Card</h3>
            <p className="text-sm text-ink/60">Slight decorative rotation for visual interest.</p>
          </StampCard>

          <StampCard>
            <div className="flex items-start justify-between mb-3">
              <h3 className="font-heading text-subheading">With Badge</h3>
              <StampBadge status="paid" />
            </div>
            <p className="text-sm text-ink/60">Card with a rubber-stamp badge in the corner.</p>
          </StampCard>
        </div>
      </Section>

      {/* ── StampBadge ─────────────────────────────────────── */}
      <Section title="StampBadge — rubber-stamp status">
        <div className="flex flex-wrap gap-6 items-center">
          <StampBadge status="paid" />
          <StampBadge status="pending" />
          <StampBadge status="overdue" />
          <StampBadge status="closed" />
          <StampBadge status="active" />
          <StampBadge status="partial" />
          <StampBadge status="defaulted" />
        </div>
        <div className="mt-4">
          <StampBadge status="paid" label="Custom Label" />
        </div>
      </Section>

      {/* ── InfoChip ───────────────────────────────────────── */}
      <Section title="InfoChip — small info pills">
        <div className="flex flex-wrap gap-3">
          <InfoChip color="sage">3 Active Loans</InfoChip>
          <InfoChip color="mustard">₹12,400 Due</InfoChip>
          <InfoChip color="danger">1 Overdue</InfoChip>
          <InfoChip color="ink">₹45,200 Sales</InfoChip>
        </div>
        <div className="flex flex-wrap gap-3 mt-3">
          <InfoChip color="sage" icon="📋">With Icon</InfoChip>
          <InfoChip color="mustard" icon="⚠️">Warning Chip</InfoChip>
        </div>
      </Section>

      {/* ── PageHeader ─────────────────────────────────────── */}
      <Section title="PageHeader">
        <div className="p-6 bg-bg/50 rounded-2xl border border-ink/10">
          <PageHeader
            title="Example Page"
            subtitle="This is the subtitle that describes the page purpose with muted text."
          >
            <Button size="sm">Action</Button>
          </PageHeader>
        </div>
      </Section>

      {/* ── EmptyState ─────────────────────────────────────── */}
      <Section title="EmptyState">
        <div className="grid gap-6 sm:grid-cols-2">
          <StampCard>
            <EmptyState
              title="No data"
              message="This is the default empty state with the built-in icon."
              actionLabel="Add Item"
              onAction={() => {}}
            />
          </StampCard>
          <StampCard>
            <EmptyState
              icon="🎉"
              title="All caught up!"
              message="Custom icon empty state without an action button."
            />
          </StampCard>
        </div>
      </Section>

      {/* ── Focus & Interaction ────────────────────────────── */}
      <Section title="Focus States">
        <p className="text-sm text-ink/60 mb-4">
          Tab through the buttons below to see the sage focus ring (WCAG AA).
        </p>
        <div className="flex flex-wrap gap-4">
          <Button variant="primary" size="sm">Tab to Me</Button>
          <Button variant="secondary" size="sm">Or Me</Button>
          <Button variant="danger" size="sm">Or Me</Button>
        </div>
      </Section>

      {/* ── Chart Palette & Visualization ───────────────────── */}
      <Section title="Chart Palette (Sage, Ink, Mustard, Terracotta)">
        <p className="text-sm text-ink/60 mb-4">
          Strict 4-color chart palette: sage (#9CAF88), ink (#26301F), mustard (#E3B448), and terracotta/danger (#B5533C).
        </p>
        <StampCard className="max-w-xl">
          <h3 className="font-heading text-subheading mb-4">Weekly Repayments vs Sales</h3>
          {/* Sample Bar Chart */}
          <div className="h-44 flex items-end justify-between gap-4 pt-6 pb-2 px-4 border-b border-l border-ink/20">
            {[
              { day: 'Mon', sales: 70, rep: 30 },
              { day: 'Tue', sales: 85, rep: 45 },
              { day: 'Wed', sales: 60, rep: 25 },
              { day: 'Thu', sales: 90, rep: 50 },
              { day: 'Fri', sales: 100, rep: 40 },
              { day: 'Sat', sales: 75, rep: 60 },
              { day: 'Sun', sales: 40, rep: 20 },
            ].map((d) => (
              <div key={d.day} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                <div className="w-full flex items-end justify-center gap-1 h-32">
                  <div
                    style={{ height: `${d.sales}%` }}
                    className="w-3 bg-sage rounded-t transition-all hover:bg-sage/80"
                    title={`Sales: ${d.sales}%`}
                  />
                  <div
                    style={{ height: `${d.rep}%` }}
                    className="w-3 bg-mustard rounded-t transition-all hover:bg-mustard/80"
                    title={`Repayment: ${d.rep}%`}
                  />
                </div>
                <span className="text-[11px] font-medium text-ink/60">{d.day}</span>
              </div>
            ))}
          </div>
          {/* Legend */}
          <div className="flex items-center justify-center gap-6 mt-4 text-xs font-medium">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-sage inline-block" /> Sales (Sage)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-mustard inline-block" /> Repayments (Mustard)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-ink inline-block" /> Net Baseline (Ink)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-danger inline-block" /> Overdue Target (Terracotta)
            </span>
          </div>
        </StampCard>
      </Section>

      {/* ── Responsive Demo ────────────────────────────────── */}
      <Section title="Responsive Layout">
        <p className="text-sm text-ink/60 mb-4">
          Resize the browser down to 360px — the navbar collapses to a mobile pill,
          cards stack, and all content remains readable.
        </p>
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <StampCard key={i}>
              <p className="text-sm font-medium text-center">Card {i}</p>
            </StampCard>
          ))}
        </div>
      </Section>
    </div>
  );
}

/* ── Helpers ─────────────────────────────────────────────────── */

function Section({ title, children }) {
  return (
    <section className="mb-14">
      <h2 className="font-heading text-heading text-ink mb-5 pb-2 border-b border-ink/10">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Swatch({ name, hex, className }) {
  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className={`w-16 h-16 rounded-xl ${className}`} />
      <span className="text-xs font-medium">{name}</span>
      <span className="text-[10px] text-ink/40 font-mono">{hex}</span>
    </div>
  );
}

