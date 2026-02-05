import React from "react";
import { G, Path, Circle, Defs, RadialGradient, Stop, Line } from "react-native-svg";
import { hexagonPath } from "@/game/hexMath";
import { Tile } from "@/game/types";
import { TileColors } from "@/constants/theme";

interface TileSvgProps {
  tile: Tile;
  cx: number;
  cy: number;
  size: number;
  isHinted?: boolean;
}

function getTileColor(tileId: string, rotation: number, isIce: boolean, isLocked: boolean, isPortal: boolean) {
  if (isLocked) {
    return { fill: "#4B5563", shadow: "#1F2937" };
  }
  if (isPortal) {
    return { fill: "#A855F7", shadow: "#7C3AED" };
  }
  if (isIce) {
    return { fill: "#67E8F9", shadow: "#0891B2" };
  }
  const hash = tileId.split('_').pop() || '0';
  const index = (parseInt(hash, 10) + Math.floor(rotation / 60)) % TileColors.length;
  return TileColors[index];
}

function getRotationIndicator(cx: number, cy: number, size: number, rotation: number, targetRotation: number): React.ReactNode {
  const s = size * 0.4;
  const isAligned = (rotation % 360) === (targetRotation % 360);
  
  const tipAngle = (rotation - 90) * (Math.PI / 180);
  const tipX = cx + Math.cos(tipAngle) * s * 0.9;
  const tipY = cy + Math.sin(tipAngle) * s * 0.9;
  
  const baseAngle = (rotation + 90) * (Math.PI / 180);
  const baseX = cx + Math.cos(baseAngle) * s * 0.4;
  const baseY = cy + Math.sin(baseAngle) * s * 0.4;
  
  const leftAngle = (rotation - 90 + 140) * (Math.PI / 180);
  const leftX = tipX + Math.cos(leftAngle) * s * 0.4;
  const leftY = tipY + Math.sin(leftAngle) * s * 0.4;
  
  const rightAngle = (rotation - 90 - 140) * (Math.PI / 180);
  const rightX = tipX + Math.cos(rightAngle) * s * 0.4;
  const rightY = tipY + Math.sin(rightAngle) * s * 0.4;
  
  return (
    <G>
      <Line
        x1={baseX}
        y1={baseY}
        x2={tipX}
        y2={tipY}
        stroke={isAligned ? "#4ADE80" : "#FFFFFF"}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <Path
        d={`M ${tipX} ${tipY} L ${leftX} ${leftY} L ${rightX} ${rightY} Z`}
        fill={isAligned ? "#4ADE80" : "#FFFFFF"}
      />
    </G>
  );
}

function getTargetIndicator(cx: number, cy: number, size: number, targetRotation: number): React.ReactNode {
  const s = size * 0.15;
  const angle = (targetRotation - 90) * (Math.PI / 180);
  const dotX = cx + Math.cos(angle) * size * 0.65;
  const dotY = cy + Math.sin(angle) * size * 0.65;
  
  return (
    <Circle
      cx={dotX}
      cy={dotY}
      r={s}
      fill="rgba(255,255,255,0.3)"
    />
  );
}

function getIceCrackPath(cx: number, cy: number, size: number): string {
  const s = size * 0.5;
  return `
    M ${cx} ${cy - s * 0.8}
    L ${cx + s * 0.15} ${cy - s * 0.4}
    L ${cx + s * 0.4} ${cy - s * 0.3}
    M ${cx + s * 0.15} ${cy - s * 0.4}
    L ${cx - s * 0.1} ${cy}
    L ${cx + s * 0.2} ${cy + s * 0.3}
    M ${cx - s * 0.1} ${cy}
    L ${cx - s * 0.35} ${cy + s * 0.2}
    L ${cx - s * 0.2} ${cy + s * 0.6}
    M ${cx - s * 0.35} ${cy + s * 0.2}
    L ${cx - s * 0.5} ${cy - s * 0.1}
  `;
}

function getLockIcon(cx: number, cy: number, size: number): React.ReactNode {
  const s = size * 0.25;
  return (
    <G>
      <Path
        d={`M ${cx - s * 0.6} ${cy - s * 0.2} 
            L ${cx - s * 0.6} ${cy + s * 0.6} 
            L ${cx + s * 0.6} ${cy + s * 0.6} 
            L ${cx + s * 0.6} ${cy - s * 0.2} Z`}
        fill="#9CA3AF"
        stroke="#6B7280"
        strokeWidth={1}
      />
      <Path
        d={`M ${cx - s * 0.35} ${cy - s * 0.2}
            L ${cx - s * 0.35} ${cy - s * 0.5}
            A ${s * 0.35} ${s * 0.35} 0 0 1 ${cx + s * 0.35} ${cy - s * 0.5}
            L ${cx + s * 0.35} ${cy - s * 0.2}`}
        fill="none"
        stroke="#6B7280"
        strokeWidth={2}
      />
    </G>
  );
}

function getPortalIcon(cx: number, cy: number, size: number): React.ReactNode {
  const s = size * 0.3;
  return (
    <G>
      <Circle cx={cx} cy={cy} r={s * 0.6} fill="none" stroke="rgba(255,255,255,0.8)" strokeWidth={2} />
      <Circle cx={cx} cy={cy} r={s * 0.3} fill="rgba(255,255,255,0.6)" />
    </G>
  );
}

export function TileSvg({ tile, cx, cy, size, isHinted = false }: TileSvgProps) {
  const isIce = tile.hits > 1;
  const isLocked = tile.isLocked;
  const isPortal = !!tile.portalId;
  const tileColor = getTileColor(tile.id, tile.rotation, isIce, isLocked, isPortal);
  
  const shadowHexPath = hexagonPath(cx, cy + 3, size * 0.9);
  const hexPath = hexagonPath(cx, cy, size * 0.88);

  const fillColor = isHinted ? "#FBBF24" : tileColor.fill;
  const shadowColor = isHinted ? "#D97706" : tileColor.shadow;
  
  const gradientId = `tile-grad-${tile.id}`;
  const isAligned = (tile.rotation % 360) === (tile.targetRotation % 360);

  return (
    <G>
      <Defs>
        {isIce && !isLocked && !isPortal && (
          <RadialGradient id={gradientId} cx="30%" cy="30%">
            <Stop offset="0%" stopColor="#A5F3FC" />
            <Stop offset="70%" stopColor="#67E8F9" />
            <Stop offset="100%" stopColor="#22D3EE" />
          </RadialGradient>
        )}
        {isLocked && (
          <RadialGradient id={gradientId} cx="50%" cy="50%">
            <Stop offset="0%" stopColor="#6B7280" />
            <Stop offset="100%" stopColor="#374151" />
          </RadialGradient>
        )}
        {isPortal && (
          <RadialGradient id={gradientId} cx="30%" cy="30%">
            <Stop offset="0%" stopColor="#C084FC" />
            <Stop offset="50%" stopColor="#A855F7" />
            <Stop offset="100%" stopColor="#7C3AED" />
          </RadialGradient>
        )}
      </Defs>
      {isAligned && !isLocked && (
        <Circle cx={cx} cy={cy} r={size * 1.1} fill="rgba(74, 222, 128, 0.2)" />
      )}
      <Path d={shadowHexPath} fill={shadowColor} />
      <Path 
        d={hexPath} 
        fill={(isLocked || isIce || isPortal) ? `url(#${gradientId})` : fillColor} 
        stroke={isAligned && !isLocked ? "#4ADE80" : "none"}
        strokeWidth={isAligned ? 2 : 0}
      />
      {isIce && !isLocked && !isPortal && (
        <>
          <Circle cx={cx - size * 0.25} cy={cy - size * 0.15} r={size * 0.06} fill="rgba(255,255,255,0.6)" />
          <Circle cx={cx + size * 0.2} cy={cy + size * 0.12} r={size * 0.04} fill="rgba(255,255,255,0.4)" />
          <Path
            d={getIceCrackPath(cx, cy, size)}
            stroke="rgba(255,255,255,0.5)"
            strokeWidth={1}
            fill="none"
          />
        </>
      )}
      {isPortal && (
        <>
          <Circle cx={cx - size * 0.2} cy={cy - size * 0.2} r={size * 0.05} fill="rgba(255,255,255,0.5)" />
          <Circle cx={cx + size * 0.15} cy={cy + size * 0.1} r={size * 0.03} fill="rgba(255,255,255,0.3)" />
        </>
      )}
      {!isLocked && getTargetIndicator(cx, cy, size, tile.targetRotation)}
      {isLocked ? (
        getLockIcon(cx, cy, size)
      ) : isPortal ? (
        <>
          {getPortalIcon(cx, cy, size)}
          {getRotationIndicator(cx, cy, size, tile.rotation, tile.targetRotation)}
        </>
      ) : (
        getRotationIndicator(cx, cy, size, tile.rotation, tile.targetRotation)
      )}
    </G>
  );
}
