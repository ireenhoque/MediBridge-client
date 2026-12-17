import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { DepartmentIcon } from '@/components/shared/DepartmentIcon';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { DEMO_DEPARTMENTS } from '@/lib/demo-data';
import { cn } from '@/lib/utils';

export default function DepartmentsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-10 max-w-2xl space-y-3">
        <Badge variant="secondary">Clinical Specialties</Badge>
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Medical Departments
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
          Select a department to explore common consultation areas and browse matching
          specialists in our directory.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {DEMO_DEPARTMENTS.map((dept) => (
          <Card key={dept.slug} className="flex h-full flex-col justify-between">
            <CardHeader className="space-y-3">
              <div className="flex size-11 items-center justify-center rounded-xl bg-teal-600/10 text-teal-700 dark:text-teal-300">
                <DepartmentIcon iconName={dept.iconName} className="size-6" />
              </div>
              <CardTitle className="text-xl">{dept.name}</CardTitle>
            </CardHeader>

            <CardContent className="space-y-4">
              <p className="text-sm leading-relaxed text-muted-foreground">
                {dept.description}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {dept.commonConditions.map((condition) => (
                  <Badge key={condition} variant="outline" className="text-xs font-normal">
                    {condition}
                  </Badge>
                ))}
              </div>
            </CardContent>

            <CardFooter className="border-t pt-4">
              <Link
                href={`/specialists?department=${dept.slug}`}
                className={cn(
                  buttonVariants({ variant: 'default', size: 'default' }),
                  'w-full bg-teal-600 text-white hover:bg-teal-700',
                )}
              >
                Browse {dept.name} Specialists
                <ArrowRight className="ml-2 size-4" />
              </Link>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}
