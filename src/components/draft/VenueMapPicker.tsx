import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AdvancedMarker,
  APIProvider,
  Map as GoogleMap,
  MapMouseEvent,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { ExternalLink, MapPin, Search, X } from 'lucide-react';
import { sanitizeHttpUrl } from '../../utils/safeUrl';
import { PaperBusyMark } from '../loading/PaperLoading';

interface VenueMapPickerProps {
  venue: string;
  address: string;
  googleMapsUrl: string;
  onChange: (next: { venue: string; address: string; googleMapsUrl: string }) => void;
}

interface LatLng {
  lat: number;
  lng: number;
}

const YANGON_CENTER: LatLng = { lat: 16.8409, lng: 96.1735 };
const ATTRIBUTION_IDS = ['gmp_mcp_codeassist_v1_aistudio'];

function isQuotaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err || '');
  return /RESOURCE_EXHAUSTED|OVER_QUERY_LIMIT|QuotaExceeded|OverQuota|429/i.test(msg);
}

function parseCoordsFromUrl(url: string): LatLng | null {
  if (!url) return null;
  const queryMatch = url.match(/[?&](?:query|q|ll)=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/i);
  if (queryMatch) {
    const lat = Number(queryMatch[1]);
    const lng = Number(queryMatch[2]);
    if (Number.isFinite(lat) && Number.isFinite(lng)) return { lat, lng };
  }
  const atMatch = url.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  if (atMatch) {
    const lat = Number(atMatch[1]);
    const lng = Number(atMatch[2]);
    if (Number.isFinite(lat) && Number.isFinite(lng)) return { lat, lng };
  }
  return null;
}

function useAutocompleteSuggestions(inputString: string, activeSearch: boolean) {
  const placesLib = useMapsLibrary('places');
  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const lastFetchedKeyRef = useRef<string | null>(null);

  const [suggestions, setSuggestions] = useState<google.maps.places.AutocompleteSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const trimmed = inputString.trim();

  useEffect(() => {
    if (!placesLib || !activeSearch) return;

    if (trimmed.length < 2) {
      lastFetchedKeyRef.current = null;
      setSuggestions((prev) => (prev.length > 0 ? [] : prev));
      setError(null);
      setIsLoading(false);
      return;
    }

    const requestKey = `${trimmed}::${retryCount}`;
    if (lastFetchedKeyRef.current === requestKey) return;

    let cancelled = false;
    let completed = false;

    const timerId = window.setTimeout(() => {
      if (cancelled) return;
      lastFetchedKeyRef.current = requestKey;

      const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
      if (!sessionTokenRef.current) {
        sessionTokenRef.current = new AutocompleteSessionToken();
      }

      setIsLoading(true);
      setError(null);

      AutocompleteSuggestion.fetchAutocompleteSuggestions({
        input: trimmed,
        sessionToken: sessionTokenRef.current,
        locationBias: {
          center: YANGON_CENTER,
          radius: 50000,
        },
      })
        .then((res) => {
          if (cancelled) return;
          completed = true;
          setSuggestions(res.suggestions || []);
          setIsLoading(false);
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          completed = true;
          setSuggestions([]);
          setIsLoading(false);
          if (isQuotaError(err)) {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          }
          setError('Could not load place suggestions right now.');
          console.error('Autocomplete request failed:', err);
        });
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
      if (!completed) {
        if (lastFetchedKeyRef.current === requestKey) {
          lastFetchedKeyRef.current = null;
        }
        setIsLoading(false);
      }
    };
  }, [placesLib, trimmed, activeSearch, retryCount]);

  const retry = useCallback(() => {
    lastFetchedKeyRef.current = null;
    setError(null);
    setRetryCount((c) => c + 1);
  }, []);

  const resetSession = useCallback(() => {
    sessionTokenRef.current = null;
    lastFetchedKeyRef.current = null;
    setError(null);
    setSuggestions([]);
    setIsLoading(false);
  }, []);

  return { suggestions, isLoading, error, retry, resetSession };
}

function MapViewportSync({ target }: { target: LatLng | null }) {
  const map = useMap();
  useEffect(() => {
    if (!map || !target) return;
    map.panTo(target);
    const zoom = map.getZoom();
    if (typeof zoom === 'number' && zoom < 14) {
      map.setZoom(15);
    }
  }, [map, target?.lat, target?.lng]);
  return null;
}

const VenueMapPickerInner: React.FC<VenueMapPickerProps> = ({
  venue,
  address,
  googleMapsUrl,
  onChange,
}) => {
  const placesLib = useMapsLibrary('places');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchActive, setSearchActive] = useState(false);
  const [selectingPlace, setSelectingPlace] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [pinCoords, setPinCoords] = useState<LatLng | null>(() => parseCoordsFromUrl(googleMapsUrl));
  const containerRef = useRef<HTMLDivElement>(null);

  const { suggestions, isLoading, error, retry, resetSession } = useAutocompleteSuggestions(
    venue,
    searchActive
  );

  useEffect(() => {
    const parsed = parseCoordsFromUrl(googleMapsUrl);
    if (parsed) {
      setPinCoords(parsed);
    } else if (!googleMapsUrl) {
      setPinCoords(null);
    }
  }, [googleMapsUrl]);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleSelectSuggestion = async (suggestion: google.maps.places.AutocompleteSuggestion) => {
    if (!placesLib || !suggestion.placePrediction) return;
    setSelectingPlace(true);
    setDetailError('');
    try {
      const place = suggestion.placePrediction.toPlace();
      await place.fetchFields({
        fields: ['displayName', 'formattedAddress', 'location', 'viewport', 'googleMapsURI'],
      });

      const nextVenue =
        place.displayName ||
        suggestion.placePrediction.mainText?.text ||
        suggestion.placePrediction.text.text ||
        venue;
      const nextAddress =
        place.formattedAddress || suggestion.placePrediction.secondaryText?.text || address;
      const loc = place.location;
      const coords = loc ? { lat: loc.lat(), lng: loc.lng() } : null;
      const nextUrl =
        place.googleMapsURI ||
        (coords ? `https://www.google.com/maps/search/?api=1&query=${coords.lat},${coords.lng}` : googleMapsUrl);

      if (coords) setPinCoords(coords);
      setSearchActive(false);
      setSearchOpen(false);
      resetSession();
      onChange({
        venue: nextVenue,
        address: nextAddress,
        googleMapsUrl: nextUrl,
      });
    } catch (err) {
      if (isQuotaError(err)) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
      setDetailError('Could not load details for that place. You can still enter the venue manually.');
      console.error('Place detail fetch halted:', err);
    } finally {
      setSelectingPlace(false);
    }
  };

  const handleMapClick = (event: MapMouseEvent) => {
    const latLng = event.detail.latLng;
    if (!latLng) return;
    const coords = { lat: latLng.lat, lng: latLng.lng };
    setPinCoords(coords);
    setSearchOpen(false);
    onChange({
      venue,
      address,
      googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${coords.lat.toFixed(6)},${coords.lng.toFixed(6)}`,
    });
  };

  const clearPin = () => {
    setPinCoords(null);
    setDetailError('');
    onChange({ venue, address: '', googleMapsUrl: '' });
  };

  const safeLink = sanitizeHttpUrl(googleMapsUrl);

  return (
    <div ref={containerRef} className="space-y-4">
      <div className="relative">
        <label className="block">
          <span className="font-arbitra-label text-[10px] text-[rgb(var(--muted))]">
            City or venue (search or type)
          </span>
          <div className="relative mt-1.5 flex items-center border-b-2 border-black/15 focus-within:border-[#8C54A3] transition-colors">
            <Search className="w-4 h-4 text-[rgb(var(--muted))] shrink-0 mr-2.5" aria-hidden="true" />
            <input
              type="text"
              value={venue}
              placeholder="Search hotel, hall, or city (e.g. Lotte Hotel, Yangon)"
              onFocus={() => {
                if (suggestions.length > 0) setSearchOpen(true);
              }}
              onChange={(event) => {
                setSearchActive(true);
                setSearchOpen(true);
                setDetailError('');
                onChange({
                  venue: event.target.value,
                  address,
                  googleMapsUrl,
                });
              }}
              className="w-full bg-transparent py-2.5 font-arbitra-display text-xl sm:text-2xl font-medium text-[#1C1826] outline-none placeholder:text-black/25 placeholder:text-base placeholder:font-arbitra-body"
            />
            {(isLoading || selectingPlace) && (
              <span className="ml-2 inline-flex" role="status" aria-label="Searching places">
                <PaperBusyMark />
              </span>
            )}
            {venue && !isLoading && !selectingPlace && (
              <button
                type="button"
                aria-label="Clear venue"
                onClick={() => {
                  setSearchActive(false);
                  setSearchOpen(false);
                  resetSession();
                  setPinCoords(null);
                  onChange({ venue: '', address: '', googleMapsUrl: '' });
                }}
                className="p-1.5 text-[rgb(var(--muted))] hover:text-[#1C1826] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </label>

        {searchOpen && (suggestions.length > 0 || error) && (
          <div className="absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-xl border border-black/10 bg-white shadow-xl">
            {error && (
              <div className="flex items-center justify-between gap-2 px-4 py-3 text-xs text-rose-700 bg-rose-50/70">
                <span>{error}</span>
                <button
                  type="button"
                  onClick={retry}
                  className="font-semibold text-[#8C54A3] underline underline-offset-2 cursor-pointer"
                >
                  Retry
                </button>
              </div>
            )}
            {suggestions.length > 0 && (
              <ul role="listbox" aria-label="Venue suggestions" className="divide-y divide-black/6 max-h-60 overflow-y-auto">
                {suggestions.map((suggestion) => {
                  const pred = suggestion.placePrediction;
                  if (!pred) return null;
                  const primary = pred.mainText?.text || pred.text.text;
                  const secondary = pred.secondaryText?.text || '';
                  return (
                    <li key={pred.placeId || pred.text.text}>
                      <button
                        type="button"
                        onClick={() => void handleSelectSuggestion(suggestion)}
                        className="w-full px-4 py-3 text-left flex items-start gap-3 hover:bg-[#FAF8FC] transition-colors cursor-pointer"
                      >
                        <MapPin className="w-4 h-4 text-[#8C54A3] shrink-0 mt-0.5" />
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold text-[#1C1826] truncate">{primary}</span>
                          {secondary && (
                            <span className="block text-xs text-[rgb(var(--muted))] truncate">{secondary}</span>
                          )}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </div>

      {detailError && <p className="text-xs text-amber-800">{detailError}</p>}

      <div className="overflow-hidden rounded-2xl border border-black/10 bg-white">
        <div className="h-56 sm:h-64 w-full relative">
          <GoogleMap
            mapId="DEMO_MAP_ID"
            defaultCenter={pinCoords || YANGON_CENTER}
            defaultZoom={pinCoords ? 15 : 12}
            gestureHandling="cooperative"
            disableDefaultUI
            zoomControl
            onClick={handleMapClick}
            internalUsageAttributionIds={ATTRIBUTION_IDS}
          >
            <MapViewportSync target={pinCoords} />
            {pinCoords && (
              <AdvancedMarker position={pinCoords} title={venue || 'Event venue'}>
                <Pin background="#8C54A3" glyphColor="#FFFFFF" borderColor="#1C1826" />
              </AdvancedMarker>
            )}
          </GoogleMap>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/8 bg-[#FAF8FC] px-3.5 py-2.5 text-xs">
          <div className="min-w-0 flex items-center gap-2 text-[rgb(var(--muted))]">
            <MapPin className="w-3.5 h-3.5 text-[#8C54A3] shrink-0" />
            <span className="truncate">
              {address || (pinCoords ? 'Pin dropped on map for guests' : 'Search above or tap the map to drop a guest pin')}
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {safeLink && (
              <a
                href={safeLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#8C54A3] hover:underline"
              >
                <span>Open Maps</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
            {(pinCoords || address) && (
              <button
                type="button"
                onClick={clearPin}
                className="text-[rgb(var(--muted))] hover:text-[#1C1826] cursor-pointer"
              >
                Clear pin
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export const VenueMapPicker: React.FC<VenueMapPickerProps> = (props) => {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    return (
      <div className="space-y-4">
        <label className="block">
          <span className="font-arbitra-label text-[10px] text-[rgb(var(--muted))]">
            City or venue (optional)
          </span>
          <input
            type="text"
            value={props.venue}
            placeholder="e.g. Lotte Hotel, Yangon"
            onChange={(event) =>
              props.onChange({
                venue: event.target.value,
                address: props.address,
                googleMapsUrl: props.googleMapsUrl,
              })
            }
            className="mt-1.5 w-full border-b-2 border-black/15 focus:border-[#8C54A3] bg-transparent py-2.5 font-arbitra-display text-2xl sm:text-3xl font-medium text-[#1C1826] outline-none transition-colors placeholder:text-black/25"
          />
        </label>
      </div>
    );
  }

  return (
    <APIProvider apiKey={apiKey} language="en" region="MM">
      <VenueMapPickerInner {...props} />
    </APIProvider>
  );
};
