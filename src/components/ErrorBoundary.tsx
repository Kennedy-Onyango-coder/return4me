import React, { ErrorInfo, ReactNode } from 'react';
import { AlertCircle } from 'lucide-react';
import * as Sentry from '@sentry/react';

interface Props {
  fallbackTitle?: string;
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export default class ErrorBoundary extends React.Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
    this.setState({ errorInfo });
    try {
      Sentry.captureException(error, { extra: { componentStack: errorInfo.componentStack } });
    } catch (e) {
      console.warn("Failed to report caught crash to Sentry:", e);
    }
  }

  public render() {
    if (this.state.hasError) {
      return (
        <section className="r4m-support-crash" role="alert" aria-labelledby="r4m-crash-title">
          <div className="r4m-support-crash-card">
            <span className="r4m-support-crash-icon" aria-hidden="true">
              <AlertCircle size={30} />
            </span>
            <p className="r4m-support-crash-eyebrow">{this.props.fallbackTitle || 'Return4me'}</p>
            <h1 id="r4m-crash-title">Something went wrong</h1>
            <p className="r4m-support-crash-copy">
              The application encountered a runtime exception. Your reports and claims remain in the system. Please reload to try again.
            </p>
            <div className="r4m-support-crash-actions">
              <button
                type="button"
                aria-label="Reload Application"
                onClick={() => window.location.reload()}
                className="r4m-support-crash-retry"
              >
                Reload the page
              </button>
              <a href="/" className="r4m-support-crash-home">Back to home</a>
            </div>
            <details className="r4m-support-crash-details">
              <summary>Technical details</summary>
              <pre>{this.state.error?.toString()}{this.state.errorInfo?.componentStack || ''}</pre>
            </details>
          </div>
        </section>
      );
    }

    return this.props.children;
  }
}
