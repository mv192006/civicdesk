import { Landmark } from 'lucide-react';

export default function Logo({ light }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="flex h-10 w-10 items-center justify-center border-2 border-navy bg-white text-navy">
        <Landmark className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className={`text-xl font-bold tracking-tight ${light ? 'text-white' : 'text-navy'}`}>CivicDesk</span>
    </span>
  );
}
