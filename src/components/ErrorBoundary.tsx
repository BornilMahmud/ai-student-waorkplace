import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button, SurfaceCard } from './ui';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export default class ErrorBoundary extends Component<
  { children: ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('UI error boundary caught:', error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-surface p-6 text-on-surface">
        <SurfaceCard className="w-full max-w-md space-y-4 p-6">
          <h1 className="text-[22px] font-bold text-on-surface">Something went wrong</h1>
          <p className="text-[14px] leading-5 text-on-surface-variant">{this.state.message}</p>
          <div className="flex flex-wrap gap-2.5 pt-2">
            <Button
              variant="primary"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.href = '/';
              }}
            >
              Go home
            </Button>
            <Button variant="secondary" onClick={() => window.location.reload()}>
              Reload page
            </Button>
          </div>
        </SurfaceCard>
      </div>
    );
  }
}
