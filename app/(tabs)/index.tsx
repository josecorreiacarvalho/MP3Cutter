import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  ImageBackground,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRef } from "react";
import { Alert } from "react-native";
import { selecionarArquivo } from "../../modules/audio-engine/seletor";

export default function HomeScreen() {
  const router = useRouter();
  const selecionando = useRef(false);

  async function abrirAudio() {
    if (selecionando.current) return;

    selecionando.current = true;

    try {
      const resultado = await selecionarArquivo({
        type: "audio/*",
        multiple: false,
        copyToCacheDirectory: true,
      });

      if (resultado.canceled) return;

      router.push({
        pathname: "/(tabs)/audios",
        params: {
          arquivo: JSON.stringify(resultado.assets[0]),
          selecao: String(Date.now()),
        },
      });
    } catch (error) {
      Alert.alert(
        "Erro ao selecionar áudio",
        error instanceof Error ? error.message : String(error),
      );
    } finally {
      selecionando.current = false;
    }
  }

  return (
    <ImageBackground
      source={require("../../assets/images/mp3-fundo.png")}
      style={styles.background}
      resizeMode="cover"
    >
      <SafeAreaView style={styles.container}>
        <View style={styles.cabecalho}>
          <Image
            source={require("../../assets/images/mp3-logo.png")}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.conteudo}
        >
          {/* Cortar áudio */}
          <Pressable
            style={styles.cardPrincipal}
            onPress={abrirAudio}
          >
            <View style={styles.linha}>
              <View style={styles.icone}>
                <Ionicons name="cut-outline" size={32} color="#38BDF8" />
              </View>

              <View style={styles.informacoes}>
                <Text style={styles.cardTitulo}>Cortar áudio</Text>

                <Text style={styles.descricao}>
                  Recorte suas músicas e áudios.
                </Text>
              </View>
            </View>

            <View style={styles.onda}>
              {Array.from({ length: 45 }, (_, i) => (
                <View
                  key={i}
                  style={{
                    width: 3,
                    height: 8 + Math.abs(Math.sin(i * 1.8)) * 36,
                    borderRadius: 3,
                    backgroundColor: i > 8 && i < 36 ? "#38BDF8" : "#334155",
                  }}
                />
              ))}
            </View>

            <View style={styles.botao}>
              <Ionicons name="folder-open-outline" size={21} color="#FFFFFF" />

              <Text style={styles.botaoTexto}>Selecionar áudio</Text>
            </View>
          </Pressable>

          {/* Meus recortes */}
          <Pressable
            style={styles.card}
            onPress={() => router.push("/recortes")}
          >
            <View style={styles.icone}>
              <Ionicons name="folder-open-outline" size={28} color="#38BDF8" />
            </View>

            <View style={styles.informacoes}>
              <Text style={styles.cardTitulo}>Meus recortes</Text>

              <Text style={styles.descricao}>Acesse seus áudios salvos.</Text>
            </View>

            <Ionicons name="chevron-forward" size={22} color="#94A3B8" />
          </Pressable>

          {/* Converter áudio */}
          <Pressable
            style={styles.card}
            onPress={() => router.push("/converter")}
          >
            <View style={styles.icone}>
              <Ionicons
                name="swap-horizontal-outline"
                size={28}
                color="#38BDF8"
              />
            </View>

            <View style={styles.informacoes}>
              <Text style={styles.cardTitulo}>Converter áudio</Text>

              <Text style={styles.descricao}>Transforme vídeos em MP3.</Text>
            </View>

            <Ionicons name="chevron-forward" size={22} color="#94A3B8" />
          </Pressable>

          {/* Unir áudios */}
          <Pressable style={styles.card} onPress={() => router.push("/unir")}>
            <View style={styles.icone}>
              <Ionicons name="git-merge-outline" size={28} color="#38BDF8" />
            </View>

            <View style={styles.informacoes}>
              <Text style={styles.cardTitulo}>Unir áudios</Text>

              <Text style={styles.descricao}>
                Junte músicas em um único arquivo.
              </Text>
            </View>

            <Ionicons name="chevron-forward" size={22} color="#94A3B8" />
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 12,
    backgroundColor: "transparent",
  },

  background: {
    flex: 1,
    backgroundColor: "#07111F",
  },

  cabecalho: {
    alignItems: "center",
    paddingTop: 35,
    paddingBottom: 25,
  },

  logo: {
    width: "80%",
    height: 80,
  },

  conteudo: {
    gap: 12,
    paddingBottom: 100,
  },

  cardPrincipal: {
    backgroundColor: "rgba(15, 23, 42, 0.75)",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.45)",
    padding: 16,
    gap: 16,
  },

  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(15, 23, 42, 0.65)",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.35)",
    padding: 15,
    gap: 12,
  },

  linha: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  icone: {
    width: 52,
    height: 52,
    borderRadius: 15,
    backgroundColor: "rgba(56, 189, 248, 0.10)",
    alignItems: "center",
    justifyContent: "center",
  },

  informacoes: {
    flex: 1,
  },

  cardTitulo: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 16,
    color: "#E2E8F0",
  },

  descricao: {
    fontFamily: "Poppins_400Regular",
    fontSize: 12,
    color: "#94A3B8",
  },

  onda: {
    height: 50,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    overflow: "hidden",
  },

  botao: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#0369A1",
    borderRadius: 13,
    paddingVertical: 12,
    gap: 8,
  },

  botaoTexto: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 14,
    color: "#FFFFFF",
  },
});
