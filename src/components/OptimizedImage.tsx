import React, { useState, useRef } from 'react';
import { IMAGES } from '@/config/images';

// Define allowed keys for IMAGES object
type ImageCategoryKey = 
  | 'hero' 
  | 'aiTools' 
  | 'privacy' 
  | 'contentCreation' 
  | 'monetization' 
  | 'learning' 
  | 'tools' 
  | 'community' 
  | 'learningPaths' 
  | 'backgrounds' 
  | 'fallbacks';

// Define allowed keys for fallbacks
type FallbackKey = 'default' | 'error' | 'loading';

interface OptimizedImageProps {
  src: string;
  alt: string;
  category?: ImageCategoryKey;
  key?: string;
  width?: number;
  height?: number;
  className?: string;
  loading?: 'lazy' | 'eager';
  sizes?: string;
  priority?: boolean;
  fallbackCategory?: ImageCategoryKey;
  fallbackKey?: FallbackKey;
  onError?: (error: React.SyntheticEvent<HTMLImageElement, Event>) => void;
  onLoad?: (event: React.SyntheticEvent<HTMLImageElement, Event>) => void;
}

/**
 * OptimizedImage Component
 * 
 * Features:
 * - Responsive picture tags for optimal loading
 * - Lazy loading for performance
 * - Fallback handling with gradient backgrounds
 * - SEO-friendly alt text
 * - Consistent styling with img-fluid and rounded classes
 * - Error handling with graceful fallbacks
 */
export default function OptimizedImage({
  src,
  alt,
  category,
  key: imageKey,
  width,
  height,
  className = '',
  loading = 'lazy',
  sizes,
  priority = false,
  fallbackCategory: fallbackBucket = 'fallbacks',
  fallbackKey = 'default',
  onError,
  onLoad,
  ...props
}: OptimizedImageProps) {
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  // Get fallback image if category and key are provided
  const fallbackSrc = category && imageKey 
    ? IMAGES[category]?.[imageKey as keyof typeof IMAGES[typeof category]] ||
      (IMAGES[fallbackBucket] as Record<FallbackKey, string>)[fallbackKey]
    : (IMAGES[fallbackBucket] as Record<FallbackKey, string>)[fallbackKey];

  // Handle image error
  const handleError = (error: React.SyntheticEvent<HTMLImageElement, Event>) => {
    console.warn(`Image failed to load: ${src}`);
    setHasError(true);
    onError?.(error);
  };

  // Handle image load
  const handleLoad = (event: React.SyntheticEvent<HTMLImageElement, Event>) => {
    setIsLoaded(true);
    onLoad?.(event);
  };

  // Prefer WebP from Unsplash when the URL does not already pin a format
  const withWebp = (baseSrc: string) => {
    if (!baseSrc.includes('unsplash.com')) return baseSrc;
    if (/[?&]fm=/.test(baseSrc)) return baseSrc;
    return `${baseSrc}${baseSrc.includes('?') ? '&' : '?'}fm=webp`;
  };

  // Generate responsive srcset for different screen sizes
  const generateSrcSet = (baseSrc: string, format?: 'webp') => {
    if (!baseSrc.includes('unsplash.com')) return baseSrc;
    const src = format === 'webp' ? withWebp(baseSrc) : baseSrc;
    
    // Generate different sizes for Unsplash images
    const sizes = [
      `${src}&w=400 400w`,
      `${src}&w=800 800w`,
      `${src}&w=1200 1200w`,
      `${src}&w=1600 1600w`
    ];
    
    return sizes.join(', ');
  };

  // Generate fallback gradient style
  const getFallbackStyle = () => {
    if (!hasError) return {};
    
    // Generate gradient based on category
    const gradients: Record<string, string> = {
      hero: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      aiTools: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
      privacy: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
      contentCreation: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
      monetization: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
      learning: 'linear-gradient(135deg, #30cfd0 0%, #330867 100%)',
      tools: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)',
      community: 'linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)'
    };
    
    const gradient = category && gradients[category] ? gradients[category] : gradients.hero;
    
    return {
      background: gradient,
      minHeight: height || 200,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: 'white',
      fontSize: '14px',
      fontWeight: '500'
    };
  };

  // If image has error, show fallback
  if (hasError) {
    return (
      <div 
        className={`img-fluid rounded ${className}`}
        style={getFallbackStyle()}
        role="img"
        aria-label={alt}
      >
        <span>{alt}</span>
      </div>
    );
  }

  // Generate picture element for responsive images
  const PictureComponent = () => (
    <picture>
      {/* WebP source for modern browsers */}
      {src.includes('unsplash.com') && (
        <source
          srcSet={generateSrcSet(src, 'webp')}
          type="image/webp"
          sizes={sizes}
        />
      )}
      
      {/* Fallback to original format */}
      <img
        ref={imgRef}
        src={src.includes('unsplash.com') ? withWebp(src) : src}
        srcSet={src.includes('unsplash.com') ? generateSrcSet(src, 'webp') : undefined}
        alt={alt}
        width={width}
        height={height}
        loading={priority ? 'eager' : loading}
        sizes={sizes}
        className={`img-fluid rounded transition-opacity duration-300 ${
          isLoaded ? 'opacity-100' : 'opacity-75'
        } ${className}`}
        onError={handleError}
        onLoad={handleLoad}
        style={{
          objectFit: 'cover',
          objectPosition: 'center'
        }}
        decoding="async"
        {...props}
      />
    </picture>
  );

  return (
    <div className="relative overflow-hidden rounded">
      <PictureComponent />
      
      {/* Loading skeleton */}
      {!isLoaded && (
        <div 
          className="absolute inset-0 bg-muted animate-pulse rounded"
          style={{
            background: 'linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)',
            backgroundSize: '200% 100%',
            animation: 'shimmer 1.5s infinite'
          }}
        />
      )}
      
      {/* Error fallback overlay */}
      {hasError && (
        <div 
          className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-primary/20 to-primary/40 rounded"
          style={getFallbackStyle()}
        >
          <div className="text-center p-4">
            <div className="text-2xl mb-2">🖼️</div>
            <div className="text-sm font-medium">{alt}</div>
            <div className="text-xs opacity-75 mt-1">Image unavailable</div>
          </div>
        </div>
      )}
    </div>
  );
}

// CSS for shimmer effect
const shimmerCSS = `
  @keyframes shimmer {
    0% {
      background-position: -200% 0;
    }
    100% {
      background-position: 200% 0;
    }
  }
`;

// Inject shimmer CSS into head
if (typeof document !== 'undefined') {
  const style = document.createElement('style');
  style.textContent = shimmerCSS;
  document.head.appendChild(style);
}
