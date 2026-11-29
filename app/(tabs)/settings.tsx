import Ionicons from "@expo/vector-icons/Ionicons";
import {
  Image,
  ImageBackground,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function SettingsScreen() {
  return (
    <ImageBackground
      source={require("../../assets/images/mp3-fundo.png")}
      style={styles.background}
      resizeMode="cover"
    >
      <SafeAreaView style={styles.container}>
        <View style={styles.tituloContainer}>
          <Image
            source={require("../../assets/images/titulo-ajustes.png")}
            style={styles.titulo}
            resizeMode="contain"
          />
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.conteudo}
        >
          {/* Preferências */}
          <View style={styles.card}>
            <View style={styles.cabecalho}>
              <Ionicons
                name="options-outline"
                size={26}
                color="#38BDF8"
              />

              <Text style={styles.subtitulo}>
                Preferências
              </Text>
            </View>

            <Text style={styles.descricao}>
              Configurações de edição e exportação de áudio.
            </Text>
          </View>

          {/* Sobre o aplicativo */}
          <View style={styles.card}>
            <View style={styles.cabecalho}>
              <Ionicons
                name="information-circle-outline"
                size={26}
                color="#38BDF8"
              />

              <Text style={styles.subtitulo}>
                Sobre o aplicativo
              </Text>
            </View>

            <Text style={styles.nome}>MP3 Cutter</Text>

            <Text style={styles.descricao}>
              Seu editor de áudio.
            </Text>

            <Text style={styles.versao}>
              Versão 1.0.0
            </Text>
          </View>

          {/* Desenvolvimento */}
          <View style={styles.card}>
            <View style={styles.cabecalho}>
              <Ionicons
                name="code-slash-outline"
                size={26}
                color="#38BDF8"
              />

              <Text style={styles.subtitulo}>
                Desenvolvimento
              </Text>
            </View>

            <View style={styles.desenvolvedor}>
              <View style={styles.dados}>
                <Text style={styles.descricao}>
                  Desenvolvido por
                </Text>

                <Text style={styles.nome}>
                  José C Carvalho
                </Text>

                <Text style={styles.descricao}>
                  Desenvolvedor
                </Text>

                <Image
                  source={require("../../assets/images/rubrica-dark.png")}
                  style={styles.rubrica}
                  resizeMode="contain"
                />
              </View>

              <Image
                source={require("../../assets/images/foto-jose.png")}
                style={styles.foto}
                resizeMode="cover"
              />
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
    backgroundColor: "#07111F",
  },

  container: {
    flex: 1,
    paddingHorizontal: 12,
    backgroundColor: "transparent",
  },

  tituloContainer: {
    alignItems: "center",
    paddingTop: 35,
    paddingBottom: 65,
  },

  titulo: {
    width: "80%",
    height: 60,
  },

  conteudo: {
    gap: 14,
    paddingBottom: 100,
  },

  card: {
    backgroundColor: "rgba(15, 23, 42, 0.65)",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.35)",
    padding: 18,
    gap: 8,
  },

  cabecalho: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 5,
  },

  subtitulo: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 17,
    color: "#E2E8F0",
  },

  nome: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 16,
    color: "#FFFFFF",
  },

  descricao: {
    fontFamily: "Poppins_400Regular",
    fontSize: 13,
    color: "#94A3B8",
  },

  versao: {
    fontFamily: "Poppins_500Medium",
    fontSize: 12,
    color: "#38BDF8",
  },

  desenvolvedor: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },

  dados: {
    flex: 1,
    gap: 3,
  },

  foto: {
    width: 90,
    height: 120,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#38BDF8",
  },

  rubrica: {
    width: 150,
    maxWidth: "100%",
    height: 55,
    marginTop: 5,
    tintColor: "#E2E8F0",
  },
});