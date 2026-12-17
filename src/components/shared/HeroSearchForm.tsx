'use client';

import { MapPin, Search } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function HeroSearchForm() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [location, setLocation] = useState('');

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (location.trim()) params.set('location', location.trim());
    const qs = params.toString();
    router.push(qs ? `/specialists?${qs}` : '/specialists');
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-6 flex flex-col gap-3 rounded-2xl border bg-card p-3 shadow-sm sm:flex-row sm:items-center"
    >
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search specialty, doctor, or clinic..."
          className="h-10 border-0 bg-transparent pl-9 shadow-none focus-visible:ring-0"
          aria-label="Search specialty or doctor"
        />
      </div>
      <div className="hidden h-6 w-px bg-border sm:block" />
      <div className="relative sm:w-48">
        <MapPin className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="text"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="City (e.g. Dhaka)"
          className="h-10 border-0 bg-transparent pl-9 shadow-none focus-visible:ring-0"
          aria-label="Filter by city"
        />
      </div>
      <Button
        type="submit"
        className="h-10 bg-teal-600 px-6 text-white hover:bg-teal-700"
      >
        Search Specialists
      </Button>
    </form>
  );
}
