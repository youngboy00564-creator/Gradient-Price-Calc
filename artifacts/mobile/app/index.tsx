import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useRef, useState } from "react";
import {
  Animated,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Colors from "@/constants/colors";

const C = Colors.light;

function GradientBackground() {
  return (
    <View style={StyleSheet.absoluteFill}>
      <View style={styles.gradientTop} />
      <View style={styles.gradientMiddle} />
      <View style={styles.gradientBottom} />
    </View>
  );
}

function InputField({
  label,
  icon,
  value,
  onChangeText,
  placeholder,
  error,
}: {
  label: string;
  icon: React.ComponentProps<typeof Feather>["name"];
  value: string;
  onChangeText: (v: string) => void;
  placeholder: string;
  error?: string;
}) {
  const [focused, setFocused] = useState(false);
  const borderAnim = useRef(new Animated.Value(0)).current;

  const handleFocus = () => {
    setFocused(true);
    Animated.timing(borderAnim, {
      toValue: 1,
      duration: 200,
      useNativeDriver: false,
    }).start();
  };

  const handleBlur = () => {
    setFocused(false);
    Animated.timing(borderAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: false,
    }).start();
  };

  const borderColor = borderAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [error ? C.error : C.border, error ? C.error : C.primary],
  });

  return (
    <View style={styles.fieldWrapper}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Animated.View
        style={[
          styles.inputContainer,
          { borderColor },
          error ? styles.inputError : null,
        ]}
      >
        <Feather
          name={icon}
          size={18}
          color={focused ? C.primary : error ? C.error : C.textMuted}
          style={styles.inputIcon}
        />
        <TextInput
          style={styles.textInput}
          value={value}
          onChangeText={onChangeText}
          onFocus={handleFocus}
          onBlur={handleBlur}
          placeholder={placeholder}
          placeholderTextColor={C.textMuted}
          keyboardType="decimal-pad"
          returnKeyType="done"
          onSubmitEditing={() => Keyboard.dismiss()}
          selectionColor={C.primary}
        />
        {value.length > 0 && (
          <Pressable
            onPress={() => onChangeText("")}
            hitSlop={12}
            style={styles.clearButton}
          >
            <Feather name="x-circle" size={16} color={C.textMuted} />
          </Pressable>
        )}
      </Animated.View>
      {error ? (
        <View style={styles.errorRow}>
          <Feather name="alert-circle" size={12} color={C.error} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}
    </View>
  );
}

export default function RateCalculatorScreen() {
  const insets = useSafeAreaInsets();

  const [quantity, setQuantity] = useState("");
  const [rate, setRate] = useState("");
  const [result, setResult] = useState<number | null>(null);
  const [quantityError, setQuantityError] = useState("");
  const [rateError, setRateError] = useState("");

  const resultAnim = useRef(new Animated.Value(0)).current;
  const buttonScaleAnim = useRef(new Animated.Value(1)).current;
  const resultScaleAnim = useRef(new Animated.Value(0.8)).current;

  const validate = (): boolean => {
    let valid = true;

    if (quantity.trim() === "") {
      setQuantityError("Please enter a quantity");
      valid = false;
    } else if (isNaN(Number(quantity)) || Number(quantity) <= 0) {
      setQuantityError("Enter a valid positive number");
      valid = false;
    } else {
      setQuantityError("");
    }

    if (rate.trim() === "") {
      setRateError("Please enter a rate per item");
      valid = false;
    } else if (isNaN(Number(rate)) || Number(rate) <= 0) {
      setRateError("Enter a valid positive number");
      valid = false;
    } else {
      setRateError("");
    }

    return valid;
  };

  const handleCalculate = () => {
    Keyboard.dismiss();

    Animated.sequence([
      Animated.timing(buttonScaleAnim, {
        toValue: 0.95,
        duration: 80,
        useNativeDriver: true,
      }),
      Animated.timing(buttonScaleAnim, {
        toValue: 1,
        duration: 80,
        useNativeDriver: true,
      }),
    ]).start();

    if (!validate()) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    const total = Number(quantity) * Number(rate);
    setResult(total);

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    resultScaleAnim.setValue(0.6);
    resultAnim.setValue(0);
    Animated.parallel([
      Animated.spring(resultScaleAnim, {
        toValue: 1,
        tension: 80,
        friction: 8,
        useNativeDriver: true,
      }),
      Animated.timing(resultAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handleReset = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setQuantity("");
    setRate("");
    setQuantityError("");
    setRateError("");

    Animated.timing(resultAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      setResult(null);
    });
  };

  const formatCurrency = (val: number): string => {
    return val.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <GradientBackground />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={0}
      >
        <Pressable onPress={Keyboard.dismiss} style={styles.flex}>
          <ScrollView
            contentContainerStyle={[
              styles.scroll,
              { paddingBottom: insets.bottom + 32 },
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.header}>
              <View style={styles.iconBadge}>
                <Feather name="percent" size={22} color={C.white} />
              </View>
              <Text style={styles.appTitle}>Rate Calculator</Text>
              <Text style={styles.appSubtitle}>
                Calculate total price instantly
              </Text>
            </View>

            <View style={styles.card}>
              <InputField
                label="Quantity"
                icon="package"
                value={quantity}
                onChangeText={(v) => {
                  setQuantity(v);
                  if (quantityError) setQuantityError("");
                }}
                placeholder="e.g. 10"
                error={quantityError}
              />

              <View style={styles.divider} />

              <InputField
                label="Rate per Item"
                icon="tag"
                value={rate}
                onChangeText={(v) => {
                  setRate(v);
                  if (rateError) setRateError("");
                }}
                placeholder="e.g. 25.00"
                error={rateError}
              />

              <View style={styles.buttonRow}>
                <Animated.View
                  style={[
                    styles.calculateButtonWrapper,
                    { transform: [{ scale: buttonScaleAnim }] },
                  ]}
                >
                  <Pressable
                    style={styles.calculateButton}
                    onPress={handleCalculate}
                    android_ripple={{ color: "rgba(255,255,255,0.2)" }}
                  >
                    <Feather
                      name="zap"
                      size={18}
                      color={C.white}
                      style={{ marginRight: 8 }}
                    />
                    <Text style={styles.calculateButtonText}>Calculate</Text>
                  </Pressable>
                </Animated.View>

                <Pressable
                  style={styles.resetButton}
                  onPress={handleReset}
                  android_ripple={{ color: "rgba(108,99,255,0.1)" }}
                >
                  <Feather name="refresh-cw" size={16} color={C.primary} />
                </Pressable>
              </View>
            </View>

            {result !== null && (
              <Animated.View
                style={[
                  styles.resultCard,
                  {
                    opacity: resultAnim,
                    transform: [{ scale: resultScaleAnim }],
                  },
                ]}
              >
                <View style={styles.resultHeader}>
                  <Feather name="check-circle" size={18} color={C.success} />
                  <Text style={styles.resultLabel}>Total Price</Text>
                </View>

                <Text style={styles.resultAmount}>${formatCurrency(result)}</Text>

                <View style={styles.resultBreakdown}>
                  <View style={styles.breakdownItem}>
                    <Text style={styles.breakdownKey}>Quantity</Text>
                    <Text style={styles.breakdownValue}>{quantity}</Text>
                  </View>
                  <View style={styles.breakdownDot} />
                  <View style={styles.breakdownItem}>
                    <Text style={styles.breakdownKey}>Rate</Text>
                    <Text style={styles.breakdownValue}>
                      ${formatCurrency(Number(rate))}
                    </Text>
                  </View>
                  <View style={styles.breakdownDot} />
                  <View style={styles.breakdownItem}>
                    <Text style={styles.breakdownKey}>Total</Text>
                    <Text style={[styles.breakdownValue, { color: C.primary }]}>
                      ${formatCurrency(result)}
                    </Text>
                  </View>
                </View>
              </Animated.View>
            )}

            {result === null && (
              <View style={styles.hintCard}>
                <Feather name="info" size={16} color={C.primary} style={{ marginRight: 8 }} />
                <Text style={styles.hintText}>
                  Enter quantity and rate to calculate your total
                </Text>
              </View>
            )}
          </ScrollView>
        </Pressable>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#EEF2FF",
  },
  flex: {
    flex: 1,
  },
  gradientTop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 320,
    backgroundColor: "#C7D2FE",
    borderBottomLeftRadius: 60,
    borderBottomRightRadius: 60,
  },
  gradientMiddle: {
    position: "absolute",
    top: 0,
    left: "-20%",
    width: "80%",
    height: 280,
    backgroundColor: "#A5B4FC",
    borderBottomRightRadius: 200,
    opacity: 0.5,
  },
  gradientBottom: {
    position: "absolute",
    top: 60,
    right: "-10%",
    width: "60%",
    height: 200,
    backgroundColor: "#DDD6FE",
    borderBottomLeftRadius: 200,
    opacity: 0.6,
  },
  scroll: {
    paddingHorizontal: 24,
    paddingTop: 20,
    flexGrow: 1,
  },
  header: {
    alignItems: "center",
    marginBottom: 32,
    paddingTop: 12,
  },
  iconBadge: {
    width: 60,
    height: 60,
    borderRadius: 20,
    backgroundColor: "#6C63FF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
    shadowColor: "#6C63FF",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 8,
  },
  appTitle: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    color: "#1A1A2E",
    letterSpacing: -0.5,
    marginBottom: 6,
  },
  appSubtitle: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: "#5C5C8A",
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 24,
    shadowColor: "#6C63FF",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 6,
    marginBottom: 20,
  },
  fieldWrapper: {
    marginBottom: 4,
  },
  fieldLabel: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: "#374151",
    marginBottom: 8,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFF",
    borderRadius: 14,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    height: 54,
  },
  inputError: {
    backgroundColor: "#FEF2F2",
  },
  inputIcon: {
    marginRight: 10,
  },
  textInput: {
    flex: 1,
    fontSize: 17,
    fontFamily: "Inter_500Medium",
    color: "#1A1A2E",
  },
  clearButton: {
    padding: 4,
  },
  errorRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 6,
    gap: 4,
  },
  errorText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: "#EF4444",
  },
  divider: {
    height: 1,
    backgroundColor: "#F3F4F6",
    marginVertical: 18,
  },
  buttonRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 22,
    gap: 12,
  },
  calculateButtonWrapper: {
    flex: 1,
  },
  calculateButton: {
    backgroundColor: "#6C63FF",
    borderRadius: 14,
    height: 54,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#6C63FF",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 6,
  },
  calculateButtonText: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    color: "#FFFFFF",
    letterSpacing: 0.2,
  },
  resetButton: {
    width: 54,
    height: 54,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: "#6C63FF",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F5F3FF",
  },
  resultCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 24,
    shadowColor: "#6C63FF",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 6,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#EDE9FE",
  },
  resultHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    gap: 8,
  },
  resultLabel: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: "#10B981",
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  resultAmount: {
    fontSize: 48,
    fontFamily: "Inter_700Bold",
    color: "#1A1A2E",
    letterSpacing: -1.5,
    marginBottom: 20,
  },
  resultBreakdown: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#F8F7FF",
    borderRadius: 14,
    padding: 16,
  },
  breakdownItem: {
    alignItems: "center",
    flex: 1,
  },
  breakdownKey: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    color: "#9CA3AF",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  breakdownValue: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: "#374151",
  },
  breakdownDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#E5E7EB",
    marginHorizontal: 4,
  },
  hintCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F5F3FF",
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: "#EDE9FE",
  },
  hintText: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: "#5C5C8A",
    lineHeight: 20,
  },
});
