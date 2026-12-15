import { MapContainer, TileLayer, Marker, Popup, useMapEvents, useMap } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import 'leaflet/dist/leaflet.css';
import 'react-leaflet-cluster/dist/assets/MarkerCluster.css';
import 'react-leaflet-cluster/dist/assets/MarkerCluster.Default.css';
import L from 'leaflet';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import { Link } from 'react-router-dom';
import { useEffect } from 'react';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const center = [18.6298, 73.7997];
const icons = {
  Submitted: '#2563eb', 'Under Review': '#d97706', Assigned: '#7c3aed',
  'In Progress': '#ea580c', Resolved: '#059669', Rejected: '#64748b',
};
const pin = (status) => L.divIcon({ className: '', html: `<span style="display:block;width:18px;height:18px;border:3px solid white;border-radius:50%;background:${icons[status] || '#2563eb'};box-shadow:0 1px 5px #333"></span>`, iconSize: [18, 18], iconAnchor: [9, 9] });

function PickPoint({ value, onChange }) {
  const map = useMap();
  useEffect(() => { if (value) map.setView([value.lat, value.lng], Math.max(map.getZoom(), 14)); }, [value, map]);
  useMapEvents({ click(e) { onChange({ lat: Number(e.latlng.lat.toFixed(6)), lng: Number(e.latlng.lng.toFixed(6)) }); } });
  return value ? <Marker position={[value.lat, value.lng]} /> : null;
}

export function LocationPicker({ value, onChange, height = '300px' }) {
  return <MapContainer center={value ? [value.lat, value.lng] : center} zoom={12} style={{ height, width: '100%' }} scrollWheelZoom>
    <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
    <PickPoint value={value} onChange={onChange} />
  </MapContainer>;
}

export default function ComplaintMap({ complaints, height = '560px' }) {
  return <MapContainer center={center} zoom={12} style={{ height, width: '100%' }} scrollWheelZoom>
    <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
    <MarkerClusterGroup chunkedLoading>
      {complaints.map((c) => c.coordinates?.lat != null && <Marker key={c._id || c.complaintId} position={[c.coordinates.lat, c.coordinates.lng]} icon={pin(c.status)}>
        <Popup><div className="space-y-1"><strong>{c.title}</strong><div>{c.complaintId}</div><div>{c.status}</div>{c._id && <Link className="text-blue-700 underline" to={`/complaints/${c._id}`}>View details</Link>}</div></Popup>
      </Marker>)}
    </MarkerClusterGroup>
  </MapContainer>;
}
