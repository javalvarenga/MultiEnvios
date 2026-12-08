import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { createShipment, type PackageInput, type PackageType } from "../api/shipments";
import ShipmentWizard from "../components/ShipmentWizard";

export default function ShipmentFormScreen() {
  return <ShipmentWizard />;
}
