import React from 'react';
import Button from './ui/Button';

interface NotFoundViewProps {
  onHome: () => void;
  onBrowseFound: () => void;
}

/** Public 404 surface. It deliberately contains no item lookup or private data. */
export default function NotFoundView({ onHome, onBrowseFound }: NotFoundViewProps) {
  return (
    <div className="wrap r4m-support-not-found">
      <div className="r4m-support-not-found-code" aria-hidden="true">
        4<span>0</span>4
      </div>
      <h1 className="d">We could not find that page</h1>
      <p>
        It may have moved, or the link is not right. Looking for an item? Try the search.
      </p>
      <div className="r4m-support-not-found-actions">
        <Button variant="primary" size="lg" onClick={onHome}>Back to home</Button>
        <Button variant="outline" size="lg" onClick={onBrowseFound}>Browse found items</Button>
      </div>
    </div>
  );
}
