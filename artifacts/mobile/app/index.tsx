import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const { width: SCREEN_W } = Dimensions.get("window");
const BTN_GAP = 12;
const BTN_COLS = 4;
const BTN_SIZE = Math.floor((SCREEN_W - 48 - BTN_GAP * (BTN_COLS - 1)) / BTN_COLS);

type BtnType = "number" | "operator" | "equals" | "function";

interface CalcButton {
  label: string;
  type: BtnType;
  wide?: boolean;
  icon?: React.ComponentProps<typeof Feather>["name"];
}

const BUTTONS: CalcButton[][] = [
  [
    { label: "AC", type: "function" },
    { label: "%", type: "function" },
    { label: "⌫", type: "function", icon: "delete" },
    { label: "÷", type: "operator" },
  ],
  [
    { label: "7", type: "number" },
    { label: "8", type: "number" },
    { label: "9", type: "number" },
    { label: "×", type: "operator" },
  ],
  [
    { label: "4", type: "number" },
    { label: "5", type: "number" },
    { label: "6", type: "number" },
    { label: "−", type: "operator" },
  ],
  [
    { label: "1", type: "number" },
    { label: "2", type: "number" },
    { label: "3", type: "number" },
    { label: "+", type: "operator" },
  ],
  [
    { label: "00", type: "number" },
    { label: "0", type: "number" },
    { label: ".", type: "number" },
    { label: "=", type: "equals" },
  ],
];

function useCalcLogic() {
  const [display, setDisplay] = useState("0");
  const [expression, setExpression] = useState("");
  const [justEvaluated, setJustEvaluated] = useState(false);
  const [hasError, setHasError] = useState(false);

  const handleInput = useCallback(
    (label: string) => {
      setHasError(false);

      if (label === "AC") {
        setDisplay("0");
        setExpression("");
        setJustEvaluated(false);
        return;
      }

      if (label === "⌫") {
        if (display.length <= 1 || display === "0") {
          setDisplay("0");
          if (justEvaluated) setExpression("");
        } else {
          setDisplay((d) => d.slice(0, -1));
        }
        setJustEvaluated(false);
        return;
      }

      if (label === "=") {
        if (!expression && display === "0") return;
        try {
          const fullExpr = expression + display;
          const sanitized = fullExpr
            .replace(/÷/g, "/")
            .replace(/×/g, "*")
            .replace(/−/g, "-");
          // eslint-disable-next-line no-eval
          const result = Function('"use strict"; return (' + sanitized + ")")();
          if (!isFinite(result)) {
            setDisplay("Error");
            setHasError(true);
            setExpression("");
            return;
          }
          const formatted =
            Number.isInteger(result)
              ? String(result)
              : parseFloat(result.toFixed(10)).toString();
          setExpression(fullExpr + " =");
          setDisplay(formatted);
          setJustEvaluated(true);
        } catch {
          setDisplay("Error");
          setHasError(true);
          setExpression("");
        }
        return;
      }

      if (label === "%") {
        try {
          const val = parseFloat(display);
          setDisplay(String(val / 100));
          setJustEvaluated(false);
        } catch {
          /* skip */
        }
        return;
      }

      const isOp = ["÷", "×", "−", "+"].includes(label);

      if (isOp) {
        if (justEvaluated) {
          setExpression(display + " " + label + " ");
          setJustEvaluated(false);
        } else {
          setExpression((prev) => {
            const trimmed = prev.trimEnd();
            const lastChar = trimmed.slice(-1);
            if (["÷", "×", "−", "+"].includes(lastChar)) {
              return trimmed.slice(0, -1).trimEnd() + " " + label + " ";
            }
            return prev + display + " " + label + " ";
          });
        }
        setDisplay("0");
        return;
      }

      // digit / dot / 00
      if (justEvaluated) {
        setExpression("");
        setJustEvaluated(false);
        if (label === ".") {
          setDisplay("0.");
        } else if (label === "00") {
          setDisplay("0");
        } else {
          setDisplay(label);
        }
        return;
      }

      if (label === ".") {
        if (!display.includes(".")) setDisplay((d) => d + ".");
        return;
      }

      if (label === "00") {
        if (display === "0") return;
        setDisplay((d) => (d.length >= 12 ? d : d + "00"));
        return;
      }

      if (display === "0") {
        setDisplay(label);
      } else {
        setDisplay((d) => (d.length >= 12 ? d : d + label));
      }
    },
    [display, expression, justEvaluated]
  );

  return { display, expression, handleInput, hasError, justEvaluated };
}

function CalcButton({
  btn,
  onPress,
}: {
  btn: CalcButton;
  onPress: (label: string) => void;
}) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;

  const isEquals = btn.type === "equals";
  const isOperator = btn.type === "operator";
  const isFunction = btn.type === "function";

  const handlePress = useCallback(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 0.87,
          tension: 300,
          friction: 8,
          useNativeDriver: true,
        }),
        Animated.timing(glowAnim, {
          toValue: 1,
          duration: 60,
          useNativeDriver: false,
        }),
      ]),
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 150,
          friction: 6,
          useNativeDriver: true,
        }),
        Animated.timing(glowAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: false,
        }),
      ]),
    ]).start();

    if (Platform.OS !== "web") {
      Haptics.impactAsync(
        isEquals
          ? Haptics.ImpactFeedbackStyle.Medium
          : Haptics.ImpactFeedbackStyle.Light
      );
    }
    onPress(btn.label);
  }, [btn.label, isEquals, onPress, scaleAnim, glowAnim]);

  const btnBg = isEquals
    ? "#FF8C00"
    : isOperator
    ? "#2A2A3A"
    : isFunction
    ? "#1E1E2E"
    : "#141421";

  const glowColor = isEquals
    ? "#FF8C00"
    : isOperator
    ? "#7B68EE"
    : "#4A4AFF";

  const shadowOpacity = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  return (
    <Pressable onPress={handlePress} style={styles.btnPressable}>
      <Animated.View
        style={[
          styles.btnOuter,
          {
            width: BTN_SIZE,
            height: BTN_SIZE,
            borderRadius: BTN_SIZE / 2,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        {/* Outer ring glow */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              borderRadius: BTN_SIZE / 2,
              borderWidth: 1.5,
              borderColor: glowColor,
              opacity: shadowOpacity,
            },
          ]}
        />

        {/* Dark neumorphism shell */}
        <View
          style={[
            styles.btnShell,
            {
              width: BTN_SIZE,
              height: BTN_SIZE,
              borderRadius: BTN_SIZE / 2,
              backgroundColor: btnBg,
            },
            isEquals && styles.btnEqualsShell,
            isOperator && styles.btnOperatorShell,
          ]}
        >
          {/* Inner glass highlight */}
          <View
            style={[
              styles.btnHighlight,
              { borderRadius: BTN_SIZE / 2 - 2 },
              isEquals && { backgroundColor: "rgba(255,200,100,0.12)" },
              isOperator && { backgroundColor: "rgba(120,110,230,0.12)" },
            ]}
          />

          {btn.icon ? (
            <Feather
              name={btn.icon}
              size={22}
              color={isFunction ? "#9090B0" : "#fff"}
            />
          ) : (
            <Text
              style={[
                styles.btnLabel,
                isEquals && styles.btnLabelEquals,
                isOperator && styles.btnLabelOperator,
                isFunction && styles.btnLabelFunction,
              ]}
            >
              {btn.label}
            </Text>
          )}
        </View>
      </Animated.View>
    </Pressable>
  );
}

function Display({
  expression,
  display,
  hasError,
}: {
  expression: string;
  display: string;
  hasError: boolean;
}) {
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const prevDisplay = useRef(display);

  useEffect(() => {
    if (display !== prevDisplay.current) {
      Animated.sequence([
        Animated.parallel([
          Animated.timing(fadeAnim, { toValue: 0.4, duration: 60, useNativeDriver: true }),
          Animated.timing(scaleAnim, { toValue: 0.93, duration: 60, useNativeDriver: true }),
        ]),
        Animated.parallel([
          Animated.timing(fadeAnim, { toValue: 1, duration: 150, useNativeDriver: true }),
          Animated.spring(scaleAnim, { toValue: 1, tension: 200, friction: 10, useNativeDriver: true }),
        ]),
      ]).start();
      prevDisplay.current = display;
    }
  }, [display, fadeAnim, scaleAnim]);

  const displayFontSize =
    display.length > 10 ? 36 : display.length > 7 ? 48 : 64;

  return (
    <View style={styles.displayContainer}>
      <View style={styles.displayGlass}>
        {/* Glass top shine */}
        <View style={styles.displayShine} />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.expressionScroll}
        >
          <Text style={styles.expressionText} numberOfLines={1}>
            {expression || " "}
          </Text>
        </ScrollView>

        <Animated.Text
          style={[
            styles.displayText,
            { fontSize: displayFontSize },
            hasError && styles.displayTextError,
            {
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {display}
        </Animated.Text>
      </View>
    </View>
  );
}

export default function CalculatorScreen() {
  const insets = useSafeAreaInsets();
  const { display, expression, handleInput, hasError } = useCalcLogic();
  const handleBtnPress = useCallback(
    (label: string) => {
      handleInput(label);
    },
    [handleInput]
  );

  return (
    <View
      style={[
        styles.root,
        {
          paddingTop: insets.top,
          paddingBottom: insets.bottom + 8,
        },
      ]}
    >
      <StatusBar barStyle="light-content" backgroundColor="#000" />

      {/* Background layers */}
      <View style={StyleSheet.absoluteFill}>
        <View style={styles.bgBase} />
        <View style={styles.bgGlow1} />
        <View style={styles.bgGlow2} />
        <View style={styles.bgGlow3} />
      </View>

      {/* App title */}
      <View style={styles.titleRow}>
        <Text style={styles.titleText}>Calculator</Text>
        <View style={styles.titleDot} />
      </View>

      {/* Display */}
      <Display expression={expression} display={display} hasError={hasError} />

      {/* Button grid */}
      <View style={styles.grid}>
        {BUTTONS.map((row, ri) => (
          <View key={ri} style={styles.row}>
            {row.map((btn) => (
              <CalcButton key={btn.label} btn={btn} onPress={handleBtnPress} />
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#08080F",
  },
  bgBase: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#08080F",
  },
  bgGlow1: {
    position: "absolute",
    top: -80,
    left: -80,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: "#FF6A0020",
  },
  bgGlow2: {
    position: "absolute",
    top: 60,
    right: -60,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: "#7B68EE18",
  },
  bgGlow3: {
    position: "absolute",
    bottom: 100,
    left: -40,
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: "#1A1A4020",
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 28,
    paddingTop: 8,
    paddingBottom: 4,
    gap: 8,
  },
  titleText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 17,
    color: "#5A5A7A",
    letterSpacing: 1.5,
    textTransform: "uppercase",
  },
  titleDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#FF8C00",
  },
  displayContainer: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    flex: 1,
  },
  displayGlass: {
    flex: 1,
    borderRadius: 28,
    backgroundColor: "#0E0E1A",
    borderWidth: 1,
    borderColor: "#2A2A40",
    paddingHorizontal: 24,
    paddingVertical: 20,
    justifyContent: "flex-end",
    overflow: "hidden",
    shadowColor: "#7B68EE",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
  displayShine: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 50,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: "rgba(255,255,255,0.03)",
  },
  expressionScroll: {
    flexGrow: 1,
    justifyContent: "flex-end",
    marginBottom: 8,
  },
  expressionText: {
    fontFamily: "Inter_400Regular",
    fontSize: 16,
    color: "#4A4A6A",
    textAlign: "right",
  },
  displayText: {
    fontFamily: "Inter_700Bold",
    color: "#F0F0FF",
    textAlign: "right",
    letterSpacing: -2,
  },
  displayTextError: {
    color: "#FF4444",
    fontSize: 40,
  },
  grid: {
    paddingHorizontal: 20,
    paddingBottom: 8,
    gap: BTN_GAP,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: BTN_GAP,
  },
  btnPressable: {
    // Wrapper for pressable area
  },
  btnOuter: {
    alignItems: "center",
    justifyContent: "center",
  },
  btnShell: {
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 4, height: 8 },
    shadowOpacity: 0.7,
    shadowRadius: 12,
    elevation: 12,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#2A2A3A",
    borderTopColor: "#3A3A50",
    borderBottomColor: "#0A0A14",
  },
  btnEqualsShell: {
    borderColor: "#FF9A20",
    borderTopColor: "#FFB040",
    borderBottomColor: "#CC6A00",
    shadowColor: "#FF8C00",
    shadowOpacity: 0.6,
  },
  btnOperatorShell: {
    borderColor: "#3A3A5A",
    borderTopColor: "#4A4A7A",
    borderBottomColor: "#1A1A2A",
    shadowColor: "#7B68EE",
    shadowOpacity: 0.4,
  },
  btnHighlight: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderTopLeftRadius: 999,
    borderTopRightRadius: 999,
    top: 0,
    bottom: "50%",
  },
  btnLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 22,
    color: "#C8C8E8",
  },
  btnLabelEquals: {
    fontFamily: "Inter_700Bold",
    fontSize: 26,
    color: "#FFFFFF",
  },
  btnLabelOperator: {
    fontFamily: "Inter_500Medium",
    fontSize: 24,
    color: "#A090FF",
  },
  btnLabelFunction: {
    fontFamily: "Inter_500Medium",
    fontSize: 20,
    color: "#7070A0",
  },
});
