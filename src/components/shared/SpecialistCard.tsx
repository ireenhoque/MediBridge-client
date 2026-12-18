import { CheckCircle2, Heart, Loader2, MapPin, Star, Stethoscope, Video } from 'lucide-react';
import Link from 'next/link';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { formatBDT } from '@/lib/currency';
import { cn } from '@/lib/utils';
import type { ConsultationType, DoctorProfile } from '@/types';

interface SpecialistCardProps {
  specialist: DoctorProfile;
  onViewProfile?: (specialist: DoctorProfile) => void;
  isSaved?: boolean;
  isSaving?: boolean;
  onToggleSave?: (specialist: DoctorProfile) => void;
}

const CONSULTATION_LABELS: Record<ConsultationType, string> = {
  'in-person': 'In-Person Only',
  online: 'Online Video',
  both: 'Online & In-Person',
};

export function SpecialistCard({
  specialist,
  onViewProfile,
  isSaved = false,
  isSaving = false,
  onToggleSave,
}: SpecialistCardProps) {
  const initials = specialist.fullName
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
            <Avatar className="size-12 shrink-0">
              <AvatarImage src={specialist.profileImage ?? undefined} alt={specialist.fullName} />
              <AvatarFallback className="bg-teal-600/15 text-sm font-semibold text-teal-700 dark:text-teal-300">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div>
              <h3 className="font-semibold leading-snug text-foreground">{specialist.fullName}</h3>
              <p className="text-xs text-muted-foreground">{specialist.qualifications}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {specialist.verificationStatus === 'verified' && (
              <Badge
                variant="secondary"
                className="shrink-0 gap-1 bg-emerald-600/10 text-[10px] text-emerald-700 dark:text-emerald-300"
              >
                <CheckCircle2 className="size-3" />
                Verified
              </Badge>
            )}
            {onToggleSave && (
              <button
                type="button"
                disabled={isSaving}
                onClick={() => onToggleSave(specialist)}
                aria-label={
                  isSaved
                    ? `Remove ${specialist.fullName} from saved specialists`
                    : `Save ${specialist.fullName} to wishlist`
                }
                aria-pressed={isSaved}
                className="inline-flex size-8 items-center justify-center rounded-full border bg-background text-muted-foreground transition-colors hover:bg-muted disabled:opacity-50"
              >
                {isSaving ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Heart
                    className={cn(
                      'size-4',
                      isSaved ? 'fill-rose-500 text-rose-500' : 'text-muted-foreground',
                    )}
                  />
                )}
              </button>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Badge className="bg-teal-600/10 text-teal-700 hover:bg-teal-600/15 dark:text-teal-300">
            <Stethoscope className="mr-1 size-3" />
            {specialist.specialty}
          </Badge>
          <Badge variant="outline">{specialist.experienceYears} yrs exp.</Badge>
          {specialist.reviewCount > 0 && (
            <Badge variant="outline" className="gap-1">
              <Star className="size-3 fill-amber-500 text-amber-500" />
              {specialist.averageRating.toFixed(1)} ({specialist.reviewCount})
            </Badge>
          )}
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
          <span>{CONSULTATION_LABELS[specialist.consultationType]}</span>
        </div>
        {specialist.languages.length > 0 && (
          <p className="truncate text-xs text-muted-foreground">
            Languages: {specialist.languages.join(', ')}
          </p>
        )}
      </CardContent>

      <CardFooter className="flex items-center justify-between border-t pt-4">
        <div>
          <p className="text-xs text-muted-foreground">Consultation Fee</p>
          <p className="text-lg font-bold text-foreground">
            {formatBDT(specialist.consultationFee)}
          </p>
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
            href={`/specialists?specialist=${specialist._id}`}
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
