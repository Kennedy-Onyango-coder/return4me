import React from 'react';
import { WifiOff } from 'lucide-react';
import Button from './ui/Button';

interface OfflineViewProps {
  onRetry: () => void;
}

/** Offline interruption screen. The App keeps the current route mounted beneath
 * this view and removes it automatically when the browser reports connectivity. */
export default function OfflineView({ onRetry }: OfflineViewProps) {
  return (
    <div className="wrap r4m-support-offline">
      <div className="r4m-support-offline-card" role="status" aria-live="polite">
        <span className="r4m-support-offline-icon" aria-hidden="true">
          <WifiOff size={30} />
        </span>
        <h1 className="d">You are offline</h1>
        <p>
          We cannot reach Return4me right now. Check your connection. We will keep your place and retry when you are back.
        </p>
        <Button variant="primary" size="lg" onClick={onRetry}>Try again</Button>
      </div>
    </div>
  );
}
