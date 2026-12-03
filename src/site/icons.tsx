import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Svg({ size = 18, children, ...rest }: IconProps & { children: React.ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>
      {children}
    </svg>
  );
}

export const Icon = {
  Home: (p: IconProps) => <Svg {...p}><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V21h14V9.5" /><path d="M10 21v-6h4v6" /></Svg>,
  Search: (p: IconProps) => <Svg {...p}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></Svg>,
  Pin: (p: IconProps) => <Svg {...p}><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z" /><circle cx="12" cy="9.5" r="2.5" /></Svg>,
  Heart: ({ filled, ...p }: IconProps & { filled?: boolean }) => <Svg {...p} fill={filled ? "currentColor" : "none"}><path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20Z" /></Svg>,
  Verified: (p: IconProps) => <Svg {...p} fill="currentColor" stroke="none"><path d="M12 2.5 14.4 4l2.8-.2 1 2.6 2.4 1.5-.6 2.8 1 2.6-1.9 2.1-.1 2.8-2.7.8-1.6 2.3-2.7-.8-2.6 1.2-1.9-2.1-2.8-.5-.5-2.8-2-2 .9-2.7-.4-2.8 2.4-1.4 1-2.6 2.8.1Z" /><path d="m8.5 12.2 2.3 2.3 4.7-4.7" stroke="#fff" strokeWidth={2} fill="none" /></Svg>,
  Wifi: (p: IconProps) => <Svg {...p}><path d="M2.5 8.8a14 14 0 0 1 19 0" /><path d="M5.8 12.3a9 9 0 0 1 12.4 0" /><path d="M9.2 15.7a4 4 0 0 1 5.6 0" /><circle cx="12" cy="19" r=".8" fill="currentColor" /></Svg>,
  Drop: (p: IconProps) => <Svg {...p}><path d="M12 3s6 6.4 6 11a6 6 0 0 1-12 0c0-4.6 6-11 6-11Z" /></Svg>,
  Shield: (p: IconProps) => <Svg {...p}><path d="M12 3 5 6v5.5c0 4.4 3 8 7 9.5 4-1.5 7-5.1 7-9.5V6Z" /><path d="m9 12 2 2 4-4" /></Svg>,
  Book: (p: IconProps) => <Svg {...p}><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5Z" /><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5A2.5 2.5 0 0 1 4 20.5Z" /></Svg>,
  Bath: (p: IconProps) => <Svg {...p}><path d="M4 12h16v3a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5Z" /><path d="M6 12V5.5A2.5 2.5 0 0 1 10.8 4" /><path d="m7 20-1 2M17 20l1 2" /></Svg>,
  Car: (p: IconProps) => <Svg {...p}><path d="M5 16V11l2-5h10l2 5v5" /><path d="M3 16h18v3H3z" /><circle cx="7.5" cy="13" r=".6" fill="currentColor" /><circle cx="16.5" cy="13" r=".6" fill="currentColor" /></Svg>,
  Check: (p: IconProps) => <Svg {...p}><path d="m5 12.5 4.5 4.5L19 7.5" /></Svg>,
  Calendar: (p: IconProps) => <Svg {...p}><rect x="3.5" y="5" width="17" height="15.5" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4" /></Svg>,
  Phone: (p: IconProps) => <Svg {...p}><path d="M5 4h3.5l1.5 4.5-2.2 1.4a11 11 0 0 0 6.3 6.3l1.4-2.2L20 15.5V19a1.5 1.5 0 0 1-1.6 1.5C10.5 20 4 13.5 3.5 5.6A1.5 1.5 0 0 1 5 4Z" /></Svg>,
  Mail: (p: IconProps) => <Svg {...p}><rect x="3" y="5.5" width="18" height="13" rx="2" /><path d="m3.5 7 8.5 6 8.5-6" /></Svg>,
  User: (p: IconProps) => <Svg {...p}><circle cx="12" cy="8" r="4" /><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" /></Svg>,
  Map: (p: IconProps) => <Svg {...p}><path d="m9 4-6 2.5v14L9 18l6 2.5 6-2.5v-14L15 6.5Z" /><path d="M9 4v14M15 6.5v14" /></Svg>,
  Menu: (p: IconProps) => <Svg {...p}><path d="M4 7h16M4 12h16M4 17h16" /></Svg>,
  Close: (p: IconProps) => <Svg {...p}><path d="M6 6l12 12M18 6 6 18" /></Svg>,
  Arrow: (p: IconProps) => <Svg {...p}><path d="M5 12h14M13 6l6 6-6 6" /></Svg>,
  Back: (p: IconProps) => <Svg {...p}><path d="M19 12H5M11 6l-6 6 6 6" /></Svg>,
  Plus: (p: IconProps) => <Svg {...p}><path d="M12 5v14M5 12h14" /></Svg>,
  Image: (p: IconProps) => <Svg {...p}><rect x="3" y="4.5" width="18" height="15" rx="2" /><circle cx="9" cy="10" r="1.8" /><path d="m21 16-5-5-8 8.5" /></Svg>,
  Clock: (p: IconProps) => <Svg {...p}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></Svg>,
  Logout: (p: IconProps) => <Svg {...p}><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" /><path d="M10 16l-4-4 4-4M6 12h10" /></Svg>,
  Grid: (p: IconProps) => <Svg {...p}><rect x="4" y="4" width="7" height="7" rx="1.5" /><rect x="13" y="4" width="7" height="7" rx="1.5" /><rect x="4" y="13" width="7" height="7" rx="1.5" /><rect x="13" y="13" width="7" height="7" rx="1.5" /></Svg>,
  Sliders: (p: IconProps) => <Svg {...p}><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></Svg>,
  Edit: (p: IconProps) => <Svg {...p}><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16Z" /></Svg>,
  Trash: (p: IconProps) => <Svg {...p}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></Svg>,
  Instagram: (p: IconProps) => <Svg {...p}><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.2" cy="6.8" r=".9" fill="currentColor" /></Svg>,
  TikTok: (p: IconProps) => <Svg {...p}><path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5" /><path d="M14 3c.5 2.8 2.4 4.5 5 4.7" /></Svg>,
  Download: (p: IconProps) => <Svg {...p}><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" /></Svg>,
};

export function facilityIcon(name: string) {
  if (/wi-?fi|internet/i.test(name)) return Icon.Wifi;
  if (/water|borehole/i.test(name)) return Icon.Drop;
  if (/secur|gate|guard|fence|biometric|access/i.test(name)) return Icon.Shield;
  if (/study|desk/i.test(name)) return Icon.Book;
  if (/ensuite|bath|self-contained/i.test(name)) return Icon.Bath;
  if (/parking|cabro/i.test(name)) return Icon.Car;
  return Icon.Check;
}

/** The SafeStay mark from the proposal: an amber house. */
export function Logo({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="#15305B" />
      <path d="M32 13 11 30.5l3.6 4.2L18 32v18h11V39h6v11h11V32l3.4 2.7 3.6-4.2L44 24.4V15h-6v4.4Z" fill="#F5A623" />
    </svg>
  );
}

/** Flat building drawing used when a place has no photo yet (the proposal's illustration style). */
export function BuildingArt({ seed = 0 }: { seed?: number }) {
  const walls = ["#F3E3C3", "#D9E2EE", "#F6D2B8", "#DCEBE3"];
  const roofs = ["#B5523B", "#2F4F7A", "#7A4B2A", "#1F6B60"];
  const wall = walls[seed % walls.length];
  const roof = roofs[seed % roofs.length];
  const windows = [];
  for (let row = 0; row < 3; row += 1) for (let col = 0; col < 6; col += 1) windows.push(<rect key={`${row}-${col}`} x={86 + col * 38} y={62 + row * 34} width="24" height="18" rx="2" fill="#CFE6F5" stroke="#fff" strokeWidth="2" />);
  return (
    <svg className="building-art" viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Building illustration">
      <rect width="400" height="240" fill="#9CC3E2" />
      <circle cx="338" cy="44" r="22" fill="#F6E7A8" />
      <rect y="176" width="400" height="64" fill="#7FB069" />
      <rect x="70" y="40" width="260" height="140" fill={wall} />
      <rect x="62" y="32" width="276" height="12" rx="2" fill={roof} />
      {windows}
      <rect x="185" y="140" width="30" height="40" fill={roof} />
      <path d="M185 180h30l14 60h-58Z" fill="#D8CFB8" />
      <circle cx="46" cy="166" r="24" fill="#4E8F4A" /><rect x="43" y="180" width="6" height="16" fill="#6B4E3A" />
      <circle cx="356" cy="168" r="22" fill="#4E8F4A" /><rect x="353" y="180" width="6" height="16" fill="#6B4E3A" />
    </svg>
  );
}
