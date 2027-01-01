import {
  AbsoluteFill,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

type ChangeDirection = "up" | "down" | "neutral";

interface ComparisonCardProps {
  leftLabel: string;
  rightLabel: string;
  leftValue: string;
  rightValue: string;
  leftColor?: string;
  rightColor?: string;
  title?: string;
  changeIndicator?: string;
  changeDirection?: ChangeDirection;
  backgroundColor?: string;
  cardBackgroundColor?: string;
  textColor?: string;
  fontFamily?: string;
  titleFontSize?: number;
  labelFontSize?: number;
  valueFontSize?: number;
}


interface ComparisonSideProps {
  accentColor: string;
  fontFamily: string;
  label: string;
  labelFontSize: number;
  opacity: number;
  slide: number;
  scale: number;
  textColor: string;
  value: string;
  valueFontSize: number;
}

const ComparisonSide: React.FC<ComparisonSideProps> = ({
  accentColor,
  fontFamily,
  label,
  labelFontSize,
  opacity,
  slide,
  scale,
  textColor,
  value,
  valueFontSize,
}) => (
  <div
    style={{
      flex: 1,
      display: "flex",
      flexDirection: "column",
      justifyContent: "center",
      alignItems: "center",
      padding: "48px 32px",
      opacity,
      transform: `translateX(${slide}px) scale(${scale})`,
      gap: 16,
    }}
  >
    <div style={{ width: 48, height: 4, backgroundColor: accentColor, borderRadius: 2, marginBottom: 8 }} />
    <div style={{ fontFamily, fontWeight: 600, fontSize: labelFontSize, color: textColor, opacity: 0.7, textTransform: "uppercase", letterSpacing: "0.05em" }}>
      {label}
    </div>
    <div style={{ fontFamily, fontWeight: 800, fontSize: valueFontSize, color: accentColor, lineHeight: 1.1 }}>
      {value}
    </div>
  </div>
);

interface ChangeBadgeProps {
  arrow: string;
  backgroundColor: string;
  color: string;
  fontFamily: string;
  indicator: string;
  opacity: number;
  scale: number;
}

const ChangeBadge: React.FC<ChangeBadgeProps> = ({ arrow, backgroundColor, color, fontFamily, indicator, opacity, scale }) => (
  <div style={{ position: "relative", zIndex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4, opacity, transform: `scale(${scale})` }}>
    <div style={{ width: 48, height: 48, borderRadius: 24, backgroundColor, display: "flex", justifyContent: "center", alignItems: "center", boxShadow: "0 1px 4px rgba(0,0,0,0.1)" }}>
      <span style={{ fontFamily, fontWeight: 700, fontSize: 24, color }}>{arrow}</span>
    </div>
    <div style={{ fontFamily, fontWeight: 700, fontSize: 18, color, whiteSpace: "nowrap" }}>{indicator}</div>
  </div>
);
export const ComparisonCard: React.FC<ComparisonCardProps> = ({
  leftLabel,
  rightLabel,
  leftValue,
  rightValue,
  leftColor = "#2563EB",
  rightColor = "#10B981",
  title,
  changeIndicator,
  changeDirection = "neutral",
  backgroundColor = "#FFFFFF",
  cardBackgroundColor = "#F3F4F6",
  textColor = "#1F2937",
  fontFamily = "Inter, system-ui, sans-serif",
  titleFontSize = 44,
  labelFontSize = 28,
  valueFontSize = 72,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Phase 1: Title + left side appears
  const titleOpacity = spring({
    frame,
    fps,
    config: { damping: 20 },
  });

  const leftOpacity = spring({
    frame: frame - 6,
    fps,
    config: { damping: 18 },
  });
  const leftSlide = spring({
    frame: frame - 6,
    fps,
    config: { damping: 14, stiffness: 90 },
    from: -40,
    to: 0,
  });
  const leftScale = spring({
    frame: frame - 6,
    fps,
    config: { damping: 12, stiffness: 100 },
    from: 0.9,
    to: 1,
  });

  // Phase 2: Divider draws in (vertical line)
  const dividerDraw = spring({
    frame: frame - 16,
    fps,
    config: { damping: 14, stiffness: 80 },
  });

  // Phase 3: Right side appears
  const rightOpacity = spring({
    frame: frame - 24,
    fps,
    config: { damping: 18 },
  });
  const rightSlide = spring({
    frame: frame - 24,
    fps,
    config: { damping: 14, stiffness: 90 },
    from: 40,
    to: 0,
  });
  const rightScale = spring({
    frame: frame - 24,
    fps,
    config: { damping: 12, stiffness: 100 },
    from: 0.9,
    to: 1,
  });

  // Phase 4: Change indicator
  const indicatorOpacity = spring({
    frame: frame - 32,
    fps,
    config: { damping: 15 },
  });
  const indicatorScale = spring({
    frame: frame - 32,
    fps,
    config: { damping: 10, stiffness: 130 },
    from: 0.6,
    to: 1,
  });

  // Arrow glyph based on direction
  const directionArrow =
    changeDirection === "up"
      ? "\u2191"
      : changeDirection === "down"
        ? "\u2193"
        : "\u2194";
  const directionColor =
    changeDirection === "up"
      ? "#10B981"
      : changeDirection === "down"
        ? "#EF4444"
        : "#9CA3AF";

  return (
    <AbsoluteFill
      style={{
        background: backgroundColor,
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          width: "80%",
          maxWidth: 1540,
          gap: 32,
        }}
      >
        {/* Title */}
        {title && (
          <div
            style={{
              fontFamily,
              fontWeight: 700,
              fontSize: titleFontSize,
              color: textColor,
              textAlign: "center",
              opacity: titleOpacity,
              letterSpacing: "-0.02em",
            }}
          >
            {title}
          </div>
        )}

        {/* Comparison container */}
        <div
          style={{
            display: "flex",
            flexDirection: "row",
            alignItems: "stretch",
            width: "100%",
            borderRadius: 16,
            backgroundColor: cardBackgroundColor,
            overflow: "hidden",
            boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
            minHeight: 280,
          }}
        >
            <ComparisonSide
            accentColor={leftColor}
            fontFamily={fontFamily}
            label={leftLabel}
            labelFontSize={labelFontSize}
            opacity={leftOpacity}
            slide={leftSlide}
            scale={leftScale}
            textColor={textColor}
            value={leftValue}
            valueFontSize={valueFontSize}
          />

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              width: 80,
              position: "relative",
            }}
          >
            <div
              style={{
                width: 2,
                height: `${dividerDraw * 100}%`,
                backgroundColor: "#D1D5DB",
                position: "absolute",
                top: `${((1 - dividerDraw) / 2) * 100}%`,
              }}
            />
            {changeIndicator && (
              <ChangeBadge
                arrow={directionArrow}
                backgroundColor={backgroundColor}
                color={directionColor}
                fontFamily={fontFamily}
                indicator={changeIndicator}
                opacity={indicatorOpacity}
                scale={indicatorScale}
              />
            )}
          </div>

          <ComparisonSide
            accentColor={rightColor}
            fontFamily={fontFamily}
            label={rightLabel}
            labelFontSize={labelFontSize}
            opacity={rightOpacity}
            slide={rightSlide}
            scale={rightScale}
            textColor={textColor}
            value={rightValue}
            valueFontSize={valueFontSize}
          />
        </div>
      </div>
    </AbsoluteFill>
  );
};
