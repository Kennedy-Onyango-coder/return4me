import type { ComponentProps } from 'react';
import ExistingPublicFooter from '../PublicFooter';
/** R0 adapter: preserves the real policy, support, fee-schedule and navigation actions. */
export type PublicFooterProps = ComponentProps<typeof ExistingPublicFooter>;
export default function PublicFooter(props: PublicFooterProps) { return <ExistingPublicFooter {...props} />; }
