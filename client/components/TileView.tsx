import React, { useEffect, useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { G, Path, Circle, Defs, RadialGradient, Stop, Text as SvgText } from "react-native-svg";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSequence,
  withRepeat,
  Easing,
} from "react-native-reanimated";
import { hexagonPath, axialToPixel, directionAngle, DIRECTIONS } from "@/game/hexMath";
import { Tile } from "@/game/types";
import { useTheme } from "@/hooks/useTheme";
import { GameSizes, TileColors } from "@/constants/theme";

// ─── SVG PATH HELPERS ────────────────────────────────────────────────────────

function getArrowPath(size: number): string {
  const s = size * 0.65;
  
  const tipY = -s * 1.0;
  const headBaseY = -s * 0.3;
  const headWidth = s * 0.6;
  const shaftWidth = s * 0.18;
  const shaftBottom = s * 0.7;
  
  return `M 0 ${tipY} L ${headWidth} ${headBaseY} L ${shaftWidth} ${headBaseY} L ${shaftWidth} ${shaftBottom} L ${-shaftWidth} ${shaftBottom} L ${-shaftWidth} ${headBaseY} L ${-headWidth} ${headBaseY} Z`;
}

function getIceCrackPath(size: number): string {
  const s = size * 0.6;
  return `
    M 0 ${-s * 0.8}
    L ${s * 0.15} ${-s * 0.4}
    L ${s * 0.4} ${-s * 0.3}
    M ${s * 0.15} ${-s * 0.4}
    L ${-s * 0.1} 0
    L ${s * 0.2} ${s * 0.3}
    M ${-s * 0.1} 0
    L ${-s * 0.35} ${s * 0.2}
    L ${-s * 0.2} ${s * 0.6}
    M ${-s * 0.35} ${s * 0.2}
    L ${-s * 0.5} ${-s * 0.1}
  `;
}

interface TileViewProps {
  tile: Tile;
  hexSize: number;
  canMove: boolean;
  isExiting: boolean;
  isCracking?: boolean;
  isBumping?: boolean;
  isHinted?: boolean;
  onPress?: () => void;
  boardScale: number;
  boardOffsetX: number;
  boardOffsetY: number;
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

const EXIT_DURATION = 300;
const CRACK_DURATION = 400;

const BUMP_DURATION = 320;

// ─── ANIMATION EFFECTS ───────────────────────────────────────────────────────

export function TileView({
  tile,
  hexSize,
  canMove,
  isExiting,
  isCracking = false,
  isBumping = false,
  isHinted = false,
  onPress,
  boardScale,
  boardOffsetX,
  boardOffsetY,
}: TileViewProps) {
  const { theme } = useTheme();
  const { x: pixelX, y: pixelY } = axialToPixel(tile.q, tile.r, hexSize);

  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);
  const crackOpacity = useSharedValue(0);
  const flashOpacity = useSharedValue(1);

  const isIce = tile.hits > 1;
  const isLocked = tile.isLocked;
  const isPortal = !!tile.portalId;
  const isTimed = !!tile.isTimed;
  const tileColor = useMemo(() => getTileColor(tile.id, tile.direction, isIce, isLocked, isPortal, isTimed), [tile.id, tile.direction, isIce, isLocked, isPortal, isTimed]);

  useEffect(() => {
    if (isExiting) {
      const dir = DIRECTIONS[tile.direction];
      const exitDistance = 400;
      translateX.value = withTiming(dir.q * exitDistance + dir.r * exitDistance * 0.5, {
        duration: EXIT_DURATION,
        easing: Easing.in(Easing.cubic),
      });
      translateY.value = withTiming(dir.r * exitDistance * 0.866, {
        duration: EXIT_DURATION,
        easing: Easing.in(Easing.cubic),
      });
      opacity.value = withTiming(0, {
        duration: EXIT_DURATION,
        easing: Easing.in(Easing.cubic),
      });
    } else if (isCracking) {
      crackOpacity.value = withSequence(
        withTiming(1, { duration: 100 }),
        withTiming(1, { duration: 200 }),
        withTiming(0, { duration: 100 })
      );
      scale.value = withSequence(
        withTiming(1.05, { duration: 100 }),
        withTiming(0.95, { duration: 150 }),
        withTiming(1, { duration: 150 })
      );
    } else if (isBumping) {
      const dir = DIRECTIONS[tile.direction];
      const bumpDist = 12 * boardScale;
      const pixelDx = Math.sqrt(3) * dir.q + (Math.sqrt(3) / 2) * dir.r;
      const pixelDy = (3 / 2) * dir.r;
      const mag = Math.sqrt(pixelDx * pixelDx + pixelDy * pixelDy);
      const normX = mag > 0 ? pixelDx / mag : 0;
      const normY = mag > 0 ? pixelDy / mag : 0;

      translateX.value = withSequence(
        withTiming(normX * bumpDist, { duration: 140, easing: Easing.out(Easing.cubic) }),
        withTiming(0, { duration: 180, easing: Easing.in(Easing.cubic) })
      );
      translateY.value = withSequence(
        withTiming(normY * bumpDist, { duration: 140, easing: Easing.out(Easing.cubic) }),
        withTiming(0, { duration: 180, easing: Easing.in(Easing.cubic) })
      );
    } else {
      translateX.value = 0;
      translateY.value = 0;
      scale.value = 1;
      opacity.value = 1;
      crackOpacity.value = 0;
    }
  }, [isExiting, isCracking, isBumping, tile.direction, translateX, translateY, opacity, scale, crackOpacity, boardScale]);

  const flashTier = isTimed && !isLocked && tile.timerSeconds != null && tile.timerSeconds > 0
    ? (tile.timerSeconds <= 5 ? 3 : tile.timerSeconds <= 15 ? 2 : 1)
    : 0;

  useEffect(() => {
    if (flashTier > 0) {
      const speed = flashTier === 3 ? 300 : flashTier === 2 ? 500 : 800;
      flashOpacity.value = withRepeat(
        withSequence(
          withTiming(0.4, { duration: speed, easing: Easing.inOut(Easing.ease) }),
          withTiming(1, { duration: speed, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        false
      );
    } else if (isTimed) {
      flashOpacity.value = withTiming(1, { duration: 200 });
    }
  }, [flashTier]);

  useEffect(() => {
    if (isHinted) {
      scale.value = withSequence(
        withTiming(1.1, { duration: 200 }),
        withTiming(1, { duration: 200 }),
        withTiming(1.1, { duration: 200 }),
        withTiming(1, { duration: 200 })
      );
    }
  }, [isHinted, scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
    opacity: opacity.value * flashOpacity.value,
  }));

  // ─── RENDER ──────────────────────────────────────────────────────────────

  const scaledHexSize = hexSize * boardScale;
  const tileSize = scaledHexSize * 1.0;
  const hexPath = hexagonPath(0, 0, tileSize);
  const shadowHexPath = hexagonPath(0, 3, tileSize * 0.95);
  const arrowPath = getArrowPath(tileSize);
  const crackPath = getIceCrackPath(tileSize);

  const screenX = pixelX * boardScale + boardOffsetX;
  const screenY = pixelY * boardScale + boardOffsetY;
  const tileScreenSize = scaledHexSize * 2.2;

  const fillColor = isHinted ? "#FBBF24" : tileColor.fill;
  const shadowColor = isHinted ? "#D97706" : tileColor.shadow;
  
  const arrowAngle = directionAngle(tile.direction);

  return (
    <Animated.View
      style={[
        styles.tileContainer,
        {
          left: screenX - tileScreenSize / 2,
          top: screenY - tileScreenSize / 2,
          width: tileScreenSize,
          height: tileScreenSize,
        },
        animatedStyle,
      ]}
    >
      <Pressable
        onPress={onPress}
        style={styles.pressable}
        testID={`tile-${tile.id}`}
      >
        <Svg
          width={tileScreenSize}
          height={tileScreenSize}
          viewBox={`${-tileSize * 1.1} ${-tileSize * 1.1} ${tileSize * 2.2} ${tileSize * 2.2}`}
        >
          <Defs>
            <RadialGradient id="iceGradient" cx="30%" cy="30%">
              <Stop offset="0%" stopColor="#A5F3FC" />
              <Stop offset="70%" stopColor="#67E8F9" />
              <Stop offset="100%" stopColor="#22D3EE" />
            </RadialGradient>
            <RadialGradient id="portalGradient" cx="30%" cy="30%">
              <Stop offset="0%" stopColor="#C084FC" />
              <Stop offset="50%" stopColor="#A855F7" />
              <Stop offset="100%" stopColor="#7C3AED" />
            </RadialGradient>
            <RadialGradient id="lockedGradient" cx="50%" cy="50%">
              <Stop offset="0%" stopColor="#6B7280" />
              <Stop offset="100%" stopColor="#374151" />
            </RadialGradient>
            <RadialGradient id="timedGradient" cx="30%" cy="30%">
              <Stop offset="0%" stopColor="#FB7185" />
              <Stop offset="50%" stopColor="#F43F5E" />
              <Stop offset="100%" stopColor="#BE123C" />
            </RadialGradient>
          </Defs>
          <Path d={shadowHexPath} fill={shadowColor} />
          <Path
            d={hexPath}
            fill={isLocked ? "url(#lockedGradient)" : isPortal ? "url(#portalGradient)" : isIce ? "url(#iceGradient)" : isTimed ? "url(#timedGradient)" : fillColor}
          />
          {isIce && !isLocked && (
            <>
              <Circle cx={-tileSize * 0.3} cy={-tileSize * 0.2} r={tileSize * 0.08} fill="rgba(255,255,255,0.6)" />
              <Circle cx={tileSize * 0.25} cy={tileSize * 0.1} r={tileSize * 0.05} fill="rgba(255,255,255,0.4)" />
              <Path
                d={crackPath}
                stroke="rgba(255,255,255,0.5)"
                strokeWidth={1.5}
                fill="none"
              />
              <Circle cx={tileSize * 0.45} cy={-tileSize * 0.45} r={tileSize * 0.22} fill="#0891B2" stroke="#FFFFFF" strokeWidth={1.5} />
              <SvgText
                x={tileSize * 0.45}
                y={-tileSize * 0.38}
                fontSize={tileSize * 0.22}
                fontWeight="bold"
                fill="#FFFFFF"
                textAnchor="middle"
              >
                2x
              </SvgText>
            </>
          )}
          {!isLocked && (
            <G transform={`rotate(${arrowAngle})`}>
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
          )}
          {isLocked && (
            <G>
              <Path
                d={`M ${-tileSize * 0.15} ${-tileSize * 0.05} 
                    L ${-tileSize * 0.15} ${tileSize * 0.15} 
                    L ${tileSize * 0.15} ${tileSize * 0.15} 
                    L ${tileSize * 0.15} ${-tileSize * 0.05} Z`}
                fill="#9CA3AF"
                stroke="#6B7280"
                strokeWidth={1}
              />
              <Path
                d={`M ${-tileSize * 0.09} ${-tileSize * 0.05}
                    L ${-tileSize * 0.09} ${-tileSize * 0.12}
                    A ${tileSize * 0.09} ${tileSize * 0.09} 0 0 1 ${tileSize * 0.09} ${-tileSize * 0.12}
                    L ${tileSize * 0.09} ${-tileSize * 0.05}`}
                fill="none"
                stroke="#6B7280"
                strokeWidth={2}
              />
            </G>
          )}
          {isPortal && (
            <G>
              <Circle cx={0} cy={0} r={tileSize * 0.18} fill="none" stroke="rgba(255,255,255,0.8)" strokeWidth={2} />
              <Circle cx={0} cy={0} r={tileSize * 0.09} fill="rgba(255,255,255,0.6)" />
            </G>
          )}
        </Svg>
        {isTimed && !isLocked && tile.timerSeconds != null ? (
          <View style={styles.timerOverlay}>
            <View style={[
              styles.timerBadge,
              { backgroundColor: tile.timerSeconds <= 5 ? "#EF4444" : "#991B1B" },
            ]}>
              <Text style={styles.timerText}>{tile.timerSeconds}</Text>
            </View>
          </View>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  tileContainer: {
    position: "absolute",
    zIndex: 10,
    overflow: "visible",
  },
  pressable: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  timerOverlay: {
    position: "absolute",
    top: -4,
    right: -4,
    zIndex: 20,
  },
  timerBadge: {
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  timerText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
    textAlign: "center",
  },
});
