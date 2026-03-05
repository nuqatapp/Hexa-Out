import React from "react";
import { G, Path, Circle, Defs, RadialGradient, Stop, Text } from "react-native-svg";
import { hexagonPath, directionAngle } from "@/game/hexMath";
import { Tile } from "@/game/types";
import { TileColors } from "@/constants/theme";

// ─── TYPES ───────────────────────────────────────────────────────────────────

interface TileSvgProps {
  tile: Tile;
  cx: number;
  cy: number;
  size: number;
  isHinted?: boolean;
  timerRemaining?: number;
  isPortalHighlighted?: boolean;
}

// ─── COLOUR HELPER ───────────────────────────────────────────────────────────

function getTileColor(tileId: string, direction: number, isIce: boolean, isLocked: boolean, isPortal: boolean, isTimed: boolean) {
  if (isLocked) {
    return { fill: "#4B5563", shadow: "#1F2937" };
  }
  if (isPortal) {
    return { fill: "#A855F7", shadow: "#7C3AED" };
  }
  if (isIce) {
    return { fill: "#67E8F9", shadow: "#0891B2" };
  }
  if (isTimed) {
    return { fill: "#F43F5E", shadow: "#BE123C" };
  }
  const hash = tileId.split('_').pop() || '0';
  const index = (parseInt(hash, 10) + direction) % TileColors.length;
  return TileColors[index];
}

// ─── SVG ICON HELPERS ────────────────────────────────────────────────────────
// Each helper returns an SVG element drawn at (cx, cy) inside the board SVG.

function getArrowIndicator(cx: number, cy: number, size: number, direction: number): React.ReactNode {
  const s = size * 0.65;
  const angle = directionAngle(direction as 0 | 1 | 2 | 3 | 4 | 5);

  const tipY2 = -s * 1.0;
  const headBaseY = -s * 0.3;
  const headWidth = s * 0.6;
  const shaftWidth = s * 0.18;
  const shaftBottom = s * 0.7;

  const arrowPath = `M 0 ${tipY2} L ${headWidth} ${headBaseY} L ${shaftWidth} ${headBaseY} L ${shaftWidth} ${shaftBottom} L ${-shaftWidth} ${shaftBottom} L ${-shaftWidth} ${headBaseY} L ${-headWidth} ${headBaseY} Z`;

  return (
    <G transform={`translate(${cx}, ${cy}) rotate(${angle})`}>
      <Path
        d={arrowPath}
        fill="rgba(0,0,0,0.5)"
        transform="translate(0, 3)"
      />
      <Path
        d={arrowPath}
        fill="#FFFFFF"
      />
      <Path
        d={arrowPath}
        fill="rgba(255,255,255,0.4)"
        transform="scale(0.85)"
      />
    </G>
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

function getTimerBadge(cx: number, cy: number, size: number, remaining: number): React.ReactNode {
  const badgeR = size * 0.24;
  const badgeX = cx + size * 0.45;
  const badgeY = cy - size * 0.45;
  const isUrgent = remaining <= 5;
  const bgColor = isUrgent ? "#DC2626" : "#991B1B";

  return (
    <G>
      <Circle cx={badgeX} cy={badgeY} r={badgeR} fill={bgColor} stroke="#FFFFFF" strokeWidth={1.5} />
      <Text
        x={badgeX}
        y={badgeY + badgeR * 0.35}
        fontSize={badgeR * 1.1}
        fontWeight="bold"
        fill="#FFFFFF"
        textAnchor="middle"
      >
        {remaining}
      </Text>
    </G>
  );
}

// ─── TILE RENDER ─────────────────────────────────────────────────────────────

export function TileSvg({ tile, cx, cy, size, isHinted = false, timerRemaining, isPortalHighlighted = false }: TileSvgProps) {
  const isIce = tile.hits > 1;
  const isLocked = tile.isLocked;
  const isPortal = !!tile.portalId;
  const isTimed = !!tile.isTimed;
  const tileColor = getTileColor(tile.id, tile.direction, isIce, isLocked, isPortal, isTimed);
  
  const shadowHexPath = hexagonPath(cx, cy + 3, size * 0.91);
  const hexPath = hexagonPath(cx, cy, size * 1.0);

  const fillColor = isHinted ? "#FBBF24" : tileColor.fill;
  const shadowColor = isHinted ? "#D97706" : tileColor.shadow;
  
  const gradientId = `tile-grad-${tile.id}`;
  const hasGradient = isLocked || isIce || isPortal || isTimed;

  return (
    <G>
      <Defs>
        {isIce && !isLocked && !isPortal && !isTimed && (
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
        {isTimed && !isLocked && !isPortal && !isIce && (
          <RadialGradient id={gradientId} cx="30%" cy="30%">
            <Stop offset="0%" stopColor="#FB7185" />
            <Stop offset="50%" stopColor="#F43F5E" />
            <Stop offset="100%" stopColor="#BE123C" />
          </RadialGradient>
        )}
      </Defs>
      <Path d={shadowHexPath} fill={shadowColor} />
      {isPortalHighlighted ? (
        <>
          <Path d={hexagonPath(cx, cy, size * 1.15)} fill="rgba(192, 132, 252, 0.3)" />
          <Path d={hexagonPath(cx, cy, size * 1.12)} fill="none" stroke="#E9D5FF" strokeWidth={2.5} opacity={0.9} />
        </>
      ) : null}
      <Path 
        d={hexPath} 
        fill={hasGradient ? `url(#${gradientId})` : fillColor} 
      />
      {isPortalHighlighted ? (
        <Path d={hexPath} fill="none" stroke="#FFFFFF" strokeWidth={2} opacity={0.8} />
      ) : null}
      {isIce && !isLocked && !isPortal && (
        <>
          <Circle cx={cx - size * 0.25} cy={cy - size * 0.15} r={size * 0.06} fill="rgba(255,255,255,0.6)" />
          <Circle cx={cx + size * 0.2} cy={cy + size * 0.1} r={size * 0.04} fill="rgba(255,255,255,0.4)" />
          <Path
            d={getIceCrackPath(cx, cy, size)}
            stroke="rgba(255,255,255,0.5)"
            strokeWidth={1}
            fill="none"
          />
          <Circle cx={cx + size * 0.45} cy={cy - size * 0.45} r={size * 0.22} fill="#0891B2" stroke="#FFFFFF" strokeWidth={1.5} />
          <Text
            x={cx + size * 0.45}
            y={cy - size * 0.38}
            fontSize={size * 0.22}
            fontWeight="bold"
            fill="#FFFFFF"
            textAnchor="middle"
          >
            2x
          </Text>
        </>
      )}
      {isPortal && (
        <>
          <Circle cx={cx - size * 0.2} cy={cy - size * 0.2} r={size * 0.05} fill="rgba(255,255,255,0.5)" />
          <Circle cx={cx + size * 0.15} cy={cy + size * 0.1} r={size * 0.03} fill="rgba(255,255,255,0.3)" />
        </>
      )}
      {isLocked ? (
        getLockIcon(cx, cy, size)
      ) : isPortal ? (
        <>
          {getPortalIcon(cx, cy, size)}
          {getArrowIndicator(cx, cy, size, tile.direction)}
        </>
      ) : (
        getArrowIndicator(cx, cy, size, tile.direction)
      )}
      {isTimed && !isLocked && timerRemaining !== undefined ? (
        getTimerBadge(cx, cy, size, timerRemaining)
      ) : null}
    </G>
  );
}
