import React from 'react';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';

interface LogoMarkProps {
  size?: number;
}

export function LogoMark({ size = 56 }: LogoMarkProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120" fill="none">
      <Defs>
        <LinearGradient id="resumeCardGrad" x1="16" y1="12" x2="90" y2="106" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor="#6C4DFF" />
          <Stop offset="100%" stopColor="#3B82F6" />
        </LinearGradient>
        <LinearGradient id="sparkBadgeGrad" x1="66" y1="62" x2="112" y2="110" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor="#A78BFA" />
          <Stop offset="100%" stopColor="#38BDF8" />
        </LinearGradient>
      </Defs>

      <Rect x="22" y="14" width="64" height="86" rx="14" fill="url(#resumeCardGrad)" />
      <Rect x="28" y="20" width="52" height="74" rx="10" fill="#0F172A" fillOpacity={0.18} />

      <Rect x="34" y="32" width="28" height="5" rx="2.5" fill="#FFFFFF" fillOpacity={0.95} />
      <Rect x="34" y="43" width="38" height="4" rx="2" fill="#E2E8F0" fillOpacity={0.75} />
      <Rect x="34" y="51" width="32" height="4" rx="2" fill="#E2E8F0" fillOpacity={0.6} />
      <Rect x="34" y="64" width="22" height="4" rx="2" fill="#C4B5FD" fillOpacity={0.95} />
      <Rect x="34" y="72" width="34" height="4" rx="2" fill="#E2E8F0" fillOpacity={0.5} />

      <Circle cx="86" cy="84" r="22" fill="#0F172A" />
      <Circle cx="86" cy="84" r="18" fill="url(#sparkBadgeGrad)" />
      <Path
        d="M86 71C87.1 78.2 91.8 82.9 99 84C91.8 85.1 87.1 89.8 86 97C84.9 89.8 80.2 85.1 73 84C80.2 82.9 84.9 78.2 86 71Z"
        fill="#FFFFFF"
      />
    </Svg>
  );
}
