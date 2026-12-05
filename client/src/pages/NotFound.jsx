import { Link } from 'react-router-dom';
import Card from '../components/Card';
import Button from '../components/Button';
import Badge from '../components/Badge';

export default function NotFound() {
  return (
    <div className="flex-1 flex items-center justify-center py-12 animate-fade-in">
      <Card className="max-w-md w-full text-center p-6 sm:p-8 bg-white">
        <div className="mb-4">
          <Badge status="overdue" label="404 · Not Found" />
        </div>
        <h1 className="text-5xl font-semibold text-navy tabular-nums mb-2">404</h1>
        <p className="text-sm text-muted mb-6 leading-relaxed">
          The page or record you are looking for has moved or does not exist.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link to="/dashboard" className="w-full sm:w-auto">
            <Button variant="primary" size="md" className="w-full sm:w-auto">Return to Dashboard</Button>
          </Link>
          <Link to="/" className="w-full sm:w-auto">
            <Button variant="secondary" size="md" className="w-full sm:w-auto">Home</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
