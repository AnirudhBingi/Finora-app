import React from 'react';
import Svg, { Path, Circle } from 'react-native-svg';

interface BillchopIconProps {
  size?: number;
  color?: string;
}

export const BillchopIcon: React.FC<BillchopIconProps> = ({ size = 24, color = '#06B6D4' }) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {/* Bill/Receipt */}
      <Path
        d="M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"
        stroke={color}
        strokeWidth="2"
        fill="none"
      />
      {/* Lines on bill */}
      <Path d="M8 8h8M8 12h8M8 16h6" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
      {/* Knife cutting the bill */}
      <Path
        d="M17 5l-5 15"
        stroke={color}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Knife blade */}
      <Path
        d="M16 6l2-2"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
};

