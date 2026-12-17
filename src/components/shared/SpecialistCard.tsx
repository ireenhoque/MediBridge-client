import { CalendarClock, MapPin, Stethoscope, Video } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import type { DemoSpecialist } from '@/lib/demo-data';
import { cn } from '@/lib/utils';

interface SpecialistCardProps {
  specialist: DemoSpecialist;
  onViewProfile?: (specialist: DemoSpecialist) => void;
}

export function SpecialistCard({ specialist, onViewProfile }: SpecialistCardProps) {
  const initials = specialist.name
    .replace(/^Dr\.\s*/i, '')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <Card className="flex h-full flex-col justify-between transition-shadow hover:shadow-md">
      <CardHeader className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-teal-600/15 text-sm font-semibold text-teal-700 dark:text-teal-300">
              {initials}
            </div>
            <div>
              <h3 className="font-semibold leading-snug text-foreground">{specialist.name}</h3>
              <p className="text-xs text-muted-foreground">{specialist.qualification}</p>
            </div>
          </div>
          <Badge variant="secondary" className="shrink-0 text-[10px]">
            Demo Preview
          </Badge>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Badge className="bg-teal-600/10 text-teal-700 hover:bg-teal-600/15 dark:text-teal-300">
            <Stethoscope className="mr-1 size-3" />
            {specialist.specialty}
          </Badge>
          <Badge variant="outline">{specialist.experienceYears} yrs exp.</Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-2.5 text-sm text-muted-foreground">
        <div className="flex items-center gap-2">
          <MapPin className="size-4 shrink-0 text-teal-600" />
          <span className="truncate">
            {specialist.clinicName} · {specialist.location}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Video className="size-4 shrink-0 text-teal-600" />
          <span>{specialist.modes.join(' & ')}</span>
        </div>
        <div className="flex items-center gap-2">
          <CalendarClock className="size-4 shrink-0 text-teal-600" />
          <span>Next sample slot: {specialist.nextAvailable}</span>
        </div>
      </CardContent>

      <CardFooter className="flex items-center justify-between border-t pt-4">
        <div>
          <p className="text-xs text-muted-foreground">Consultation Fee</p>
          <p className="text-lg font-bold text-foreground">${specialist.consultationFee}</p>
        </div>

        {onViewProfile ? (
          <button
            type="button"
            onClick={() => onViewProfile(specialist)}
            className={cn(
              buttonVariants({ variant: 'default', size: 'default' }),
              'bg-teal-600 text-white hover:bg-teal-700',
            )}
          >
            View Profile
          </button>
        ) : (
          <Link
            href={`/specialists?specialist=${specialist.id}`}
            className={cn(
              buttonVariants({ variant: 'default', size: 'default' }),
              'bg-teal-600 text-white hover:bg-teal-700',
            )}
          >
            View Profile
          </Link>
        )}
      </CardFooter>
    </Card>
  );
}
