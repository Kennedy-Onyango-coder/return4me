import type { ComponentProps } from 'react';
import Navbar from '../Navbar';
/** R0 adapter: retains the existing session-aware, accessible navigation logic. */
export type PublicNavProps = ComponentProps<typeof Navbar>;
export default function PublicNav(props: PublicNavProps) { return <Navbar {...props} />; }
