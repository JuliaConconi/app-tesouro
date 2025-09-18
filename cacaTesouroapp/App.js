import React, { useState, useEffect, useRef } from "react";
import { View, Text, StyleSheet, Animated, Image, Easing } from "react-native";
import * as Location from "expo-location";
import { Audio } from "expo-av";

export default function App() {
  const [location, setLocation] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [steps, setSteps] = useState(null);
  const [hint, setHint] = useState("Procure o tesouro!");
  const backgroundColor = useRef(new Animated.Value(0)).current;
  const [sound, setSound] = useState(null);
  const [angle, setAngle] = useState(0);

  const treasure = { latitude: -23.11453, longitude: -45.70785 }; // Tesouro fixo

  // Pedir permissão e obter localização
  useEffect(() => {
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setErrorMsg("Permissão de localização negada.");
        return;
      }

      Location.watchPositionAsync(
        { accuracy: Location.Accuracy.High, distanceInterval: 1 },
        (loc) => {
          setLocation(loc.coords);
          const distMeters = getDistanceMeters(
            loc.coords.latitude,
            loc.coords.longitude,
            treasure.latitude,
            treasure.longitude
          );
          const distSteps = Math.round(distMeters / 0.8); // 1 passo = 0,8 m
          setSteps(distSteps);
          updateHint(distSteps);
          animateBackground(distSteps);
          updateArrowAngle(loc.coords);
          if (distSteps < 1) playTreasureSound();
        }
      );
    })();
  }, []);

  // Calcular distância entre duas coordenadas (Haversine)
  const getDistanceMeters = (lat1, lon1, lat2, lon2) => {
    const R = 6371000; // raio da Terra em metros
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  // Atualizar dica textual
  const updateHint = (distSteps) => {
    if (distSteps < 10) setHint("Muito quente! Está quase lá!");
    else if (distSteps < 25) setHint("Quente! Está perto!");
    else if (distSteps < 50) setHint("Morno! Continue procurando.");
    else setHint("Frio! Está longe do tesouro.");
  };

  // Animação de cor de fundo
  const animateBackground = (distSteps) => {
    const value = distSteps < 50 ? 1 : 0;
    Animated.timing(backgroundColor, {
      toValue: value,
      duration: 500,
      useNativeDriver: false,
    }).start();
  };

  // Mudar ângulo da seta em direção ao tesouro
  const updateArrowAngle = (coords) => {
    const dx = treasure.longitude - coords.longitude;
    const dy = treasure.latitude - coords.latitude;
    const rad = Math.atan2(dy, dx); // radianos
    const deg = (rad * 180) / Math.PI;
    setAngle(deg + 90); // Ajuste para a seta apontar corretamente
  };

  // Tocar som ao encontrar o tesouro
  const playTreasureSound = async () => {
    if (sound) return;
    const { sound: s } = await Audio.Sound.createAsync(
      require("./assets/treasure.mp3") // coloque um mp3 na pasta assets
    );
    setSound(s);
    await s.playAsync();
  };

  // Interpolação da cor de fundo
  const bgColor = backgroundColor.interpolate({
    inputRange: [0, 1],
    outputRange: ["#87CEFA", "#FF4500"], // azul claro -> vermelho
  });

  return (
    <Animated.View style={[styles.container, { backgroundColor: bgColor }]}>
      <Text style={styles.title}>Caça ao Tesouro</Text>
      {location ? (
        <>
          <Text style={styles.hint}>{hint}</Text>
          <Text style={styles.steps}>{steps} passos</Text>
          <Animated.Image
            source={require("./assets/arrow.png")} // seta na pasta assets
            style={{
              width: 100,
              height: 100,
              transform: [{ rotate: `${angle}deg` }],
            }}
          />
        </>
      ) : (
        <Text>{errorMsg || "Obtendo localização..."}</Text>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  title: { fontSize: 28, fontWeight: "bold", marginBottom: 20 },
  hint: { fontSize: 22, marginBottom: 10 },
  steps: { fontSize: 18, marginBottom: 20 },
});
