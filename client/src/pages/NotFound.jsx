import { Link } from 'react-router-dom';
import { FileQuestion } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';

export function NotFound() {
  const { isAuthenticated } = useAuth();
  const targetPath = isAuthenticated ? '/dashboard' : '/';
  const targetLabel = isAuthenticated ? 'Back to Dashboard' : 'Back to Home';

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <Card className="w-full max-w-md text-center" padding="lg">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
          <FileQuestion className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
          404 Error
        </p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Page not found</h1>
        <p className="mt-2 text-sm text-slate-600">
          The page you are looking for does not exist or may have been moved.
        </p>
        <div className="mt-6">
          <Link to={targetPath}>
            <Button variant="primary">{targetLabel}</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}

export default NotFound;
