'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Info, Mail, PhoneCall, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.'),
  email: z.string().email('Please enter a valid email address.'),
  subject: z.string().trim().min(3, 'Subject must be at least 3 characters.'),
  message: z.string().trim().min(10, 'Message must be at least 10 characters.'),
});

type ContactFormValues = z.infer<typeof contactSchema>;

export default function ContactPage() {
  const [submittedPreview, setSubmittedPreview] = useState<ContactFormValues | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: '',
      email: '',
      subject: '',
      message: '',
    },
  });

  const onSubmit = (values: ContactFormValues) => {
    setSubmittedPreview(values);
    toast.info('Form validated locally (preview mode — no backend ticket endpoint connected yet).');
    reset();
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-10 max-w-2xl space-y-3">
        <Badge variant="secondary">Support</Badge>
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Contact MediBridge
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
          Have questions about specialist onboarding, appointment scheduling, or platform access?
          Send us an inquiry using the form below.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Send a Message</CardTitle>
              <CardDescription>
                Client-side validation is active. Backend support ticket delivery is not connected
                in Stage 2.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {submittedPreview && (
                <div className="flex items-start gap-2.5 rounded-lg border border-teal-600/30 bg-teal-600/10 p-3 text-sm text-teal-800 dark:text-teal-200">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                  <div>
                    <p className="font-medium">Inquiry validated in preview mode</p>
                    <p className="text-xs opacity-90">
                      Captured locally for &ldquo;{submittedPreview.subject}&rdquo; ({submittedPreview.email}).
                      No server request was sent.
                    </p>
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="contact-name">Full Name</Label>
                    <Input id="contact-name" placeholder="Your name" {...register('name')} />
                    {errors.name && (
                      <p className="text-xs text-destructive">{errors.name.message}</p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="contact-email">Email Address</Label>
                    <Input
                      id="contact-email"
                      type="email"
                      placeholder="you@example.com"
                      {...register('email')}
                    />
                    {errors.email && (
                      <p className="text-xs text-destructive">{errors.email.message}</p>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="contact-subject">Subject</Label>
                  <Input
                    id="contact-subject"
                    placeholder="e.g., Specialist verification inquiry"
                    {...register('subject')}
                  />
                  {errors.subject && (
                    <p className="text-xs text-destructive">{errors.subject.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="contact-message">Message</Label>
                  <textarea
                    id="contact-message"
                    rows={5}
                    placeholder="Describe how we can help..."
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
                    {...register('message')}
                  />
                  {errors.message && (
                    <p className="text-xs text-destructive">{errors.message.message}</p>
                  )}
                </div>

                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-teal-600 text-white hover:bg-teal-700"
                >
                  Validate & Preview Submission
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader className="space-y-1">
              <Mail className="size-5 text-teal-600" />
              <CardTitle className="text-base">General Support</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              <p>support@medibridge.demo</p>
              <p className="mt-1 text-xs">Sample support address for platform demonstration.</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="space-y-1">
              <PhoneCall className="size-5 text-teal-600" />
              <CardTitle className="text-base">Clinic Onboarding</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              <p>Sunday – Thursday, 9:00 AM – 6:00 PM</p>
              <p className="mt-1 text-xs">Account verification inquiries for registered specialists.</p>
            </CardContent>
          </Card>

          <Card className="border-amber-500/30 bg-amber-500/5">
            <CardHeader className="space-y-1">
              <ShieldAlert className="size-5 text-amber-600" />
              <CardTitle className="text-base">Medical Emergency Notice</CardTitle>
            </CardHeader>
            <CardContent className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
              <Info className="mt-0.5 size-4 shrink-0 text-amber-600" />
              <span>
                If you are experiencing a medical emergency, contact local emergency services or
                visit the nearest hospital emergency department immediately.
              </span>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
