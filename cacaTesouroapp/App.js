import React, { useEffect, useState, useRef } from "react";
import { View, Text, StyleSheet, Animated, Image } from "react-native";
import * as Location from "expo-location";
import { Audio } from "expo-av";

export default function App() {
  const [location, setLocation] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  const [treasure] = useState({ latitude: -23.11443, longitude: -45.7078 });
  const [steps, setSteps] = useState(null);
  const [hint, setHint] = useState("Procure o tesouro!");
  const [direction, setDirection] = useState(0);
  const [sound, setSound] = useState(null);

  const [showSplash, setShowSplash] = useState(true); // controla a splash
  const backgroundColor = useRef(new Animated.Value(0)).current;

  // ---- DISTÂNCIA
  const getDistance = (lat1, lon1, lat2, lon2) => {
    function toRad(value) {
      return (value * Math.PI) / 180;
    }
    const R = 6371e3;
    const φ1 = toRad(lat1);
    const φ2 = toRad(lat2);
    const Δφ = toRad(lat2 - lat1);
    const Δλ = toRad(lon2 - lon1);

    const a =
      Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
      Math.cos(φ1) *
        Math.cos(φ2) *
        Math.sin(Δλ / 2) *
        Math.sin(Δλ / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
  };

  // ---- DICAS
  const updateHint = (distSteps) => {
    if (distSteps < 10) setHint("🔥 Muito quente! Está quase lá!");
    else if (distSteps < 25) setHint("🔥 Quente! Está perto!");
    else if (distSteps < 50) setHint("😃 Morno! Continue procurando.");
    else setHint("❄️ Frio! Está longe do tesouro.");
  };

  const animateBackground = (distSteps) => {
    const value = distSteps < 50 ? 1 : 0;
    Animated.timing(backgroundColor, {
      toValue: value,
      duration: 500,
      useNativeDriver: false,
    }).start();
  };

  // ---- DIREÇÃO
  const calculateBearing = (lat1, lon1, lat2, lon2) => {
    function toRad(value) {
      return (value * Math.PI) / 180;
    }
    function toDeg(value) {
      return (value * 180) / Math.PI;
    }
    const φ1 = toRad(lat1);
    const φ2 = toRad(lat2);
    const Δλ = toRad(lon2 - lon1);

    const y = Math.sin(Δλ) * Math.cos(φ2);
    const x =
      Math.cos(φ1) * Math.sin(φ2) -
      Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
    const brng = Math.atan2(y, x);
    return (toDeg(brng) + 360) % 360;
  };

  // ---- SOM
  const playSound = async () => {
    if (!sound) {
      const { sound } = await Audio.Sound.createAsync(
        require("./assets/musica2 (1).mp3") // música dentro de assets
      );
      setSound(sound);
      await sound.playAsync();
    }
  };

  // ---- LOCALIZAÇÃO
  useEffect(() => {
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setErrorMsg("Permissão negada para acessar localização.");
        return;
      }

      Location.watchPositionAsync(
        { accuracy: Location.Accuracy.Highest, distanceInterval: 1 },
        (loc) => {
          setLocation(loc.coords);
          const distMeters = getDistance(
            loc.coords.latitude,
            loc.coords.longitude,
            treasure.latitude,
            treasure.longitude
          );

          const distSteps = Math.round(distMeters / 0.8);
          setSteps(distSteps);
          updateHint(distSteps);
          animateBackground(distSteps);

          const bearing = calculateBearing(
            loc.coords.latitude,
            loc.coords.longitude,
            treasure.latitude,
            treasure.longitude
          );
          setDirection(bearing);

          if (distSteps < 10) {
            playSound();
          }
        }
      );
    })();

    // Splash desaparece após 3 segundos
    const timer = setTimeout(() => setShowSplash(false), 3000);
    return () => clearTimeout(timer);
  }, []);

  const bgColor = backgroundColor.interpolate({
    inputRange: [0, 1],
    outputRange: ["#87CEFA", "#FF4500"],
  });

  // ---- SPLASH
  if (showSplash) {
    return (
      <View style={styles.splashContainer}>
        <Image
          source={require("./assets/splash.png")} // sua logo
          style={styles.splashLogo}
        />
        <Text style={styles.splashText}>Caça ao Tesouro</Text>
      </View>
    );
  }

  // ---- APP PRINCIPAL
  return (
    <Animated.View style={[styles.container, { backgroundColor: bgColor }]}>
      <Text style={styles.text}>{hint}</Text>
      {steps !== null && <Text style={styles.steps}>{steps} passos</Text>}
      <Image
        source={require("./assets/seta.png")}
        style={[
          styles.arrow,
          { transform: [{ rotate: `${direction}deg` }] },
        ]}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  text: {
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 10,
    color: "#fff",
  },
  steps: {
    fontSize: 18,
    marginBottom: 20,
    color: "#fff",
  },
  arrow: {
    width: 100,
    height: 100,
  },
  // Splash styles
  splashContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#ffffffff",
    // transform: translateY(-10),
  },
  splashLogo: {
    width: 150,
    height: 150,
    marginBottom: 20,
    resizeMode: "contain",
  },
  splashText: {
    fontSize: 24,
    color: "#fff",
    fontWeight: "bold",
  },
});
