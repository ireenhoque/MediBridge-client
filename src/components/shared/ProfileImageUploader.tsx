'use client';

import { Camera, Loader2, Upload, X } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { toast } from 'sonner';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { uploadProfileImage } from '@/lib/api';

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
// Matches the backend limit, kept below Vercel's ~4.5 MB request-body limit.
const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB
const MAX_IMAGE_SIZE_LABEL = '4 MB';

interface ProfileImageUploaderProps {
  currentImageUrl?: string | null;
  displayName: string;
  onUploaded: (imageUrl: string) => void | Promise<void>;
}

export function ProfileImageUploader({
  currentImageUrl,
  displayName,
  onUploaded,
}: ProfileImageUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const initials = (displayName || 'U')
    .replace(/^Dr\.\s*/i, '')
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      toast.error('Please select a JPEG, PNG, or WebP image.');
      e.target.value = '';
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      toast.error(`Image file size must not exceed ${MAX_IMAGE_SIZE_LABEL}.`);
      e.target.value = '';
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleClearSelection = () => {
    if (isUploading) return;
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleUpload = async () => {
    if (!selectedFile || isUploading) return;
    setIsUploading(true);
    try {
      const imageUrl = await uploadProfileImage(selectedFile);
      await onUploaded(imageUrl);
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
      setSelectedFile(null);
      setPreviewUrl(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      toast.success('Profile photo updated.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to upload profile photo.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="mb-5 flex flex-col gap-4 rounded-lg border bg-muted/20 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3.5">
        <Avatar className="size-16 shrink-0 border">
          <AvatarImage src={previewUrl ?? currentImageUrl ?? undefined} alt={displayName} />
          <AvatarFallback className="bg-teal-600/15 text-base font-semibold text-teal-700 dark:text-teal-300">
            {initials || 'U'}
          </AvatarFallback>
        </Avatar>
        <div className="space-y-0.5">
          <p className="text-sm font-medium text-foreground">Profile Photo</p>
          <p className="text-xs text-muted-foreground">
            {selectedFile
              ? `Selected: ${selectedFile.name}`
              : `JPEG, PNG, or WebP up to ${MAX_IMAGE_SIZE_LABEL}.`}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          disabled={isUploading}
          className="hidden"
          aria-label="Choose profile photo"
        />

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isUploading}
          onClick={() => fileInputRef.current?.click()}
        >
          <Camera className="mr-1.5 size-3.5" />
          {selectedFile ? 'Change' : 'Choose Photo'}
        </Button>

        {selectedFile && (
          <>
            <Button
              type="button"
              size="sm"
              disabled={isUploading}
              onClick={handleUpload}
              className="bg-teal-600 text-white hover:bg-teal-700"
            >
              {isUploading ? (
                <>
                  <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="mr-1.5 size-3.5" />
                  Upload
                </>
              )}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isUploading}
              onClick={handleClearSelection}
              aria-label="Cancel photo selection"
            >
              <X className="size-4" />
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
