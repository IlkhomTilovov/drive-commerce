import React, { useState, useRef, useEffect, useCallback, memo } from 'react';
import { cn } from '@/lib/utils';

interface OptimizedImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
  /** Priority loading - skip lazy loading for above-the-fold images */
  priority?: boolean;
  /** Aspect ratio for placeholder (e.g., "4/3", "1/1", "16/9") */
  aspectRatio?: string;
  /** Object fit behavior */
  objectFit?: 'cover' | 'contain' | 'fill' | 'none' | 'scale-down';
  /** Show blur placeholder while loading */
  showBlur?: boolean;
  /** Fallback element when image fails to load */
  fallback?: React.ReactNode;
  /** Container className for the wrapper */
  containerClassName?: string;
  /** Callback when image loads successfully */
  onLoadSuccess?: () => void;
  /** Callback when image fails to load */
  onLoadError?: () => void;
}

// Low quality image placeholder (tiny blur)
const generateBlurDataURL = (): string => {
  return 'data:image/svg+xml;base64,' + btoa(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40">
      <filter id="b" color-interpolation-filters="sRGB">
        <feGaussianBlur stdDeviation="20"/>
      </filter>
      <rect width="100%" height="100%" fill="hsl(var(--muted))" filter="url(#b)"/>
    </svg>
  `);
};

const OptimizedImage = memo<OptimizedImageProps>(({
  src,
  alt,
  priority = false,
  aspectRatio,
  objectFit = 'cover',
  showBlur = true,
  fallback,
  className,
  containerClassName,
  onLoadSuccess,
  onLoadError,
  loading,
  decoding,
  ...props
}) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [isInView, setIsInView] = useState(priority);
  const imgRef = useRef<HTMLImageElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Intersection Observer for lazy loading
  useEffect(() => {
    if (priority || isInView) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsInView(true);
            observer.disconnect();
          }
        });
      },
      {
        rootMargin: '50px 0px', // Start loading 50px before entering viewport
        threshold: 0.01,
      }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => observer.disconnect();
  }, [priority, isInView]);

  const handleLoad = useCallback(() => {
    setIsLoaded(true);
    setHasError(false);
    onLoadSuccess?.();
  }, [onLoadSuccess]);

  const handleError = useCallback(() => {
    setHasError(true);
    setIsLoaded(true);
    onLoadError?.();
  }, [onLoadError]);

  // Reset state when src changes
  useEffect(() => {
    setIsLoaded(false);
    setHasError(false);
  }, [src]);

  // Generate responsive srcSet for Supabase storage images
  const generateSrcSet = (imageSrc: string): string | undefined => {
    if (!imageSrc || !imageSrc.includes('supabase')) return undefined;
    
    // Supabase Storage transform sizes
    const sizes = [320, 640, 768, 1024, 1280, 1536];
    
    try {
      const url = new URL(imageSrc);
      return sizes
        .map((width) => {
          const transformedUrl = new URL(imageSrc);
          transformedUrl.searchParams.set('width', width.toString());
          transformedUrl.searchParams.set('quality', '80');
          transformedUrl.searchParams.set('format', 'webp');
          return `${transformedUrl.toString()} ${width}w`;
        })
        .join(', ');
    } catch {
      return undefined;
    }
  };

  // Responsive sizes attribute
  const defaultSizes = '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw';

  const objectFitClass = {
    cover: 'object-cover',
    contain: 'object-contain',
    fill: 'object-fill',
    none: 'object-none',
    'scale-down': 'object-scale-down',
  }[objectFit];

  if (hasError && fallback) {
    return (
      <div
        ref={containerRef}
        className={cn('relative overflow-hidden', containerClassName)}
        style={{ aspectRatio }}
      >
        {fallback}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={cn('relative overflow-hidden', containerClassName)}
      style={{ aspectRatio }}
    >
      {/* Blur placeholder */}
      {showBlur && !isLoaded && (
        <div
          className="absolute inset-0 animate-pulse"
          style={{
            backgroundImage: `url("${generateBlurDataURL()}")`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
      )}

      {/* Actual image */}
      {(isInView || priority) && (
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          loading={priority ? 'eager' : loading || 'lazy'}
          decoding={priority ? 'sync' : decoding || 'async'}
          fetchPriority={priority ? 'high' : 'auto'}
          srcSet={generateSrcSet(src)}
          sizes={props.sizes || defaultSizes}
          onLoad={handleLoad}
          onError={handleError}
          className={cn(
            'h-full w-full transition-opacity duration-300',
            objectFitClass,
            isLoaded ? 'opacity-100' : 'opacity-0',
            className
          )}
          {...props}
        />
      )}
    </div>
  );
});

OptimizedImage.displayName = 'OptimizedImage';

export { OptimizedImage };
export type { OptimizedImageProps };
