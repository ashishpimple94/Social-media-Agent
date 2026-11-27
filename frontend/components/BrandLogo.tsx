"use client";

import React from "react";

export interface LogoConfig {
  type: "metrova" | "monogram" | "badge" | "custom";
  text: string;
  position: "top-right" | "top-left" | "bottom-right" | "bottom-left";
  style: "terracotta" | "obsidian" | "minimal" | "white";
  size: "sm" | "md" | "lg";
  opacity: number;
  customUrl?: string;
  onlyLogo?: boolean; // When true (default), renders strictly the pure logo graphic with no text
}

export const DEFAULT_LOGO_CONFIG: LogoConfig = {
  type: "metrova",
  text: "",
  position: "top-right",
  style: "minimal",
  size: "md",
  opacity: 100,
  onlyLogo: true,
};

/**
 * Sanitizes and normalizes any loaded LogoConfig from localStorage or props.
 * Guarantees that "Only Logo" is respected by default without any legacy pill boxes or text.
 */
export function sanitizeLogoConfig(raw?: any): LogoConfig {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_LOGO_CONFIG };
  return {
    type: raw.type === "custom" && raw.customUrl ? "custom" : (raw.type || "metrova"),
    text: raw.onlyLogo === false && raw.text ? raw.text : "",
    position: ["top-right", "top-left", "bottom-right", "bottom-left"].includes(raw.position)
      ? raw.position
      : "top-right",
    style: raw.onlyLogo === false && raw.style ? raw.style : "minimal",
    size: ["sm", "md", "lg"].includes(raw.size) ? raw.size : "md",
    opacity: typeof raw.opacity === "number" ? Math.min(100, Math.max(20, raw.opacity)) : 100,
    customUrl: raw.customUrl || undefined,
    onlyLogo: raw.onlyLogo !== false, // Always defaults to true: ONLY LOGO
  };
}

interface BrandLogoProps {
  config?: LogoConfig;
  className?: string;
  style?: React.CSSProperties;
}

export function PostPulseMarkSVG({
  size = 24,
  color,
  strokeColor = "#FF7A2E",
  dotColor = "#FF7A6E",
  className = "",
  style = {},
}: {
  size?: number;
  color?: string;
  strokeColor?: string;
  dotColor?: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  const activeStroke = color || strokeColor;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      style={{ display: "inline-block", verticalAlign: "middle", ...style }}
    >
      <circle
        cx="48"
        cy="48"
        r="42"
        fill="none"
        stroke={activeStroke}
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray="170 94"
        transform="rotate(-30 48 48)"
      />
      <circle
        cx="48"
        cy="48"
        r="26"
        fill="none"
        stroke={activeStroke}
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray="100 63"
        transform="rotate(-30 48 48)"
      />
      <circle cx="48" cy="48" r="10" fill={dotColor} />
    </svg>
  );
}

export function PostPulseFullLogoSVG({
  height = 30,
  width,
  postColor = "#FFFFFF",
  pulseColor = "#FF7A2E",
  dotColor = "#FF7A6E",
  className = "",
  style = {},
}: {
  height?: number;
  width?: number;
  postColor?: string;
  pulseColor?: string;
  dotColor?: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  const computedWidth = width || Math.round(height * 5);
  return (
    <svg
      width={computedWidth}
      height={height}
      viewBox="225 285 1150 230"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      style={{ display: "inline-block", verticalAlign: "middle", ...style }}
    >
      <g transform="translate(226.49849999999992,285.0) scale(2.3958333333333335)">
        <circle
          cx="48"
          cy="48"
          r="42"
          fill="none"
          stroke={pulseColor}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray="170 94"
          transform="rotate(-30 48 48)"
        />
        <circle
          cx="48"
          cy="48"
          r="26"
          fill="none"
          stroke={pulseColor}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray="100 63"
          transform="rotate(-30 48 48)"
        />
        <circle cx="48" cy="48" r="10" fill={dotColor} />
      </g>
      <path
        d="M517.0384999999999 466.5V333.5H571.7584999999999Q584.2984999999999 333.5 593.8934999999999 338.53499999999997Q603.4884999999999 343.57 608.9034999999999 352.69Q614.3185 361.81 614.3185 374.35V377.01Q614.3185 389.36 608.7135 398.57500000000005Q603.1084999999999 407.79 593.5134999999999 412.82500000000005Q583.9184999999999 417.86 571.7584999999999 417.86H542.1184999999999V466.5ZM542.1184999999999 395.06H569.2884999999999Q578.2185 395.06 583.7284999999999 390.12Q589.2384999999999 385.18 589.2384999999999 376.63V374.73Q589.2384999999999 366.18 583.7284999999999 361.24Q578.2185 356.3 569.2884999999999 356.3H542.1184999999999Z M673.0854999999999 469.16Q659.0255 469.16 647.8154999999999 463.46000000000004Q636.6054999999999 457.76 630.1454999999999 446.93Q623.6854999999999 436.1 623.6854999999999 420.9V417.86Q623.6854999999999 402.65999999999997 630.1454999999999 391.83Q636.6054999999999 381.0 647.8154999999999 375.3Q659.0255 369.6 673.0854999999999 369.6Q687.1455 369.6 698.3554999999999 375.3Q709.5654999999999 381.0 716.0255 391.83Q722.4854999999999 402.65999999999997 722.4854999999999 417.86V420.9Q722.4854999999999 436.1 716.0255 446.93Q709.5654999999999 457.76 698.3554999999999 463.46000000000004Q687.1455 469.16 673.0854999999999 469.16ZM673.0854999999999 447.88Q684.1054999999999 447.88 691.3254999999999 440.755Q698.5455 433.63 698.5455 420.33V418.43Q698.5455 405.13 691.4205 398.005Q684.2955 390.88 673.0854999999999 390.88Q662.0654999999999 390.88 654.8454999999999 398.005Q647.6254999999999 405.13 647.6254999999999 418.43V420.33Q647.6254999999999 433.63 654.8454999999999 440.755Q662.0654999999999 447.88 673.0854999999999 447.88Z M779.3525 469.16Q760.9224999999999 469.16 749.1424999999999 461.18Q737.3625 453.2 734.8924999999999 438.38L756.9324999999999 432.68Q758.2624999999999 439.33 761.3974999999999 443.13Q764.5324999999999 446.93 769.1874999999999 448.545Q773.8424999999999 450.16 779.3525 450.16Q787.7124999999999 450.16 791.7024999999999 447.21500000000003Q795.6924999999999 444.27 795.6924999999999 439.9Q795.6924999999999 435.53 791.8924999999999 433.155Q788.0924999999999 430.78 779.7325 429.26L774.4124999999999 428.31Q764.5324999999999 426.40999999999997 756.3625 423.085Q748.1924999999999 419.76 743.2524999999998 413.87Q738.3124999999999 407.98 738.3124999999999 398.67Q738.3124999999999 384.61 748.5724999999999 377.105Q758.8324999999999 369.6 775.5524999999999 369.6Q791.3224999999999 369.6 801.7724999999998 376.63Q812.2224999999999 383.65999999999997 815.4524999999999 395.06L793.2224999999999 401.9Q791.7024999999999 394.68 787.0474999999999 391.64Q782.3924999999999 388.6 775.5524999999999 388.6Q768.7124999999999 388.6 765.1025 390.975Q761.4925 393.35 761.4925 397.53Q761.4925 402.09000000000003 765.2924999999999 404.275Q769.0924999999999 406.46 775.5524999999999 407.6L780.8725 408.55Q791.5124999999999 410.45 800.1574999999999 413.58500000000004Q808.8024999999999 416.72 813.8374999999999 422.515Q818.8725 428.31 818.8725 438.19Q818.8725 453.01 808.1374999999999 461.08500000000004Q797.4024999999999 469.16 779.3525 469.16Z M871.5594999999998 466.5Q862.2494999999999 466.5 856.4544999999998 460.70500000000004Q850.6594999999999 454.91 850.6594999999999 445.22V392.02H827.0994999999999V372.26H850.6594999999999V343.0H874.5994999999998V372.26H900.4394999999998V392.02H874.5994999999998V441.04Q874.5994999999998 446.74 879.9194999999999 446.74H898.1594999999999V466.5Z"
        fill={postColor}
      />
      <path
        d="M918.3564072265624 466.5V333.5H971.1480417480467Q983.4220603027343 333.5 992.9505649414061 338.33551391601566Q1002.479069580078 343.17102783203126 1007.927317260742 352.0250463867187Q1013.3755649414061 360.8790649414062 1013.3755649414061 373.2195788574219V375.7465881347656Q1013.3755649414061 387.9635974121094 1007.7705649414061 396.91261596679686Q1002.1655649414062 405.86163452148435 992.6370603027342 410.6639007568359Q983.1085556640624 415.4661669921875 971.1480417480467 415.4661669921875H938.9147226562499V466.5ZM938.9147226562499 396.78887939453125H969.0770139160155Q979.868884033203 396.78887939453125 986.3430667724608 391.1174304199219Q992.8172495117186 385.4459814453125 992.8172495117186 375.43308349609373V373.53308349609375Q992.8172495117186 363.45369018554686 986.409562133789 357.81548889160155Q980.0018747558593 352.17728759765623 969.0770139160155 352.17728759765623H938.9147226562499Z M1065.0174257812498 468.1529907226562Q1054.3963979492185 468.1529907226562 1046.0649025878904 463.41721984863284Q1037.7334072265623 458.6814489746094 1033.007168823242 449.9176873779297Q1028.2809304199218 441.15392578125 1028.2809304199218 429.1649536132812V372.9249536132812H1047.8322365722654V427.66392578125Q1047.8322365722654 439.83331909179685 1053.888428588867 445.6520343017578Q1059.9446206054686 451.47074951171874 1070.6985463867186 451.47074951171874Q1082.8489675292967 451.47074951171874 1090.125884033203 443.4243005371094Q1097.4028005371092 435.3778515625 1097.4028005371092 420.2064953613281V372.9249536132812H1116.954106689453V466.5H1097.782800537109V452.48761596679685H1094.7617727050779Q1092.0828005371093 458.1685510253906 1085.280837646484 463.16077087402346Q1078.4788747558591 468.1529907226562 1065.0174257812498 468.1529907226562Z M1141.587416503906 466.5V333.5H1161.1387226562497V466.5Z M1224.1899768066405 469.16Q1206.3584350585936 469.16 1194.5451873779296 461.18Q1182.7319396972655 453.2 1180.1954443359373 437.1165881347656L1198.4452087402342 432.68Q1199.8417041015623 440.52691650390625 1203.5086669921873 445.0251177978515Q1207.1756298828122 449.52331909179685 1212.5620788574215 451.4375482177734Q1217.948527832031 453.35177734375 1224.1899768066405 453.35177734375Q1233.6139025878904 453.35177734375 1238.6345806884765 449.8083190917969Q1243.6552587890624 446.2648608398438 1243.6552587890624 440.56495361328126Q1243.6552587890624 434.7985510253906 1238.8910760498045 432.1243218994141Q1234.1268933105466 429.4500927734375 1224.902453613281 427.79710205078123L1218.3855371093748 426.6476159667969Q1208.9045092773435 424.88060668945315 1201.1334814453123 421.6221020507812Q1193.362453613281 418.36359741210936 1188.7216827392576 412.67308349609374Q1184.0809118652342 406.9825695800781 1184.0809118652342 398.138037109375Q1184.0809118652342 384.8094860839844 1194.0416827392576 377.53721984863284Q1204.002453613281 370.26495361328125 1220.3234814453124 370.26495361328125Q1236.0934814453124 370.26495361328125 1246.2442523193358 377.3282012939453Q1256.395023193359 384.3914489746094 1259.3590417480466 396.52289794921876L1241.1852587890623 401.76700927734373Q1239.532268066406 393.21710205078125 1234.0128283691404 389.64513916015625Q1228.4933886718748 386.07317626953125 1220.3234814453124 386.07317626953125Q1212.220069580078 386.07317626953125 1207.6791345214842 389.0133868408203Q1203.1381994628905 391.9535974121094 1203.1381994628905 397.3970092773437Q1203.1381994628905 403.02093505859375 1207.6031530761716 405.6714025878906Q1212.0681066894529 408.3218701171875 1219.7250231933592 409.6613562011719L1226.2419396972655 410.81084228515624Q1236.4829675292967 412.5778515625 1244.762243041992 415.6463562011719Q1253.0415185546872 418.71486083984377 1257.877032470703 424.34362243652345Q1262.7125463867185 429.9723840332031 1262.7125463867185 439.4534118652344Q1262.7125463867185 453.6749536132813 1252.2767755126952 461.41747680664065Q1241.8410046386716 469.16 1224.1899768066405 469.16Z M1324.1584257812497 469.16Q1310.0319304199215 469.16 1299.3634257812496 463.175Q1288.6949211425779 457.19 1282.7431688232418 446.2982476806641Q1276.791416503906 435.4064953613281 1276.791416503906 420.85247680664065V418.5724768066406Q1276.791416503906 403.951962890625 1282.681416503906 393.09345825195317Q1288.571416503906 382.2349536132813 1299.1116734619138 376.24995361328126Q1309.6519304199217 370.26495361328125 1323.445948974609 370.26495361328125Q1336.9834721679686 370.26495361328125 1347.1437291259763 376.1739721679687Q1357.303986083984 382.08299072265623 1363.003986083984 392.74200927734375Q1368.703986083984 403.4010278320312 1368.703986083984 417.708037109375V425.14658813476564H1296.5897319335934Q1297.0362272949217 437.4964025878906 1304.9734007568356 444.7400714111328Q1312.9105742187496 451.983740234375 1324.6524443359372 451.983740234375Q1335.719874755859 451.983740234375 1341.3010667724607 447.08177734375Q1346.8822587890622 442.179814453125 1349.817726318359 435.72939331054687L1366.129453613281 443.9945324707031Q1363.402958251953 449.4 1358.3679582519528 455.2614953613281Q1353.3329582519527 461.12299072265625 1345.105948974609 465.1414953613281Q1336.8789396972652 469.16 1324.1584257812497 469.16ZM1296.7797319335934 410.0793933105469H1348.8391752929683Q1348.0791752929686 399.51556030273434 1341.1870018310544 393.4783868408203Q1334.2948283691403 387.44121337890624 1323.3224443359372 387.44121337890624Q1312.1695463867184 387.44121337890624 1305.272629882812 393.4783868408203Q1298.3757133789059 399.51556030273434 1296.7797319335934 410.0793933105469Z"
        fill={pulseColor}
      />
    </svg>
  );
}

export function MetrovaMarkSVG({ size = 24, color = "#FF7A2E" }: { size?: number; color?: string }) {
  return <PostPulseMarkSVG size={size} strokeColor={color} />;
}

export function BrandLogoWatermark({
  config = DEFAULT_LOGO_CONFIG,
  className = "",
  style = {},
}: BrandLogoProps) {
  const isLogoOnly = config.onlyLogo !== false; // Default to true: "only logo i want"

  const positionStyles: Record<LogoConfig["position"], React.CSSProperties> = {
    "top-right": { top: 14, right: 14 },
    "top-left": { top: 14, left: 14 },
    "bottom-right": { bottom: 14, right: 14 },
    "bottom-left": { bottom: 14, left: 14 },
  };

  const styleThemes: Record<
    LogoConfig["style"],
    { bg: string; color: string; border: string; shadow: string }
  > = {
    terracotta: {
      bg: "linear-gradient(135deg, rgba(255, 122, 46, 0.95), rgba(220, 83, 9, 0.95))",
      color: "#ffffff",
      border: "1px solid rgba(255, 255, 255, 0.4)",
      shadow: "0 4px 14px rgba(220, 83, 9, 0.35)",
    },
    obsidian: {
      bg: "rgba(20, 12, 7, 0.85)",
      color: "#ffffff",
      border: "1px solid rgba(255, 255, 255, 0.2)",
      shadow: "0 4px 14px rgba(0, 0, 0, 0.4)",
    },
    minimal: {
      bg: "transparent",
      color: "#ffffff",
      border: "none",
      shadow: "none",
    },
    white: {
      bg: "rgba(255, 255, 255, 0.95)",
      color: "#1d140e",
      border: "1px solid rgba(0, 0, 0, 0.08)",
      shadow: "0 4px 14px rgba(0, 0, 0, 0.15)",
    },
  };

  const theme = styleThemes[config.style] || styleThemes.minimal;
  const pos = positionStyles[config.position] || positionStyles["top-right"];

  // Size metrics for Logo-Only vs Badge
  const logoDimensions = {
    sm: { imgMaxHeight: 28, imgMaxWidth: 80, iconSize: 20, boxPadding: "4px 8px" },
    md: { imgMaxHeight: 38, imgMaxWidth: 110, iconSize: 28, boxPadding: "6px 12px" },
    lg: { imgMaxHeight: 52, imgMaxWidth: 150, iconSize: 38, boxPadding: "8px 16px" },
  }[config.size];

  // When isLogoOnly is true (Default: "only logo i want"):
  // Renders 100% borderless, transparent, zero-pill container with pure graphic icon/image only.
  const isMinimalPure = isLogoOnly || config.style === "minimal";

  return (
    <div
      className={`brand-watermark-overlay ${className}`}
      style={{
        position: "absolute",
        ...pos,
        background: isMinimalPure ? "transparent" : theme.bg,
        color: theme.color,
        border: isMinimalPure ? "none" : theme.border,
        boxShadow: isMinimalPure ? "none" : theme.shadow,
        borderRadius: isMinimalPure ? 0 : 8,
        padding: isMinimalPure ? 0 : logoDimensions.boxPadding,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: isLogoOnly ? 0 : 8,
        fontSize: config.size === "lg" ? "13px" : config.size === "md" ? "11px" : "10px",
        fontWeight: 800,
        letterSpacing: "0.08em",
        backdropFilter: isMinimalPure ? "none" : "blur(8px)",
        WebkitBackdropFilter: isMinimalPure ? "none" : "blur(8px)",
        opacity: config.opacity / 100,
        pointerEvents: "none",
        zIndex: 10,
        transition: "all 0.2s ease",
        ...style,
      }}
    >
      {/* 1. Custom Uploaded Logo File */}
      {config.customUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={config.customUrl}
          alt="Brand Logo"
          style={{
            maxHeight: logoDimensions.imgMaxHeight,
            maxWidth: logoDimensions.imgMaxWidth,
            width: "auto",
            height: "auto",
            objectFit: "contain",
            display: "block",
            filter: "drop-shadow(0 2px 10px rgba(0,0,0,0.65))",
          }}
        />
      ) : config.type === "metrova" ? (
        /* 2. Metrova / PostPulse Vector Mark */
        <div style={{ filter: "drop-shadow(0 2px 8px rgba(0,0,0,0.85))" }}>
          <PostPulseMarkSVG size={logoDimensions.iconSize} />
        </div>
      ) : config.type === "monogram" ? (
        /* 3. Monogram */
        <div
          style={{
            width: logoDimensions.iconSize,
            height: logoDimensions.iconSize,
            borderRadius: "50%",
            background: isMinimalPure ? "rgba(255,122,46,0.9)" : theme.color,
            color: "#ffffff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "12px",
            fontWeight: 900,
            boxShadow: "0 2px 8px rgba(0,0,0,0.5)",
          }}
        >
          {config.text ? config.text.charAt(0).toUpperCase() : "M"}
        </div>
      ) : null}

      {/* Text is rendered ONLY when isLogoOnly is false AND text is explicitly provided */}
      {!isLogoOnly && config.text ? (
        <span style={{ textShadow: "0 1px 4px rgba(0,0,0,0.4)" }}>{config.text}</span>
      ) : null}
    </div>
  );
}
