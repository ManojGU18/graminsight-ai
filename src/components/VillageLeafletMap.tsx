import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { IndicatorKey, VillagePriorityResult } from '../types/graminsight';
import {
  getVillageProvenance,
  INDICATOR_LABELS,
  VERIFIED_HEALTHCARE_FACILITIES,
} from '../engine/analyticsEngine';

interface VillageLeafletMapProps {
  rankings: VillagePriorityResult[];
  selectedVillageId?: string;
  onSelectVillage: (villageId: string) => void;
  heightClass?: string;
}

type RiskLayerMode = 'composite' | 'water' | 'healthcare' | 'roads' | 'sanitation';

export const VillageLeafletMap: React.FC<VillageLeafletMapProps> = ({
  rankings,
  selectedVillageId,
  onSelectVillage,
  heightClass = 'h-[400px]',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const onSelectRef = useRef(onSelectVillage);
  onSelectRef.current = onSelectVillage;

  const [riskLayer, setRiskLayer] = useState<RiskLayerMode>('composite');
  const [districtFilter, setDistrictFilter] = useState<string>('ALL');
  const [showHealthcareFacilities, setShowHealthcareFacilities] = useState<boolean>(true);
  const [showRiskHeatmapAura, setShowRiskHeatmapAura] = useState<boolean>(true);

  const districts = useMemo(() => {
    const set = new Set(rankings.map((r) => r.village.district));
    return Array.from(set).sort();
  }, [rankings]);

  const filteredRankings = useMemo(() => {
    if (districtFilter === 'ALL') return rankings;
    return rankings.filter((r) => r.village.district === districtFilter);
  }, [rankings, districtFilter]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [15.3173, 75.7139], // Karnataka geographic center
      zoom: 7,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = layerGroup;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layerGroup = layerGroupRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();

    if (filteredRankings.length === 0) return;

    const bounds: [number, number][] = [];

    filteredRankings.forEach((item) => {
      const { village, developmentScore, rank, topDeficitIndicators } = item;
      if (!village.lat || !village.lng) return;

      bounds.push([village.lat, village.lng]);

      const activeScore =
        riskLayer === 'composite'
          ? developmentScore
          : village[riskLayer as IndicatorKey];

      const gapIntensity =
        activeScore === null || activeScore === undefined
          ? 45
          : Math.max(0, 100 - Number(activeScore));

      let fillColor = '#15803d'; // Stable green (score >= 76)
      if (activeScore === null || activeScore === undefined) {
        fillColor = '#64748b'; // Missing data slate
      } else if (activeScore < 50) {
        fillColor = '#dc2626'; // Critical red
      } else if (activeScore < 65) {
        fillColor = '#d97706'; // High priority amber
      } else if (activeScore < 76) {
        fillColor = '#0284c7'; // Moderate sky blue
      }

      // 1. Optional Geospatial Risk Heatmap Aura Circle proportional to sector deficit intensity
      if (showRiskHeatmapAura && gapIntensity >= 28) {
        const auraRadiusMeters = Math.round(6500 + gapIntensity * 260);
        L.circle([village.lat, village.lng], {
          radius: auraRadiusMeters,
          fillColor,
          color: fillColor,
          weight: 0.5,
          opacity: 0.3,
          fillOpacity: Math.min(0.32, 0.1 + (gapIntensity / 100) * 0.24),
          interactive: false,
        }).addTo(layerGroup);
      }

      const isSelected = village.id === selectedVillageId;
      const prov = getVillageProvenance(village);

      const marker = L.circleMarker([village.lat, village.lng], {
        radius: isSelected ? 11 : 8,
        fillColor,
        color: isSelected ? '#0f172a' : '#ffffff',
        weight: isSelected ? 3 : 2,
        opacity: 1,
        fillOpacity: 0.92,
      });

      const deficitText = topDeficitIndicators
        .map((k) => INDICATOR_LABELS[k])
        .join(', ');

      const layerLabel =
        riskLayer === 'composite'
          ? 'Composite Dev Score'
          : INDICATOR_LABELS[riskLayer as IndicatorKey];

      const popupDiv = document.createElement('div');
      popupDiv.className = 'text-xs text-slate-800 space-y-1 min-w-[220px]';
      popupDiv.innerHTML = `
        <div class="font-semibold text-sm text-slate-900">${village.name}</div>
        <div class="text-slate-500">${village.taluk} Taluk · ${village.district} District</div>
        <div class="text-[11px] font-mono text-slate-500">Coords: ${village.lat.toFixed(3)}°N, ${village.lng.toFixed(3)}°E (${prov.valueOrigin})</div>
        <div class="pt-1 flex justify-between border-t border-slate-200 font-mono">
          <span>${layerLabel}: <strong>${activeScore !== null ? `${activeScore}/100` : 'Missing'}</strong></span>
          <span>Rank: <strong>#${rank}</strong></span>
        </div>
        <div class="grid grid-cols-2 gap-x-2 text-[11px] font-mono text-slate-600 pt-0.5">
          <span>Water: ${village.water ?? 'N/A'}</span>
          <span>Health: ${village.healthcare ?? 'N/A'}</span>
          <span>Roads: ${village.roads ?? 'N/A'}</span>
          <span>Sanitation: ${village.sanitation ?? 'N/A'}</span>
        </div>
        <div class="text-slate-600">Key Gaps: <strong>${deficitText || 'None'}</strong></div>
      `;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = 'Inspect Village Profile →';
      btn.className =
        'mt-2 w-full px-2.5 py-1.5 bg-green-800 text-white rounded text-xs font-medium hover:bg-green-900 transition-colors cursor-pointer';
      btn.addEventListener('click', () => {
        onSelectRef.current(village.id);
      });
      popupDiv.appendChild(btn);

      marker.bindPopup(popupDiv);
      marker.on('click', () => {
        onSelectRef.current(village.id);
      });

      marker.addTo(layerGroup);
    });

    // 2. Plot Verified Nearby Healthcare Facilities (CHCs / 24x7 PHCs) & Referral Corridors
    if (showHealthcareFacilities) {
      const visibleFacilities =
        districtFilter === 'ALL'
          ? VERIFIED_HEALTHCARE_FACILITIES
          : VERIFIED_HEALTHCARE_FACILITIES.filter((f) => f.district === districtFilter);

      visibleFacilities.forEach((hcf) => {
        const hcfMarker = L.circleMarker([hcf.lat, hcf.lng], {
          radius: 7,
          fillColor: '#0f766e',
          color: '#ffffff',
          weight: 2,
          opacity: 1,
          fillOpacity: 0.95,
        });

        hcfMarker.bindPopup(`
          <div class="text-xs text-slate-800 space-y-1 min-w-[200px]">
            <div class="font-bold text-teal-900">+ ${hcf.name}</div>
            <div class="text-slate-600">${hcf.type}</div>
            <div class="text-slate-500">${hcf.taluk} Taluk · ${hcf.district} District</div>
            <div class="font-mono text-[11px] text-slate-700 pt-1 border-t border-slate-200">
              Doctors: <strong>${hcf.doctorsAvailable}</strong> · Emergency Beds: <strong>${hcf.emergencyBeds}</strong>
            </div>
            <div class="font-mono text-[10px] text-slate-500">
              Verified Coords: ${hcf.lat.toFixed(3)}°N, ${hcf.lng.toFixed(3)}°E · ${hcf.verifiedSource}
            </div>
          </div>
        `);
        hcfMarker.addTo(layerGroup);

        // Connect same-district villages to their referral CHC/PHC with a subtle dashed line
        filteredRankings
          .filter((r) => r.village.district === hcf.district)
          .forEach((r) => {
            L.polyline(
              [
                [r.village.lat, r.village.lng],
                [hcf.lat, hcf.lng],
              ],
              {
                color: '#0f766e',
                weight: 1.5,
                dashArray: '4 4',
                opacity: 0.55,
                interactive: false,
              }
            ).addTo(layerGroup);
          });
      });
    }

    if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [28, 28], maxZoom: 9 });
    } else if (bounds.length === 1) {
      map.setView(bounds[0], 10);
    }
  }, [
    filteredRankings,
    selectedVillageId,
    riskLayer,
    districtFilter,
    showHealthcareFacilities,
    showRiskHeatmapAura,
  ]);

  return (
    <div className="relative w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
      {/* Geospatial Risk Intelligence Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200 bg-slate-50 px-3.5 py-2 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-semibold text-slate-700">Risk Layer:</span>
          {(
            [
              { id: 'composite', label: 'Composite Risk' },
              { id: 'water', label: 'Water Gap' },
              { id: 'healthcare', label: 'Healthcare Gap' },
              { id: 'roads', label: 'Road Gap' },
              { id: 'sanitation', label: 'Sanitation Gap' },
            ] as { id: RiskLayerMode; label: string }[]
          ).map((layer) => (
            <button
              key={layer.id}
              type="button"
              onClick={() => setRiskLayer(layer.id)}
              className={`rounded px-2.5 py-1 text-[11px] font-medium transition-colors ${
                riskLayer === layer.id
                  ? 'bg-green-800 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              {layer.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="flex items-center gap-1 text-[11px] font-medium text-slate-700">
            <span>District:</span>
            <select
              aria-label="Filter Geospatial Map by District"
              value={districtFilter}
              onChange={(e) => setDistrictFilter(e.target.value)}
              className="rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] text-slate-900"
            >
              <option value="ALL">All Districts ({rankings.length})</option>
              {districts.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>

          <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-slate-700">
            <input
              type="checkbox"
              checked={showRiskHeatmapAura}
              onChange={(e) => setShowRiskHeatmapAura(e.target.checked)}
              className="accent-green-800"
            />
            <span>Risk Heatmap</span>
          </label>

          <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-teal-900">
            <input
              type="checkbox"
              checked={showHealthcareFacilities}
              onChange={(e) => setShowHealthcareFacilities(e.target.checked)}
              className="accent-teal-700"
            />
            <span>CHC/PHC Centres ({VERIFIED_HEALTHCARE_FACILITIES.length})</span>
          </label>
        </div>
      </div>

      <div
        ref={containerRef}
        data-testid="village-leaflet-map"
        className={`w-full ${heightClass}`}
      />
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-600">
        <span className="font-medium text-slate-700">
          Verified Geospatial Risk Intelligence · Active Layer:{' '}
          <strong className="text-slate-900">
            {riskLayer === 'composite'
              ? 'Composite Development Score'
              : INDICATOR_LABELS[riskLayer as IndicatorKey]}
          </strong>
        </span>
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-xs bg-red-600" />
            Critical (&lt;50)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-xs bg-amber-600" />
            High Gap (50–64)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-xs bg-sky-600" />
            Moderate (65–75)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-xs bg-green-700" />
            Stable (76+)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-teal-700" />
            Verified CHC/PHC Referral Centre
          </span>
        </div>
      </div>
    </div>
  );
};

