import {
  Armchair,
  Camera,
  Cloud,
  Cpu,
  Database,
  Headphones,
  Keyboard,
  Layers,
  Mic,
  Monitor,
  Mouse,
  Package,
  Server,
  Shield,
  Usb,
  Wifi,
  Zap,
} from 'lucide-react';

const ICON_MAP = {
  monitor: Monitor,
  headphones: Headphones,
  hub: Usb,
  keyboard: Keyboard,
  desk: Layers,
  server: Server,
  cloud: Cloud,
  camera: Camera,
  chair: Armchair,
  mouse: Mouse,
  wifi: Wifi,
  mic: Mic,
  database: Database,
  cpu: Cpu,
  zap: Zap,
  layers: Layers,
  shield: Shield,
};

export default function ProductThumb({ product, size = 'md' }) {
  const Icon = ICON_MAP[product?.icon] || Package;
  const [fromColor, toColor] = product?.palette || ['#4F46E5', '#2563EB'];

  const dimensions =
    size === 'sm'
      ? 'h-8 w-8 rounded-lg'
      : size === 'lg'
        ? 'h-14 w-14 rounded-2xl'
        : 'h-10 w-10 rounded-xl';

  const iconSize = size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-7 w-7' : 'h-5 w-5';

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center text-white shadow-sm ring-1 ring-black/5 dark:ring-white/10 ${dimensions}`}
      style={{
        background: `linear-gradient(135deg, ${fromColor}, ${toColor})`,
      }}
    >
      <Icon className={iconSize} strokeWidth={1.9} />
    </div>
  );
}
