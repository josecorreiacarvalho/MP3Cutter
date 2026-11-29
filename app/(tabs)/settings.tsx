import Ionicons from "@expo/vector-icons/Ionicons";
import { useEffect, useState } from "react";
import {
  Alert,
  Image,
  ImageBackground,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  obterPasta,
  escolherPasta,
  nomePasta,
} from "../../armazenamento";

export default function SettingsScreen() {
  const [pasta, setPasta] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    obterPasta()
      .then(setPasta)
      .catch(() => {
        Alert.alert(
          "Atenção",
          "Não foi possível carregar a pasta."
        );
      });
  }, []);

  async function configurarPasta(criar: boolean) {
    if (ocupado) return;

    setOcupado(true);

    try {
      const resultado = await escolherPasta(criar);

      if (resultado) {
        setPasta(resultado);

        Alert.alert(
          "Pasta configurada",
          "Os recortes serão salvos nesta pasta."
        );
      }
    } catch (erro) {
      Alert.alert(
        "Atenção",
        "Não foi possível configurar a pasta.\n" +
          String(erro)
      );
    } finally {
      setOcupado(false);
    }
  }

  return (
    <ImageBackground
      source={require("../../assets/images/mp3-fundo.png")}
      style={styles.background}
      resizeMode="cover"
    >
            <SafeAreaView
        style={styles.container}
        edges={["top", "left", "right"]}
      >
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
          {/* Pasta de armazenamento */}
          <View style={styles.card}>
            <View style={styles.cabecalho}>
              <Ionicons
                name="folder-open-outline"
                size={26}
                color="#38BDF8"
              />

              <Text style={styles.subtitulo}>
                Pasta de armazenamento
              </Text>
            </View>

            <Text style={styles.descricao}>
              Local onde serão salvos os áudios recortados.
            </Text>

            <View style={styles.pastaCard}>
              <Ionicons
                name="folder"
                size={32}
                color="#38BDF8"
              />

              <View style={styles.dados}>
                <Text style={styles.nome}>
                  {pasta
                    ? nomePasta(pasta)
                    : "Nenhuma pasta configurada"}
                </Text>

                <Text style={styles.descricao}>
                  {pasta
                    ? "Pasta de destino"
                    : "Escolha onde salvar seus áudios"}
                </Text>
              </View>
            </View>

            <Pressable
              style={styles.botao}
              disabled={ocupado}
              onPress={() => configurarPasta(true)}
            >
              <Ionicons
                name="folder-open-outline"
                size={21}
                color="#FFFFFF"
              />

              <Text style={styles.textoBotao}>
                Criar pasta MP3Cutter
              </Text>
            </Pressable>

            <Pressable
              style={styles.botaoSecundario}
              disabled={ocupado}
              onPress={() => configurarPasta(false)}
            >
              <Ionicons
                name="swap-horizontal-outline"
                size={21}
                color="#38BDF8"
              />

              <Text style={styles.textoSecundario}>
                {pasta ? "Alterar pasta" : "Escolher pasta"}
              </Text>
            </Pressable>

            {pasta && (
              <View style={styles.status}>
                <Ionicons
                  name="checkmark-circle"
                  size={19}
                  color="#4ADE80"
                />

                <Text style={styles.descricao}>
                  Salvamento automático configurado
                </Text>
              </View>
            )}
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
    gap: 10,
    paddingBottom: 5,
  },

  card: {
    backgroundColor: "rgba(15, 23, 42, 0.65)",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.35)",
    padding: 11,
    gap: 5,
  },

  cabecalho: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 2,
  },

  subtitulo: {
    flexShrink: 1,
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

pastaCard: {
  flexDirection: "row",
  alignItems: "center",
  gap: 8,
  paddingVertical: 5,
  paddingHorizontal: 10,
  marginVertical: 2,
  borderRadius: 13,
  backgroundColor: "rgba(7, 17, 31, 0.45)",
  borderWidth: 1,
  borderColor: "rgba(56, 189, 248, 0.25)",
},

  botao: {
    backgroundColor: "#0369A1",
    borderRadius: 13,
    paddingVertical: 5,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },

  textoBotao: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 13,
    color: "#FFFFFF",
  },

  botaoSecundario: {
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.45)",
    paddingVertical: 3,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },

  textoSecundario: {
    fontFamily: "Poppins_500Medium",
    fontSize: 13,
    color: "#38BDF8",
  },

  status: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginTop: 5,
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