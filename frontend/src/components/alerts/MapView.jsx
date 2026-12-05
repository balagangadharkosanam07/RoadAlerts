import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ExternalLink, MapPin, Search } from 'lucide-react';
import { buildGoogleMapsLink } from '../../utils/formatters';

// Default Vijayawada corridor center for interactive picker
const VIJAYAWADA_CENTER = [16.5062, 80.648];

const PIN_ICON = L.divIcon({
  className: 'custom-leaflet-pin',
  html: '<div style="width:18px;height:18px;border-radius:50%;background:#1d4ed8;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35);"></div>',
  iconSize: [18, 18],
  iconAnchor: [9, 9]
});

export default function MapView({
  mode = 'display', // 'display' | 'picker'
  markers = [],
  selectedCoords = null,
  onSelectCoords
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return undefined;

    const initialCenter =
      selectedCoords?.latitude && selectedCoords?.longitude
        ? [Number(selectedCoords.latitude), Number(selectedCoords.longitude)]
        : markers[0]?.latitude && markers[0]?.longitude
          ? [Number(markers[0].latitude), Number(markers[0].longitude)]
          : VIJAYAWADA_CENTER;

    const map = L.map(containerRef.current).setView(initialCenter, 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    if (mode === 'picker') {
      map.on('click', (e) => {
        onSelectCoords?.({
          latitude: Number(e.latlng.lat.toFixed(6)),
          longitude: Number(e.latlng.lng.toFixed(6))
        });
      });
    }

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, [mode]);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    if (mode === 'picker' && selectedCoords?.latitude && selectedCoords?.longitude) {
      const pos = [Number(selectedCoords.latitude), Number(selectedCoords.longitude)];
      L.marker(pos, { icon: PIN_ICON }).addTo(group);
      map.panTo(pos);
      return;
    }

    const validMarkers = markers.filter(
      (m) => m.latitude !== null && m.longitude !== null && m.latitude !== undefined && m.longitude !== undefined
    );

    validMarkers.forEach((item) => {
      const marker = L.marker([Number(item.latitude), Number(item.longitude)], {
        icon: PIN_ICON
      }).addTo(group);
      marker.bindPopup(
        `<strong>${item.title || 'Road Alert'}</strong><br/>${item.road_name || ''} ${item.area || ''}`
      );
    });

    if (validMarkers.length === 1) {
      map.setView([Number(validMarkers[0].latitude), Number(validMarkers[0].longitude)], 15);
    } else if (validMarkers.length > 1) {
      const bounds = L.latLngBounds(
        validMarkers.map((m) => [Number(m.latitude), Number(m.longitude)])
      );
      map.fitBounds(bounds, { padding: [30, 30] });
    }
  }, [mode, markers, selectedCoords]);

  const handleGeocodeSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearching(true);
    setSearchError('');
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
          `${searchQuery.trim()}, Andhra Pradesh, India`
        )}`
      );
      const results = await res.json();
      if (!results?.length) {
        setSearchError('Location not found. Try clicking directly on the map.');
      } else {
        const lat = Number(Number(results[0].lat).toFixed(6));
        const lon = Number(Number(results[0].lon).toFixed(6));
        mapRef.current?.setView([lat, lon], 16);
        onSelectCoords?.({ latitude: lat, longitude: lon });
      }
    } catch {
      setSearchError('Map search unavailable; click directly on the map or enter coordinates.');
    } finally {
      setSearching(false);
    }
  };

  const gmapsUrl =
    selectedCoords?.latitude && selectedCoords?.longitude
      ? buildGoogleMapsLink(selectedCoords.latitude, selectedCoords.longitude)
      : markers[0]?.latitude && markers[0]?.longitude
        ? buildGoogleMapsLink(markers[0].latitude, markers[0].longitude)
        : null;

  return (
    <div>
      {mode === 'picker' && (
        <div style={{ marginBlockEnd: '0.65rem' }}>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <input
              type="text"
              className="input"
              style={{ flex: '1 1 220px' }}
              placeholder="Search road or landmark (e.g., Benz Circle, Vijayawada)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <button
              type="button"
              className="btn"
              onClick={handleGeocodeSearch}
              disabled={searching}
            >
              <Search size={15} aria-hidden="true" />
              {searching ? 'Searching…' : 'Find on Map'}
            </button>
          </div>
          {searchError && (
            <p className="field-hint" style={{ color: 'var(--color-red-700)', marginTop: '0.3rem' }}>
              {searchError}
            </p>
          )}
          <p className="field-hint" style={{ marginTop: '0.35rem' }}>
            <MapPin size={13} aria-hidden="true" style={{ display: 'inline', verticalAlign: 'middle' }} />{' '}
            Click anywhere on the map to pin exact latitude and longitude coordinates.
          </p>
        </div>
      )}

      <div ref={containerRef} className="map-box" aria-label="Interactive road location map" />

      {gmapsUrl && (
        <div style={{ marginBlockStart: '0.5rem' }}>
          <a href={gmapsUrl} target="_blank" rel="noreferrer" className="btn btn--sm">
            <ExternalLink size={14} aria-hidden="true" />
            View on Google Maps
          </a>
        </div>
      )}
    </div>
  );
}
